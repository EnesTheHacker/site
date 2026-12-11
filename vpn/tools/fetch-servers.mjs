#!/usr/bin/env node
// VPN Gate'in herkese açık ücretsiz sunucu listesini indirir, temizler ve
// Tünel uygulamasının okuduğu servers.json dosyasını yazar.
//
//   node vpn/tools/fetch-servers.mjs çıktı.json            (internetten indirir)
//   node vpn/tools/fetch-servers.mjs çıktı.json --from liste.csv
//
// İnternetten indirilen listede her sunucuya bir OpenVPN el sıkışması da denenir
// (ovpn-probe.mjs) ve kaçının gerçekten cevap verdiği yazılır (--no-probe ile atlanır).
//
// GitHub Actions bunu 2 saatte bir çalıştırır (.github/workflows/vpn-servers.yml).

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { probeAll } from './ovpn-probe.mjs';

const SOURCES = ['https://www.vpngate.net/api/iphone/', 'http://www.vpngate.net/api/iphone/'];
const MIN_SERVERS = 10;   // bundan az sunucu gelirse eski liste bozulmasın diye hata ver
const MAX_SERVERS = 400;

// Profil dosyasında kalmasına izin verilen OpenVPN satırları. Gönüllü sunucuların
// gönderdiği profillerde başka bir şey (betik çalıştıran "up", "script-security",
// DNS ya da yönlendirme değiştiren satırlar) varsa atılır.
const ALLOWED = new Set([
  'client', 'dev', 'dev-type', 'proto', 'remote', 'port', 'nobind', 'persist-key',
  'persist-tun', 'resolv-retry', 'cipher', 'data-ciphers', 'data-ciphers-fallback',
  'ncp-ciphers', 'auth', 'verb', 'mute', 'comp-lzo', 'compress', 'remote-cert-tls',
  'ns-cert-type', 'tls-client', 'tun-mtu', 'mssfix', 'keepalive', 'ping',
  'ping-restart', 'reneg-sec', 'float', 'key-direction', 'auth-nocache', 'sndbuf',
  'rcvbuf', 'explicit-exit-notify', 'tls-version-min', 'connect-retry',
  'connect-retry-max', 'server-poll-timeout',
]);
const ALLOWED_BLOCKS = new Set(['ca', 'cert', 'key', 'tls-auth', 'tls-crypt']);
const SAFE_ARGS = /^[A-Za-z0-9 ._:\-]*$/;
const PEM_LINE = /^(-----(BEGIN|END) [A-Z0-9 ]+-----|[A-Za-z0-9+/=]+|#.*)$/;
const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const isCI = !!process.env.GITHUB_ACTIONS;
const notice = msg => console.log(isCI ? `::notice title=VPN listesi::${msg}` : msg);
const warn = msg => (isCI ? console.log(`::warning title=VPN listesi::${msg}`) : console.warn(msg));

async function download() {
  let last;
  for (const url of SOURCES) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(url, {
          headers: { 'user-agent': 'Mozilla/5.0 (compatible; tunel-vpn-list/1.0)' },
          signal: AbortSignal.timeout(90_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (!text.includes('*vpn_servers')) throw new Error('beklenmeyen yanıt');
        return { text, url };
      } catch (e) {
        last = e;
        warn(`${url} (deneme ${attempt}): ${e.cause?.code || e.cause?.message || e.message}`);
        await sleep(attempt * 4000);
      }
    }
  }
  throw last;
}

// OpenVPN profilini sadeleştirir: yorumları atar, izin verilmeyen satırları
// ayıklar, <ca> gibi gömülü blokları ayrı döndürür.
export function cleanConfig(text) {
  const conf = [];
  const blocks = [];
  const dropped = [];
  let cur = null;
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    if (cur) {
      if (line === `</${cur.name}>`) {
        if (cur.ok && cur.lines.length) blocks.push({ name: cur.name, text: [`<${cur.name}>`, ...cur.lines, `</${cur.name}>`].join('\n') });
        cur = null;
      } else if (line) {
        if (!PEM_LINE.test(line)) cur.ok = false;
        if (line[0] !== '#') cur.lines.push(line);
      }
      continue;
    }
    const open = /^<([a-z-]+)>$/i.exec(line);
    if (open) {
      const name = open[1].toLowerCase();
      cur = { name, lines: [], ok: ALLOWED_BLOCKS.has(name) };
      if (!cur.ok) dropped.push(`<${name}>`);
      continue;
    }
    if (!line || line[0] === '#' || line[0] === ';') continue;
    const [key, ...args] = line.split(/\s+/);
    const k = key.toLowerCase();
    const rest = args.join(' ');
    if (!ALLOWED.has(k) || !SAFE_ARGS.test(rest)) { dropped.push(k); continue; }
    conf.push(rest ? `${k} ${rest}` : k);
  }

  const get = k => conf.find(l => l === k || l.startsWith(k + ' '));
  const remote = get('remote')?.split(' ');
  const host = remote?.[1];
  let port = Number(remote?.[2] || get('port')?.split(' ')[1] || 1194);
  let proto = (remote?.[3] || get('proto')?.split(' ')[1] || 'udp').toLowerCase();
  proto = proto.startsWith('tcp') ? 'tcp' : 'udp';
  const valid = !!host && IPV4.test(host) && port > 0 && port < 65536 &&
    conf.includes('client') && blocks.some(b => b.name === 'ca');
  return { valid, conf: conf.join('\n'), blocks, host, port, proto, dropped };
}

const num = v => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function parse(csv) {
  const lines = csv.split(/\r?\n/);
  const header = lines.find(l => l.startsWith('#HostName'));
  if (!header) throw new Error('liste başlığı bulunamadı');
  const cols = header.slice(1).split(',');
  const fixed = cols.length - 2; // Message ve OpenVPN_ConfigData_Base64 hariç
  const blockIndex = new Map();
  const blocks = [];
  const servers = [];
  const seen = new Set();
  const dropped = new Map();
  let skipped = 0;

  for (const line of lines) {
    if (!line || line[0] === '*' || line[0] === '#') continue;
    const p = line.split(',');
    if (p.length < cols.length) { skipped++; continue; }
    const r = {};
    for (let i = 0; i < fixed; i++) r[cols[i]] = p[i];
    const b64 = p[p.length - 1].trim();
    if (!b64) { skipped++; continue; }

    let text;
    try { text = Buffer.from(b64, 'base64').toString('utf8'); } catch { skipped++; continue; }
    const c = cleanConfig(text);
    if (!c.valid) { skipped++; continue; }
    for (const d of c.dropped) dropped.set(d, (dropped.get(d) || 0) + 1);

    const key = `${c.host}:${c.port}/${c.proto}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const cc = String(r.CountryShort || '').toUpperCase();
    const b = c.blocks.map(bl => {
      if (!blockIndex.has(bl.text)) { blockIndex.set(bl.text, blocks.length); blocks.push(bl.text); }
      return blockIndex.get(bl.text);
    });
    servers.push({
      h: String(r.HostName || '').replace(/[^A-Za-z0-9._-]/g, '').slice(0, 63) || c.host,
      ip: c.host,
      cc: /^[A-Z]{2}$/.test(cc) ? cc : '',
      c: String(r.CountryLong || '').replace(/[^A-Za-z .'()-]/g, '').slice(0, 60),
      score: num(r.Score),
      ping: num(r.Ping),
      speed: num(r.Speed),
      sess: num(r.NumVpnSessions),
      up: num(r.Uptime),
      users: num(r.TotalUsers),
      proto: c.proto,
      port: c.port,
      conf: c.conf,
      b,
    });
  }

  servers.sort((a, b) => b.score - a.score);
  return { servers: servers.slice(0, MAX_SERVERS), blocks, skipped, dropped };
}

async function main() {
  const args = process.argv.slice(2);
  const out = args.find(a => !a.startsWith('--')) || 'servers.json';
  const fromIdx = args.indexOf('--from');
  const got = fromIdx >= 0 ? { text: await readFile(args[fromIdx + 1], 'utf8'), url: args[fromIdx + 1] } : await download();
  const csv = got.text;

  const { servers, blocks, skipped, dropped } = parse(csv);
  if (servers.length < MIN_SERVERS) throw new Error(`sadece ${servers.length} sunucu geldi, liste güncellenmedi`);

  // Profiller artık kullanılmayan blokları göstermesin diye blok tablosunu sıkıştır.
  const used = [...new Set(servers.flatMap(s => s.b))].sort((a, b) => a - b);
  const remap = new Map(used.map((old, i) => [old, i]));
  for (const s of servers) s.b = s.b.map(i => remap.get(i));
  const data = {
    v: 1,
    updated: new Date().toISOString(),
    source: 'VPN Gate (www.vpngate.net)',
    count: servers.length,
    blocks: used.map(i => blocks[i]),
    servers,
  };

  const json = JSON.stringify(data);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, json);

  const countries = new Set(servers.map(s => s.cc)).size;
  const tcp = servers.filter(s => s.proto === 'tcp').length;
  notice(`${servers.length} sunucu, ${countries} ülke, ${tcp} TCP / ${servers.length - tcp} UDP, ${blocks.length} blok, ${(json.length / 1024).toFixed(0)} KB. Atlanan: ${skipped}. Kaynak: ${got.url}`);
  if (dropped.size) notice(`Profillerden atılan satırlar: ${[...dropped].map(([k, n]) => `${k} (${n})`).join(', ')}`);
  if (fromIdx < 0 && !args.includes('--no-probe')) await reportHandshakes(data);
}

/** Bilgi için: sunucuların kaçı OpenVPN el sıkışmasına cevap veriyor (GitHub'ın ağından). */
async function reportHandshakes(data) {
  // tls-auth / tls-crypt anahtarı isteyen sunucular bu basit paketle denenemez.
  const keyed = new Set(data.blocks.map((b, i) => (/^<tls-(auth|crypt)>/.test(b) ? i : -1)).filter(i => i >= 0));
  const list = data.servers.filter(s => !s.b.some(i => keyed.has(i)));
  const res = await probeAll(list);
  const ok = res.filter(r => r.ok);
  const part = proto => {
    const idx = list.map((s, i) => (s.proto === proto ? i : -1)).filter(i => i >= 0);
    return `${proto.toUpperCase()} ${idx.filter(i => res[i].ok).length}/${idx.length}`;
  };
  const ms = ok.map(r => r.ms).sort((a, b) => a - b);
  const why = new Map();
  for (const r of res) if (!r.ok) why.set(r.why, (why.get(r.why) || 0) + 1);
  notice(`OpenVPN el sıkışması: ${ok.length}/${list.length} sunucu cevap verdi (${part('tcp')}, ${part('udp')})` +
    (ms.length ? `, ortanca ${ms[ms.length >> 1]} ms` : '') +
    (why.size ? `. Cevapsız: ${[...why].map(([k, n]) => `${k} (${n})`).join(', ')}` : '') +
    (keyed.size ? `. Anahtar isteyen, denenmeyen: ${data.servers.length - list.length}` : ''));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(e => {
    console.log(isCI ? `::error title=VPN listesi::${e.message}` : `Hata: ${e.message}`);
    process.exit(1);
  });
}

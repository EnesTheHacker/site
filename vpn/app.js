// Tünel VPN: VPN Gate'in ücretsiz sunucularını listeler, senin internetinden
// gecikmeyi ölçüp en hızlısını seçer ve OpenVPN profilini (.ovpn) verir.
(() => {
'use strict';

// Sunucu listesi. GitHub Actions bunu 2 saatte bir vpn-data dalına yazar.
const DATA_URLS = [
  'https://raw.githubusercontent.com/EnesTheHacker/site/vpn-data/servers.json',
  'https://cdn.jsdelivr.net/gh/EnesTheHacker/site@vpn-data/servers.json',
];
const CACHE_KEY = 'tunel-servers-v1';
const PROBE_TIMEOUT = 3500;  // ms; bu sürede cevap vermeyen sunucu "ulaşılamıyor"
const PROBE_PARALLEL = 8;
const MAX_COUNTRIES = 30;    // "En hızlıyı bul" en fazla kaç ülkeye bakar
const PER_NEAR_COUNTRY = 6;  // sana en yakın 3 ülkenin her birinde kaç sunucu daha dener
const LIST_TEST_MAX = 60;    // listedeki "gecikmeleri ölç" en fazla kaç sunucu dener
const PAGE = 30;
const MIN_SPEED = 10e6;      // en hızlı seçilirken hattı 10 Mbps altı olanlar elenir

const $ = id => document.getElementById(id);
const ui = {
  status: $('status'), hero: $('hero'), find: $('btnFind'), ring: $('ring'),
  powerCount: $('powerCount'), powerLabel: $('powerLabel'), heroTitle: $('heroTitle'),
  heroText: $('heroText'), result: $('result'), best: $('best'), bestDl: $('btnBestDl'),
  bestShare: $('btnBestShare'), alts: $('alts'), altList: $('altList'), chips: $('chips'),
  sort: $('sort'), test: $('btnTest'), testText: $('btnTestText'), list: $('servers'),
  empty: $('empty'), more: $('btnMore'), count: $('count'), refresh: $('btnRefresh'),
  install: $('btnInstall'), toast: $('toast'), footUpdated: $('footUpdated'),
};

const state = {
  data: null,        // servers.json
  fromCache: false,
  country: 'all',
  sort: 'score',
  shown: PAGE,
  lat: new Map(),    // "ip:port" -> { ms } | { fail: true }
  busy: false,       // ölçüm sürüyor
  best: null,
  alts: [],
};

// ---------- biçimlendirme ----------

const OS = (() => {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Linux|X11|CrOS/.test(ua)) return 'linux';
  return 'desktop';
})();
const NO_FLAG_EMOJI = /Windows/.test(navigator.userAgent);

const SHORT_NAMES = { US: 'ABD', AE: 'BAE', GB: 'Birleşik Krallık', KR: 'Güney Kore', RU: 'Rusya', TW: 'Tayvan' };
const regionNames = (() => { try { return new Intl.DisplayNames(['tr'], { type: 'region' }); } catch { return null; } })();
const nameCache = new Map();
function countryName(s) {
  const key = s.cc || s.c;
  if (nameCache.has(key)) return nameCache.get(key);
  let n = SHORT_NAMES[s.cc];
  if (!n && s.cc && regionNames) { try { n = regionNames.of(s.cc); } catch { /* bilinmeyen kod */ } }
  n = n && n !== s.cc ? n : (s.c || s.cc || 'Bilinmiyor');
  nameCache.set(key, n);
  return n;
}

function flag(cc, big) {
  const f = document.createElement('span');
  f.className = 'flag' + (big ? ' big' : '');
  f.setAttribute('aria-hidden', 'true');
  if (!/^[A-Z]{2}$/.test(cc || '')) { f.textContent = '🌐'; return f; }
  if (NO_FLAG_EMOJI) { f.classList.add('code'); f.textContent = cc; return f; }
  f.textContent = String.fromCodePoint(...[...cc].map(c => 0x1F1E6 + c.charCodeAt(0) - 65));
  return f;
}

const nf = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 });
function speedText(bps) {
  const m = bps / 1e6;
  if (m >= 1000) return nf.format(m / 1000) + ' Gbps';
  return nf.format(m >= 10 ? Math.round(m) : m) + ' Mbps';
}
function uptimeText(ms) {
  const h = ms / 3.6e6;
  if (h >= 24) return Math.floor(h / 24) + ' gün';
  if (h >= 1) return Math.floor(h) + ' sa';
  return '1 sa altı';
}
function agoText(iso) {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (!Number.isFinite(min)) return '';
  if (min < 2) return 'az önce';
  if (min < 60) return min + ' dk önce';
  const h = Math.round(min / 60);
  if (h < 48) return h + ' sa önce';
  return Math.round(h / 24) + ' gün önce';
}

function svgIcon(id, cls) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  if (cls) svg.setAttribute('class', cls);
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '#' + id);
  svg.append(use);
  return svg;
}
function node(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

let toastTimer;
function toast(msg) {
  ui.toast.textContent = msg;
  ui.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 4200);
}

// ---------- veri ----------

function clean(data) {
  if (!data || !Array.isArray(data.servers) || !Array.isArray(data.blocks)) return null;
  const blocks = data.blocks.filter(b => typeof b === 'string');
  const n = v => (Number.isFinite(+v) && +v >= 0 ? +v : 0);
  const servers = data.servers.filter(s =>
    s && typeof s.ip === 'string' && typeof s.conf === 'string' && Array.isArray(s.b) &&
    s.b.every(i => Number.isInteger(i) && i >= 0 && i < blocks.length)
  ).map(s => ({
    h: String(s.h || s.ip), ip: s.ip, cc: String(s.cc || ''), c: String(s.c || ''),
    score: n(s.score), speed: n(s.speed), sess: n(s.sess), up: n(s.up),
    proto: s.proto === 'tcp' ? 'tcp' : 'udp', port: n(s.port) || 1194, conf: s.conf, b: s.b,
  }));
  if (!servers.length) return null;
  return { updated: data.updated, blocks, servers };
}

async function fetchData(fresh) {
  for (const url of DATA_URLS) {
    try {
      const res = await fetch(fresh ? `${url}?t=${Date.now()}` : url, { cache: fresh ? 'no-store' : 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const raw = await res.json();
      const data = clean(raw);
      if (!data) throw new Error('liste boş ya da bozuk');
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(raw)); } catch { /* yer yoksa önemli değil */ }
      return data;
    } catch (e) {
      console.warn('Liste alınamadı:', url, e.message);
    }
  }
  return null;
}

function cachedData() {
  try { return clean(JSON.parse(localStorage.getItem(CACHE_KEY))); } catch { return null; }
}

function setData(data, fromCache) {
  const keep = state.best && data.servers.find(s => key(s) === key(state.best));
  state.data = data;
  state.fromCache = fromCache;
  if (!keep) { state.best = null; state.alts = []; }
  if (state.country !== 'all' && !data.servers.some(s => s.cc === state.country)) state.country = 'all';
  renderStatus();
  renderChips();
  renderList();
  renderHero();
}

async function load(fresh) {
  ui.refresh.classList.add('spin');
  const data = await fetchData(fresh);
  ui.refresh.classList.remove('spin');
  if (data) { setData(data, false); return true; }
  if (state.data) {
    state.fromCache = true;
    renderStatus();
    toast('Yeni liste alınamadı, kayıtlı liste gösteriliyor.');
  } else {
    renderStatus('error');
    renderHero('nodata');
    ui.list.replaceChildren();
    ui.empty.hidden = false;
    ui.empty.replaceChildren(
      node('p', null, 'Sunucu listesi şu an alınamadı. İnternet bağlantını kontrol edip tekrar dene.'),
    );
    const retry = node('button', 'btn', 'Tekrar dene');
    retry.type = 'button';
    retry.onclick = () => load(true);
    ui.empty.append(retry);
  }
  return false;
}

// ---------- gecikme ölçümü ----------

const key = s => `${s.ip}:${s.port}/${s.proto}`;

// Tarayıcı ICMP ping atamaz. Bunun yerine sunucuya HTTPS bağlantısı açılır:
// sunucunun sertifikası tarayıcıya tanıdık gelmediği için istek hata verir, ama
// hataya kadar geçen süre (TCP + TLS el sıkışması) sana olan uzaklığı gösterir.
// Süre dolarsa sunucu kapalıdır ya da senin internetinden engellenmiştir.
async function probe(s) {
  const port = s.proto === 'tcp' ? s.port : 443;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), PROBE_TIMEOUT);
  const t0 = performance.now();
  try {
    await fetch(`https://${s.ip}:${port}/?tunel=${Math.random().toString(36).slice(2, 8)}`, {
      mode: 'no-cors', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl.signal,
    });
  } catch { /* beklenen: sertifika hatası */ }
  clearTimeout(timer);
  const ms = Math.round(performance.now() - t0);
  const k = key(s);
  const old = state.lat.get(k);
  let r;
  if (ctl.signal.aborted) r = old?.ms ? old : { fail: true };
  else if (ms < 4) r = old || { skip: true };       // tarayıcı isteği hiç göndermedi
  else r = { ms: old?.ms ? Math.min(old.ms, ms) : ms };
  state.lat.set(k, r);
  return r;
}

async function runProbes(list, onStep) {
  let next = 0;
  let done = 0;
  const worker = async () => {
    while (next < list.length) {
      const s = list[next++];
      await probe(s);
      done++;
      onStep?.(s, done, list.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PROBE_PARALLEL, list.length) }, worker));
}

const latOf = s => state.lat.get(key(s));
const latRank = s => {
  const r = latOf(s);
  return r?.ms ?? (r?.fail ? 2e9 : 1e9);
};
// Gecikme önce gelir; kalabalık sunucu biraz geri düşer (200 kişide 1,5 kat).
const findRank = s => latOf(s).ms * (1 + Math.min(s.sess, 200) / 400);

function setRing(p) {
  ui.ring.style.strokeDashoffset = String(100 - Math.max(0, Math.min(100, p)));
}

// En hızlıyı bulmak için önce coğrafya: gecikmeyi en çok uzaklık belirler.
// 1) Her ülkeden en iyi sunucuyu (ve en boş hızlı birkaç sunucuyu) dene.
// 2) Hiç cevap alınamayan ülkelerde bir sunucu daha dene.
// 3) Sana en yakın çıkan 3 ülkede daha fazla sunucu dene.
// 4) En iyi beşi bir kez daha ölç (ilk bağlantıdaki rastlantısal gecikmeyi elemek için).
async function findBest() {
  if (state.busy || !state.data) return;
  state.busy = true;
  state.lat.clear();  // her ölçüm baştan: bağlantın (Wi-Fi, mobil veri) değişmiş olabilir
  renderHero('testing');
  setRing(0);
  renderList();

  const byScore = [...state.data.servers].sort((a, b) => b.score - a.score);
  const countries = [...new Set(byScore.map(s => s.cc))].slice(0, MAX_COUNTRIES);
  const tested = new Set();
  const nextIn = (cc, n) => byScore.filter(s => s.cc === cc && !tested.has(key(s))).slice(0, n);
  const okIn = cc => byScore.filter(s => s.cc === cc && tested.has(key(s)) && latOf(s)?.ms);
  const bestIn = cc => Math.min(...okIn(cc).map(s => latOf(s).ms));
  let done = 0;
  let total = 0;
  const run = async list => {
    list = [...new Map(list.filter(Boolean).map(s => [key(s), s])).values()].filter(s => !tested.has(key(s)));
    list.forEach(s => tested.add(key(s)));
    total += list.length;
    ui.powerCount.textContent = `${done}/${total}`;
    await runProbes(list, s => {
      done++;
      setRing((done / total) * 92);
      ui.powerCount.textContent = `${done}/${total}`;
      updateRowLatency(s);
    });
  };

  const roomy = [...byScore].filter(s => s.speed >= MIN_SPEED)
    .sort((a, b) => b.speed / (b.sess + 5) - a.speed / (a.sess + 5)).slice(0, 6);
  await run([...countries.map(cc => nextIn(cc, 1)[0]), ...roomy]);
  if (countries.some(cc => okIn(cc).length)) {
    await run(countries.filter(cc => !okIn(cc).length).map(cc => nextIn(cc, 1)[0]));
    const near = countries.filter(cc => okIn(cc).length).sort((a, b) => bestIn(a) - bestIn(b)).slice(0, 3);
    await run(near.flatMap(cc => nextIn(cc, PER_NEAR_COUNTRY)));
  }
  const ok = byScore.filter(s => tested.has(key(s)) && latOf(s)?.ms);
  const top = [...ok].sort((a, b) => findRank(a) - findRank(b)).slice(0, 5);
  await runProbes(top, (s, n) => { setRing(92 + (n / top.length) * 8); updateRowLatency(s); });

  const fast = ok.filter(s => s.speed >= MIN_SPEED);
  const pool = (fast.length ? fast : ok).sort((a, b) => findRank(a) - findRank(b));
  state.busy = false;
  state.best = pool[0] || null;
  state.alts = pool.slice(1, 4);
  setRing(100);
  renderHero(state.best ? 'done' : 'fail');
  renderList();
  if (state.best) toast(`${countryName(state.best)} sunucusu seçildi: ${latOf(state.best).ms} ms.`);
}

async function testList() {
  if (state.busy || !state.data) return;
  const list = filtered().slice(0, LIST_TEST_MAX);
  if (!list.length) return;
  state.busy = true;
  list.forEach(s => state.lat.delete(key(s)));
  ui.find.disabled = true;
  ui.test.disabled = true;
  ui.test.classList.add('busy');
  ui.testText.textContent = `Ölçülüyor… 0/${list.length}`;
  await runProbes(list, (s, done, total) => {
    ui.testText.textContent = `Ölçülüyor… ${done}/${total}`;
    updateRowLatency(s);
  });
  state.busy = false;
  ui.test.classList.remove('busy');
  ui.find.disabled = false;
  if (state.sort !== 'lat') { state.sort = 'lat'; ui.sort.value = 'lat'; }
  state.shown = Math.max(state.shown, PAGE);
  renderList();
  const ok = list.filter(s => latOf(s)?.ms).length;
  toast(ok ? `${ok} sunucuya ulaşıldı, en hızlısı en üstte.` : 'Hiçbir sunucuya ulaşılamadı.');
}

// ---------- profil ----------

function profileText(s) {
  const head = [
    `# Tünel VPN · ${s.h} · ${countryName(s)}`,
    `# Kaynak: VPN Gate (www.vpngate.net) · ${state.data.updated || ''}`,
    '# Kullanıcı adı ve şifre sorarsa: vpn / vpn',
  ];
  const blocks = s.b.map(i => state.data.blocks[i]);
  return [...head, '', s.conf, '', ...blocks, ''].join('\n');
}
function fileName(s) {
  return `tunel-${(s.cc || 'xx').toLowerCase()}-${s.h}.ovpn`.replace(/[^A-Za-z0-9._-]/g, '-');
}
function profileFile(s) {
  return new File([profileText(s)], fileName(s), { type: 'application/x-openvpn-profile' });
}

function download(s) {
  const url = URL.createObjectURL(profileFile(s));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName(s);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  toast(OS === 'ios' ? 'Profil indirildi. Dosyalar → İndirilenler\'den OpenVPN\'de aç.' : 'Profil indirildi. Şimdi OpenVPN Connect\'te aç.');
}

let canShareFiles = false;
try {
  canShareFiles = !!navigator.canShare?.({ files: [new File(['x'], 'test.ovpn', { type: 'application/x-openvpn-profile' })] });
} catch { canShareFiles = false; }

async function share(s) {
  try {
    await navigator.share({ files: [profileFile(s)], title: `Tünel VPN · ${countryName(s)}` });
  } catch (e) {
    if (e.name !== 'AbortError') download(s);
  }
}

// ---------- çizim ----------

function renderStatus(mode) {
  const d = state.data;
  if (mode === 'error' || !d) {
    ui.status.textContent = mode === 'error' ? 'Liste alınamadı' : 'Liste yükleniyor…';
    ui.status.classList.toggle('bad', mode === 'error');
    return;
  }
  ui.status.classList.remove('bad');
  const ago = d.updated ? agoText(d.updated) : '';
  const sub = [ago, state.fromCache ? 'kayıtlı' : ''].filter(Boolean).join(' · ');
  ui.status.replaceChildren(node('b', null, `${d.servers.length} sunucu`), sub);
  ui.footUpdated.textContent = d.updated ? `Son güncelleme: ${new Date(d.updated).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })}.` : '';
}

function latBadge(s) {
  const r = latOf(s);
  const b = node('span', 'lat');
  if (!r || r.skip) { b.textContent = '—'; b.title = 'Gecikme ölçülmedi'; return b; }
  if (r.fail) { b.textContent = 'yok'; b.classList.add('fail'); b.title = 'Ulaşılamadı: kapalı ya da engelli'; return b; }
  b.textContent = r.ms + ' ms';
  b.classList.add(r.ms < 150 ? 'good' : r.ms < 350 ? 'ok' : 'slow');
  b.title = 'Senin internetinden bağlanma süresi';
  return b;
}

function metaLine(s) {
  const meta = node('div', 'srv-meta');
  const item = (icon, text, title) => {
    const span = node('span');
    span.title = title;
    span.append(svgIcon(icon), text);
    return span;
  };
  meta.append(
    item('i-speed', speedText(s.speed), 'Hat hızı'),
    item('i-users', `${s.sess} kişi`, 'Şu an bağlı kişi'),
    item('i-clock', uptimeText(s.up), 'Kesintisiz çalışma süresi'),
  );
  return meta;
}

function serverRow(s, compact) {
  const li = node('li', 'srv');
  li.dataset.key = key(s);
  if (state.best && key(state.best) === key(s) && !compact) li.classList.add('is-best');

  const main = node('div', 'srv-main');
  const top = node('div', 'srv-top');
  top.append(node('b', 'srv-name', countryName(s)), node('span', 'tag', `${s.proto.toUpperCase()} ${s.port}`));
  const host = node('div', 'srv-host', s.h);
  main.append(top, host, metaLine(s));

  const dl = node('button', 'dl');
  dl.type = 'button';
  dl.title = 'Profili indir';
  dl.setAttribute('aria-label', `${countryName(s)}, ${s.h} profilini indir`);
  dl.append(svgIcon('i-down'));
  dl.onclick = () => download(s);

  li.append(flag(s.cc), main, latBadge(s), dl);
  return li;
}

function updateRowLatency(s) {
  for (const li of document.querySelectorAll(`.srv[data-key="${CSS.escape(key(s))}"]`)) {
    li.querySelector('.lat')?.replaceWith(latBadge(s));
  }
}

function renderHero(mode) {
  const h = ui.hero;
  if (!mode) mode = !state.data ? 'loading' : state.busy ? 'testing' : state.best ? 'done' : 'idle';
  h.dataset.state = mode;
  ui.find.disabled = mode === 'loading' || mode === 'nodata' || mode === 'testing';
  ui.test.disabled = !state.data || state.busy;
  ui.result.hidden = mode !== 'done';
  ui.powerCount.textContent = mode === 'testing' ? ui.powerCount.textContent : '';
  if (mode !== 'testing') setRing(mode === 'done' ? 100 : 0);

  const text = {
    loading: ['Sunucular yükleniyor', 'Ücretsiz sunucu listesi alınıyor…'],
    nodata: ['Liste alınamadı', 'İnternet bağlantını kontrol edip sağ üstten yenile.'],
    idle: ['En hızlı sunucuyu bul', 'Dokun; senin internetinden sunuculara bağlanma süresini ölçüp en hızlısını seçeyim.'],
    testing: ['Ölçülüyor…', 'Sunuculara tek tek bağlanıp süre tutuyorum. Birkaç saniye sürer.'],
    fail: ['Sunuculara ulaşılamadı', 'Hiçbir sunucu cevap vermedi. İnternetin açık mı? Biraz sonra tekrar dene ya da listeden elle seç.'],
    done: ['En hızlı sunucu hazır', 'Profili indir, OpenVPN Connect\'te aç ve bağlan. Tekrar ölçmek için düğmeye dokun.'],
  }[mode];
  ui.heroTitle.textContent = text[0];
  ui.heroText.textContent = text[1];
  ui.powerLabel.textContent = mode === 'done' ? 'Tekrar ölç' : 'En hızlı sunucuyu bul';

  if (mode !== 'done' || !state.best) return;
  const s = state.best;
  const r = latOf(s);
  const name = node('div', 'best-name');
  name.append(node('b', null, countryName(s)), node('span', 'srv-host', `${s.h} · ${s.proto.toUpperCase()} ${s.port}`));
  const lat = node('div', 'best-lat');
  lat.append(node('b', null, String(r?.ms ?? '—')), node('span', null, 'ms'));
  const row = node('div', 'best-row');
  row.append(flag(s.cc, true), name, lat);
  ui.best.replaceChildren(row, metaLine(s));

  ui.bestDl.onclick = () => download(s);
  ui.bestShare.hidden = !canShareFiles;
  ui.bestShare.onclick = () => share(s);
  ui.alts.hidden = !state.alts.length;
  ui.altList.replaceChildren(...state.alts.map(a => serverRow(a, true)));
}

function filtered() {
  const all = state.data ? state.data.servers : [];
  return state.country === 'all' ? all : all.filter(s => s.cc === state.country);
}

const SORTS = {
  score: (a, b) => b.score - a.score,
  speed: (a, b) => b.speed - a.speed,
  sess: (a, b) => a.sess - b.sess || b.speed - a.speed,
  lat: (a, b) => latRank(a) - latRank(b) || b.score - a.score,
};

function renderList() {
  if (!state.data) return;
  const list = [...filtered()].sort(SORTS[state.sort] || SORTS.score);
  ui.count.textContent = list.length ? `(${list.length})` : '';
  ui.list.replaceChildren(...list.slice(0, state.shown).map(s => serverRow(s)));
  ui.more.hidden = list.length <= state.shown;
  ui.more.textContent = `Daha fazla göster (${list.length - state.shown})`;
  ui.empty.hidden = list.length > 0;
  if (!list.length) ui.empty.textContent = 'Bu ülkede şu an sunucu yok.';
  const n = Math.min(list.length, LIST_TEST_MAX);
  if (!state.busy) {
    ui.testText.textContent = state.country === 'all'
      ? `İlk ${n} sunucunun gecikmesini ölç`
      : `${countryName(list[0] || {})} sunucularının gecikmesini ölç`;
  }
}

function renderChips() {
  const counts = new Map();
  for (const s of state.data.servers) counts.set(s.cc, (counts.get(s.cc) || 0) + 1);
  const chip = (cc, label, n) => {
    const b = node('button', 'chip');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(state.country === cc));
    b.dataset.cc = cc;
    if (cc !== 'all') b.append(flag(cc));
    b.append(node('span', null, label), node('small', null, String(n)));
    return b;
  };
  const sample = cc => state.data.servers.find(s => s.cc === cc);
  ui.chips.replaceChildren(
    chip('all', 'Tümü', state.data.servers.length),
    ...[...counts].sort((a, b) => b[1] - a[1] || countryName(sample(a[0])).localeCompare(countryName(sample(b[0])), 'tr'))
      .map(([cc, n]) => chip(cc, countryName(sample(cc)), n)),
  );
}

// ---------- olaylar ----------

ui.find.addEventListener('click', findBest);
ui.test.addEventListener('click', testList);
ui.refresh.addEventListener('click', () => { if (!state.busy) load(true); });
ui.more.addEventListener('click', () => { state.shown += PAGE; renderList(); });
ui.sort.addEventListener('change', () => {
  state.sort = ui.sort.value;
  renderList();
  if (state.sort === 'lat' && !filtered().some(s => latOf(s))) testList();
});
ui.chips.addEventListener('click', e => {
  const b = e.target.closest('.chip');
  if (!b) return;
  state.country = b.dataset.cc;
  state.shown = PAGE;
  for (const c of ui.chips.children) c.setAttribute('aria-checked', String(c === b));
  renderList();
});
ui.chips.addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const chips = [...ui.chips.children];
  const i = chips.indexOf(document.activeElement);
  if (i < 0) return;
  const next = chips[(i + (e.key === 'ArrowRight' ? 1 : chips.length - 1)) % chips.length];
  next.focus();
  next.click();
  e.preventDefault();
});

// Kurulum ipuçlarında bu cihazınkini öne çıkar.
document.documentElement.dataset.os = OS;
for (const a of document.querySelectorAll('.store')) a.classList.toggle('mine', a.dataset.os === (OS === 'linux' ? 'desktop' : OS));

// Telefona uygulama olarak yükleme (Android Chrome, masaüstü Chrome/Edge).
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  ui.install.hidden = false;
});
ui.install.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice.catch(() => null);
  installPrompt = null;
  ui.install.hidden = true;
});
window.addEventListener('appinstalled', () => { ui.install.hidden = true; });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// "x dk önce" yazısı eskimesin.
setInterval(() => { if (state.data) renderStatus(); }, 60000);

// ---------- başlat ----------

const cached = cachedData();
if (cached) setData(cached, true);
else renderHero('loading');
load(false);
})();

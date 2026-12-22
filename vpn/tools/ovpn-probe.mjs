// OpenVPN el sıkışması denemesi: sunucuya OpenVPN'in ilk paketini (P_CONTROL_HARD_RESET_CLIENT_V2)
// gönderir ve sunucunun kendi cevabını (P_CONTROL_HARD_RESET_SERVER_V2) bekler.
//
// Sadece TCP bağlantısı açmak yetmez: bazı ağlarda (mobil operatörlerin ara sunucuları,
// engelleyiciler) bağlantıyı sunucu yerine ağın kendisi kabul eder; her sunucu "açık" ve
// birkaç ms uzakta görünür. Burada cevabın gerçekten o sunucudan geldiği, bizim oturum
// kimliğimizi geri göndermesinden anlaşılır. Android uygulamasında aynısı: data/OvpnProbe.kt.
//
// Paket (tls-auth / tls-crypt yokken), OpenVPN kaynağındaki ssl_pkt.h / reliable.c'ye göre:
//   opcode<<3 | key_id (1) · oturum kimliği (8) · onay sayısı (1) [onaylar (4×n) · karşı oturum (8)] · paket no (4)
// TCP'de başa 2 baytlık uzunluk eklenir.

import net from 'node:net';
import dgram from 'node:dgram';
import { randomBytes } from 'node:crypto';

const P_ACK_V1 = 5;
const P_CONTROL_HARD_RESET_CLIENT_V2 = 7;
const P_CONTROL_HARD_RESET_SERVER_V2 = 8;

export function resetPacket(sid) {
  return Buffer.concat([Buffer.from([P_CONTROL_HARD_RESET_CLIENT_V2 << 3]), sid, Buffer.from([0, 0, 0, 0, 0])]);
}

/** Cevap, bizim oturumumuza bir OpenVPN sunucusundan mı geliyor? */
export function isReply(pkt, sid) {
  if (pkt.length < 14) return false;
  const op = pkt[0] >> 3;
  if (op !== P_CONTROL_HARD_RESET_SERVER_V2 && op !== P_ACK_V1) return false;
  const acks = pkt[9];
  if (acks === 0) return op === P_CONTROL_HARD_RESET_SERVER_V2;
  const at = 10 + acks * 4;
  return pkt.length >= at + 8 && pkt.subarray(at, at + 8).equals(sid);
}

/**
 * { ip, port, proto } sunucusunu dener. Sonuç: { ok, ms, why }.
 * ms: paketi gönderdikten cevaba kadar geçen süre (TCP bağlantı süresi dahil değil).
 */
export function probe({ ip, port, proto }, timeout = 4000) {
  const sid = randomBytes(8);
  const pkt = resetPacket(sid);
  return new Promise(resolve => {
    let done = false;
    let t0 = Date.now();
    let cleanup = () => {};
    const finish = (ok, why) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      cleanup();
      resolve({ ok, ms: ok ? Math.max(1, Date.now() - t0) : null, why: ok ? null : why });
    };
    const timer = setTimeout(() => finish(false, 'cevap yok'), timeout);

    if (proto === 'udp') {
      const s = dgram.createSocket('udp4');
      cleanup = () => s.close();
      s.on('error', e => finish(false, e.code || 'hata'));
      s.on('message', m => finish(isReply(m, sid), 'beklenmeyen cevap'));
      t0 = Date.now();
      s.send(pkt, port, ip, e => e && finish(false, e.code || 'hata'));
    } else {
      const s = net.connect({ host: ip, port });
      cleanup = () => s.destroy();
      let buf = Buffer.alloc(0);
      s.on('connect', () => {
        t0 = Date.now();
        s.write(Buffer.concat([Buffer.from([0, pkt.length]), pkt]));
      });
      s.on('data', d => {
        buf = Buffer.concat([buf, d]);
        if (buf.length < 2) return;
        const len = buf.readUInt16BE(0);
        if (len < 14 || len > 2048) return finish(false, 'beklenmeyen cevap');
        if (buf.length >= 2 + len) finish(isReply(buf.subarray(2, 2 + len), sid), 'beklenmeyen cevap');
      });
      s.on('error', e => finish(false, e.code || 'hata'));
      s.on('close', () => finish(false, 'bağlantı kapandı'));
    }
  });
}

/** Hepsini en fazla `parallel` tanesi aynı anda olacak şekilde dener. */
export async function probeAll(servers, { parallel = 16, timeout = 4000 } = {}) {
  const results = new Array(servers.length);
  let next = 0;
  const worker = async () => {
    while (next < servers.length) {
      const i = next++;
      results[i] = await probe(servers[i], timeout);
    }
  };
  await Promise.all(Array.from({ length: Math.min(parallel, servers.length) }, worker));
  return results;
}

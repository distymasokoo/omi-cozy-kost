// Token sesi sederhana bertanda tangan HMAC (tanpa menyimpan apa pun di database).
import crypto from 'node:crypto';

const UMUR_DETIK = 12 * 60 * 60;

function rahasia() {
  const s = process.env.AUTH_SECRET;
  if (!s) throw Object.assign(new Error('AUTH_SECRET belum diatur.'), { status: 500 });
  return s;
}

const b64 = (s) => Buffer.from(s).toString('base64url');
const tanda = (data) => crypto.createHmac('sha256', rahasia()).update(data).digest('base64url');

export function buatToken(isi) {
  const data = b64(JSON.stringify({ ...isi, exp: Math.floor(Date.now() / 1000) + UMUR_DETIK }));
  return `${data}.${tanda(data)}`;
}

export function bacaToken(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const benar = tanda(data);
  if (sig.length !== benar.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(benar))) return null;
  try {
    const isi = JSON.parse(Buffer.from(data, 'base64url').toString());
    return isi.exp > Date.now() / 1000 ? isi : null;
  } catch {
    return null;
  }
}

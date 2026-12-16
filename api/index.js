// Satu Vercel Function untuk seluruh REST API (/api/*). Lihat api/_lib/app.js.
import { handle } from './_lib/app.js';

const ASAL_DIIZINKAN = ['https://distymasokoo.github.io', 'https://omi-cozy-kost.vercel.app'];

async function bacaBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const s = Buffer.concat(chunks).toString();
  return s ? JSON.parse(s) : {};
}

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && (ASAL_DIIZINKAN.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    return res.end();
  }

  const url = new URL(req.url, 'http://x');
  const path = url.searchParams.get('p') ?? url.pathname.replace(/^\/api\/?/, '');

  let body = {};
  if (req.method === 'POST' || req.method === 'PATCH') {
    try {
      body = await bacaBody(req);
    } catch {
      res.statusCode = 400;
      return res.end(JSON.stringify({ error: 'Body bukan JSON yang valid.' }));
    }
  }

  const [status, data] = await handle({ method: req.method, path, body, req });
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

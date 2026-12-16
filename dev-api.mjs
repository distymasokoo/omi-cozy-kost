// Server API lokal untuk pengembangan (npm run dev:api). Di Vercel, api/index.js dijalankan otomatis.
// Membaca DATABASE_URL dan AUTH_SECRET dari .env.local (hasil `vercel env pull`).
import http from 'node:http';
import fs from 'node:fs';

for (const f of ['.env.local', '.env']) {
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
  }
}

const { default: handler } = await import('./api/index.js');
const PORT = 3001;
http.createServer((req, res) => handler(req, res)).listen(PORT, () => console.log(`API lokal: http://localhost:${PORT}/api`));

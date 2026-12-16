// Koneksi PostgreSQL (Neon). DATABASE_URL diisi otomatis oleh integrasi Neon di Vercel.
import pg from 'pg';

// DATE dan TIMESTAMP dikembalikan apa adanya sebagai teks agar tidak bergeser zona waktu.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(1114, (v) => v.replace(' ', 'T'));

let pool;
export function db() {
  if (!pool) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw Object.assign(new Error('DATABASE_URL belum diatur.'), { status: 500 });
    pool = new pg.Pool({
      connectionString: url,
      ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return pool;
}

export async function q(text, params) {
  return (await db().query(text, params)).rows;
}

export async function transaksi(fn) {
  const c = await db().connect();
  try {
    await c.query('BEGIN');
    const hasil = await fn((text, params) => c.query(text, params).then((r) => r.rows));
    await c.query('COMMIT');
    return hasil;
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

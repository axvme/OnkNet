const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { loadEnvFile } = require('../config/env');

async function migrate() {
  loadEnvFile();
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL kosong.');
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    await db.query('SELECT pg_advisory_lock(727001)');
    await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`);
    await db.query('ALTER TABLE schema_migrations ENABLE ROW LEVEL SECURITY');
    const dir = path.join(__dirname, 'migrations');
    for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
      const done = await db.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
      if (done.rowCount) continue;
      await db.query('BEGIN');
      try {
        await db.query(fs.readFileSync(path.join(dir, name), 'utf8'));
        await db.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        await db.query('COMMIT');
        console.log(`Migrasi diterapkan: ${name}`);
      } catch (err) {
        await db.query('ROLLBACK');
        throw err;
      }
    }
  } finally {
    await db.end();
  }
}

migrate().catch((err) => {
  console.error(`Migrasi gagal: ${err.message}`);
  process.exit(1);
});

const { Pool } = require('pg');
require('dotenv').config();

if (!process.env.DATABASE_URL) {
  // eslint-disable-next-line no-console
  console.warn('[db] DATABASE_URL is not set. Copy backend/.env.example to backend/.env and configure it.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  // eslint-disable-next-line no-console
  console.error('[db] Unexpected PostgreSQL error on idle client', err);
});

async function testConnection() {
  const client = await pool.connect();
  try {
    await client.query('SELECT 1');
    // eslint-disable-next-line no-console
    console.log('[db] PostgreSQL connection verified.');
  } finally {
    client.release();
  }
}

module.exports = { pool, testConnection };
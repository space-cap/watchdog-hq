import pkg from 'pg';
const { Client } = pkg;

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  console.error('[Auth Migration] DATABASE_URL environment variable is required.');
  process.exit(1);
}

async function runAuthMigration() {
  console.log('[Auth Migration] Connecting to PostgreSQL database...');
  const isSslDisabled = connectionString.includes('sslmode=disable');
  const client = new Client({
    connectionString,
    ssl: isSslDisabled ? false : { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('[Auth Migration] Connected successfully!');

    console.log('[Auth Migration] Adding password_hash column to users table...');
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
    `);

    console.log('[Auth Migration] Successfully added password_hash column!');
  } catch (err) {
    console.error('[Auth Migration] Error:', err);
  } finally {
    await client.end();
  }
}

runAuthMigration();

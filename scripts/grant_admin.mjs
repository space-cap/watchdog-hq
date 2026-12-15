import pkg from 'pg';
const { Client } = pkg;

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://neondb_owner:npg_vpI7DBm0oRew@ep-young-breeze-aoz29ou7.c-2.ap-southeast-1.aws.neon.tech:5432/watchdogdb?sslmode=require';

const args = process.argv.slice(2);
const isRevoke = args.includes('--revoke');
const emailArg = args.find((a) => !a.startsWith('--'));

if (!emailArg) {
  console.error('Usage: npm run ops:grant-admin -- <email> [--revoke]');
  process.exit(1);
}

const targetEmail = emailArg.toLowerCase().trim();
const nextRole = isRevoke ? 'user' : 'admin';

async function run() {
  const isSslDisabled = connectionString.includes('sslmode=disable');
  const client = new Client({
    connectionString,
    ssl: isSslDisabled ? false : { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';`);

    const res = await client.query(
      'UPDATE users SET role = $1 WHERE email = $2 RETURNING id, email, name, role',
      [nextRole, targetEmail]
    );

    if (res.rowCount === 0) {
      console.error(`[Ops] User not found: ${targetEmail}`);
      process.exitCode = 1;
      return;
    }

    console.log(`[Ops] Updated role -> ${nextRole}:`, res.rows[0]);
  } catch (err) {
    console.error('[Ops] Failed to update user role:', err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

run();

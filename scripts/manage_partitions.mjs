import pkg from 'pg';
const { Client } = pkg;

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://neondb_owner:npg_vpI7DBm0oRew@ep-young-breeze-aoz29ou7.c-2.ap-southeast-1.aws.neon.tech:5432/watchdogdb?sslmode=require';

const MONTHS_AHEAD = Math.max(1, parseInt(process.env.PARTITION_MONTHS_AHEAD || '6', 10));
const RETENTION_MONTHS = Math.max(1, parseInt(process.env.PARTITION_RETENTION_MONTHS || '3', 10));

function getUtcMonthBounds(year, monthIndex0) {
  const start = new Date(Date.UTC(year, monthIndex0, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex0 + 1, 1, 0, 0, 0));
  const yyyy = start.getUTCFullYear();
  const mm = String(start.getUTCMonth() + 1).padStart(2, '0');
  return {
    tableName: `health_logs_${yyyy}_${mm}`,
    fromIso: start.toISOString(),
    toIso: end.toISOString(),
  };
}

async function managePartitions() {
  const isSslDisabled = connectionString.includes('sslmode=disable');
  const client = new Client({
    connectionString,
    ssl: isSslDisabled ? false : { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log(
      `[Partitions] Connected. Ensuring ${MONTHS_AHEAD} months ahead (Retention: ${RETENTION_MONTHS} months)...`
    );

    const now = new Date();
    const baseYear = now.getUTCFullYear();
    const baseMonth = now.getUTCMonth();

    // 1. Pre-create partitions for current month + upcoming months
    for (let offset = 0; offset < MONTHS_AHEAD; offset++) {
      const b = getUtcMonthBounds(baseYear, baseMonth + offset);
      await client.query(`
        CREATE TABLE IF NOT EXISTS ${b.tableName} PARTITION OF health_logs
        FOR VALUES FROM ('${b.fromIso}') TO ('${b.toIso}');
      `);
      console.log(`[Partitions] Verified/Created: ${b.tableName} (${b.fromIso} ~ ${b.toIso})`);
    }

    // 2. Drop expired partitions older than RETENTION_MONTHS
    const cutoff = new Date(Date.UTC(baseYear, baseMonth - RETENTION_MONTHS, 1, 0, 0, 0));
    const cutoffKey = cutoff.getUTCFullYear() * 100 + (cutoff.getUTCMonth() + 1);

    const existingRes = await client.query(`
      SELECT c.relname
      FROM pg_inherits i
      JOIN pg_class c ON c.oid = i.inhrelid
      JOIN pg_class p ON p.oid = i.inhparent
      WHERE p.relname = 'health_logs'
      ORDER BY c.relname;
    `);

    for (const row of existingRes.rows) {
      const match = /^health_logs_(\d{4})_(\d{2})$/.exec(row.relname);
      if (!match) continue;
      const partKey = Number(match[1]) * 100 + Number(match[2]);
      if (partKey < cutoffKey) {
        await client.query(`DROP TABLE IF EXISTS ${row.relname};`);
        console.log(`[Partitions] Dropped expired partition: ${row.relname}`);
      }
    }

    console.log('[Partitions] Partition maintenance completed.');
  } catch (err) {
    console.error('[Partitions] [Error] Failed:', err);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

managePartitions();

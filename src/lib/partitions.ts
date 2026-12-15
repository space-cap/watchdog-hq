import { pool } from '@/lib/db';

const ensuredMonths = new Set<string>();

function getUtcMonthBounds(year: number, monthIndex0: number) {
  const start = new Date(Date.UTC(year, monthIndex0, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex0 + 1, 1, 0, 0, 0));
  const yyyy = start.getUTCFullYear();
  const mm = String(start.getUTCMonth() + 1).padStart(2, '0');
  return {
    key: `${yyyy}_${mm}`,
    tableName: `health_logs_${yyyy}_${mm}`,
    fromIso: start.toISOString(),
    toIso: end.toISOString(),
  };
}

/**
 * Ensures the monthly PostgreSQL partition for the given timestamp exists.
 * Uses an in-memory Set to avoid running DDL on every request.
 */
export async function ensurePartitionForDate(date: Date = new Date()): Promise<void> {
  const dbType = (
    process.env.DATABASE_TYPE || (process.env.NODE_ENV === 'production' ? 'postgres' : 'sqlite')
  ).toLowerCase();
  if (dbType !== 'postgres') return;

  const current = getUtcMonthBounds(date.getUTCFullYear(), date.getUTCMonth());
  const next = getUtcMonthBounds(date.getUTCFullYear(), date.getUTCMonth() + 1);

  for (const target of [current, next]) {
    if (ensuredMonths.has(target.key)) continue;
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${target.tableName} PARTITION OF health_logs
       FOR VALUES FROM ('${target.fromIso}') TO ('${target.toIso}')`
    );
    ensuredMonths.add(target.key);
  }
}

/**
 * Creates future monthly partitions and drops partitions older than retentionMonths.
 */
export async function syncHealthLogPartitions(
  monthsAhead = 6,
  retentionMonths = 3
): Promise<{ createdOrVerified: string[]; dropped: string[] }> {
  const now = new Date();
  const baseYear = now.getUTCFullYear();
  const baseMonth = now.getUTCMonth();

  const createdOrVerified: string[] = [];
  for (let offset = 0; offset < monthsAhead; offset++) {
    const b = getUtcMonthBounds(baseYear, baseMonth + offset);
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${b.tableName} PARTITION OF health_logs
       FOR VALUES FROM ('${b.fromIso}') TO ('${b.toIso}')`
    );
    ensuredMonths.add(b.key);
    createdOrVerified.push(b.tableName);
  }

  const cutoffDate = new Date(Date.UTC(baseYear, baseMonth - retentionMonths, 1, 0, 0, 0));
  const cutoffKey =
    cutoffDate.getUTCFullYear() * 100 + (cutoffDate.getUTCMonth() + 1);

  const existingRes = await pool.query<{ relname: string }>(`
    SELECT c.relname
    FROM pg_inherits i
    JOIN pg_class c ON c.oid = i.inhrelid
    JOIN pg_class p ON p.oid = i.inhparent
    WHERE p.relname = 'health_logs'
    ORDER BY c.relname
  `);

  const dropped: string[] = [];
  for (const row of existingRes.rows) {
    const match = /^health_logs_(\d{4})_(\d{2})$/.exec(row.relname);
    if (!match) continue;
    const partKey = Number(match[1]) * 100 + Number(match[2]);
    if (partKey < cutoffKey) {
      await pool.query(`DROP TABLE IF EXISTS ${row.relname}`);
      ensuredMonths.delete(`${match[1]}_${match[2]}`);
      dropped.push(row.relname);
    }
  }

  return { createdOrVerified, dropped };
}

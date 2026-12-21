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
 * 환경변수(PARTITION_MONTHS_AHEAD, PARTITION_RETENTION_MONTHS)에서 파티션 설정을 읽습니다.
 */
export function getPartitionConfigFromEnv(): {
  monthsAhead: number;
  retentionMonths: number;
} {
  const parsedAhead = parseInt(process.env.PARTITION_MONTHS_AHEAD || '6', 10);
  const parsedRetention = parseInt(process.env.PARTITION_RETENTION_MONTHS || '3', 10);
  return {
    monthsAhead: Number.isFinite(parsedAhead) ? Math.max(1, Math.min(24, parsedAhead)) : 6,
    retentionMonths: Number.isFinite(parsedRetention)
      ? Math.max(1, Math.min(60, parsedRetention))
      : 3,
  };
}

/**
 * Creates future monthly partitions and drops partitions older than retentionMonths.
 */
export async function syncHealthLogPartitions(
  monthsAhead?: number,
  retentionMonths?: number
): Promise<{
  createdOrVerified: string[];
  dropped: string[];
  monthsAhead: number;
  retentionMonths: number;
}> {
  const envCfg = getPartitionConfigFromEnv();
  const effectiveMonthsAhead = monthsAhead ?? envCfg.monthsAhead;
  const effectiveRetentionMonths = retentionMonths ?? envCfg.retentionMonths;
  const now = new Date();
  const baseYear = now.getUTCFullYear();
  const baseMonth = now.getUTCMonth();

  const createdOrVerified: string[] = [];
  for (let offset = 0; offset < effectiveMonthsAhead; offset++) {
    const b = getUtcMonthBounds(baseYear, baseMonth + offset);
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${b.tableName} PARTITION OF health_logs
       FOR VALUES FROM ('${b.fromIso}') TO ('${b.toIso}')`
    );
    ensuredMonths.add(b.key);
    createdOrVerified.push(b.tableName);
  }

  const cutoffDate = new Date(Date.UTC(baseYear, baseMonth - effectiveRetentionMonths, 1, 0, 0, 0));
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

  return {
    createdOrVerified,
    dropped,
    monthsAhead: effectiveMonthsAhead,
    retentionMonths: effectiveRetentionMonths,
  };
}

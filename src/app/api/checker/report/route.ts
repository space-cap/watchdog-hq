import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, memoryStore, pool, queryDB } from '@/lib/db';
import { dispatchAlerts } from '@/lib/notifier';
import { ensurePartitionForDate } from '@/lib/partitions';

const CHECKER_TOKEN = process.env.CHECKER_TOKEN || 'watchdog-secret-token';

interface ReportItem {
  target_id: number;
  status_code: number;
  latency_ms: number;
  is_success: boolean;
  error_message?: string;
  timestamp?: string;
}

// In-memory cache for target status transition detection (targetId -> isSuccess)
const targetStatusCache = new Map<number, boolean>();

async function hydrateMissingStatusCache(targetIds: number[]): Promise<void> {
  const missingIds = targetIds.filter((id) => !targetStatusCache.has(id));
  if (missingIds.length === 0) return;

  if (DB_TYPE === 'postgres') {
    const res = await pool.query<{ target_id: string | number; is_success: boolean }>(
      `SELECT DISTINCT ON (target_id) target_id, is_success
       FROM health_logs
       WHERE target_id = ANY($1::bigint[])
       ORDER BY target_id, timestamp DESC`,
      [missingIds]
    );
    for (const row of res.rows) {
      targetStatusCache.set(Number(row.target_id), Boolean(row.is_success));
    }
  } else {
    for (const id of missingIds) {
      const rows = await queryDB<{ is_success: boolean }>(
        'SELECT is_success FROM health_logs WHERE target_id = $1 ORDER BY timestamp DESC LIMIT 1',
        [id]
      );
      if (rows && rows[0]) {
        targetStatusCache.set(id, Boolean(rows[0].is_success));
      }
    }
  }

  // Targets with no historical logs default to true (ONLINE) baseline
  for (const id of missingIds) {
    if (!targetStatusCache.has(id)) {
      targetStatusCache.set(id, true);
    }
  }
}

interface NormalizedReport {
  targetId: number;
  statusCode: number | null;
  latencyMs: number;
  isSuccess: boolean;
  errorMessage: string;
  timestamp: Date;
}

function getBucketHourUtc(date: Date): Date {
  return new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      0,
      0,
      0
    )
  );
}

async function rollupHourlyStats(normalized: NormalizedReport[]): Promise<void> {
  const buckets = new Map<
    string,
    {
      targetId: number;
      bucketHour: Date;
      totalChecks: number;
      successChecks: number;
      sumLatencyMs: number;
      maxLatencyMs: number;
    }
  >();

  for (const row of normalized) {
    const bucketHour = getBucketHourUtc(row.timestamp);
    const key = `${row.targetId}:${bucketHour.toISOString()}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.totalChecks += 1;
      if (row.isSuccess) existing.successChecks += 1;
      existing.sumLatencyMs += row.latencyMs;
      if (row.latencyMs > existing.maxLatencyMs) existing.maxLatencyMs = row.latencyMs;
    } else {
      buckets.set(key, {
        targetId: row.targetId,
        bucketHour,
        totalChecks: 1,
        successChecks: row.isSuccess ? 1 : 0,
        sumLatencyMs: row.latencyMs,
        maxLatencyMs: row.latencyMs,
      });
    }
  }

  const aggList = Array.from(buckets.values());
  if (aggList.length === 0) return;

  if (DB_TYPE === 'postgres') {
    await pool.query(
      `INSERT INTO health_hourly_stats (
         target_id, bucket_hour, total_checks, success_checks, sum_latency_ms, max_latency_ms
       )
       SELECT * FROM UNNEST(
         $1::bigint[],
         $2::timestamptz[],
         $3::int[],
         $4::int[],
         $5::bigint[],
         $6::int[]
       )
       ON CONFLICT (target_id, bucket_hour) DO UPDATE SET
         total_checks = health_hourly_stats.total_checks + EXCLUDED.total_checks,
         success_checks = health_hourly_stats.success_checks + EXCLUDED.success_checks,
         sum_latency_ms = health_hourly_stats.sum_latency_ms + EXCLUDED.sum_latency_ms,
         max_latency_ms = GREATEST(health_hourly_stats.max_latency_ms, EXCLUDED.max_latency_ms)`,
      [
        aggList.map((a) => a.targetId),
        aggList.map((a) => a.bucketHour),
        aggList.map((a) => a.totalChecks),
        aggList.map((a) => a.successChecks),
        aggList.map((a) => a.sumLatencyMs),
        aggList.map((a) => a.maxLatencyMs),
      ]
    );
    return;
  }

  for (const agg of aggList) {
    await queryDB(
      `INSERT INTO health_hourly_stats (
         target_id, bucket_hour, total_checks, success_checks, sum_latency_ms, max_latency_ms
       ) VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT(target_id, bucket_hour) DO UPDATE SET
         total_checks = total_checks + excluded.total_checks,
         success_checks = success_checks + excluded.success_checks,
         sum_latency_ms = sum_latency_ms + excluded.sum_latency_ms,
         max_latency_ms = MAX(max_latency_ms, excluded.max_latency_ms)`,
      [
        agg.targetId,
        agg.bucketHour.toISOString(),
        agg.totalChecks,
        agg.successChecks,
        agg.sumLatencyMs,
        agg.maxLatencyMs,
      ]
    );
  }
}

async function persistReportsBatch(reports: ReportItem[]): Promise<boolean> {
  const normalized: NormalizedReport[] = reports.map((item) => ({
    targetId: Number(item.target_id),
    statusCode: item.status_code ? Number(item.status_code) : null,
    latencyMs: item.latency_ms ? Number(item.latency_ms) : 0,
    isSuccess: Boolean(item.is_success),
    errorMessage: item.error_message || '',
    timestamp: item.timestamp ? new Date(item.timestamp) : new Date(),
  }));

  if (DB_TYPE === 'postgres') {
    const checkedMonths = new Set<string>();
    for (const row of normalized) {
      const key = `${row.timestamp.getUTCFullYear()}_${row.timestamp.getUTCMonth()}`;
      if (!checkedMonths.has(key)) {
        await ensurePartitionForDate(row.timestamp);
        checkedMonths.add(key);
      }
    }

    await pool.query(
      `INSERT INTO health_logs (target_id, status_code, latency_ms, is_success, error_message, timestamp)
       SELECT * FROM UNNEST(
         $1::bigint[],
         $2::int[],
         $3::int[],
         $4::boolean[],
         $5::text[],
         $6::timestamptz[]
       )`,
      [
        normalized.map((r) => r.targetId),
        normalized.map((r) => r.statusCode),
        normalized.map((r) => r.latencyMs),
        normalized.map((r) => r.isSuccess),
        normalized.map((r) => r.errorMessage),
        normalized.map((r) => r.timestamp),
      ]
    );
    await rollupHourlyStats(normalized);
    return true;
  }

  for (const row of normalized) {
    await queryDB(
      `INSERT INTO health_logs (target_id, status_code, latency_ms, is_success, error_message, timestamp)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        row.targetId,
        row.statusCode,
        row.latencyMs,
        row.isSuccess,
        row.errorMessage,
        row.timestamp,
      ]
    );
  }
  await rollupHourlyStats(normalized);
  return true;
}

export async function POST(request: NextRequest) {
  const token = request.headers.get('X-Checker-Token');

  if (token !== CHECKER_TOKEN) {
    return NextResponse.json(
      { error: 'Unauthorized', message: 'Invalid or missing X-Checker-Token header' },
      { status: 401 }
    );
  }

  try {
    const reports: ReportItem[] = await request.json();

    if (!Array.isArray(reports) || reports.length === 0) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'Body must be a non-empty array of report objects' },
        { status: 400 }
      );
    }

    const uniqueTargetIds = Array.from(new Set(reports.map((r) => Number(r.target_id))));

    // Hydrate cache before inserting new rows so cold starts see prior state
    try {
      await hydrateMissingStatusCache(uniqueTargetIds);
    } catch {
      for (const id of uniqueTargetIds) {
        if (!targetStatusCache.has(id)) {
          targetStatusCache.set(id, true);
        }
      }
    }

    let dbSuccess = false;
    try {
      dbSuccess = await persistReportsBatch(reports);
    } catch (err) {
      console.error('[Checker Report] Batch persistence failed:', err);
      dbSuccess = false;
    }

    // Evaluate transitions in chronological order and await all alert dispatches
    const orderedReports = [...reports].sort((a, b) => {
      const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return ta - tb;
    });

    const alertPromises: Promise<void>[] = [];
    for (const item of orderedReports) {
      const targetId = Number(item.target_id);
      const prevSuccess = targetStatusCache.get(targetId);

      if (prevSuccess === undefined) {
        targetStatusCache.set(targetId, item.is_success);
        if (!item.is_success) {
          alertPromises.push(triggerTransitionAlert(item));
        }
      } else if (prevSuccess !== item.is_success) {
        targetStatusCache.set(targetId, item.is_success);
        alertPromises.push(triggerTransitionAlert(item));
      }
    }

    if (alertPromises.length > 0) {
      await Promise.allSettled(alertPromises);
    }

    // Keep memoryStore updated for development UI fallback
    memoryStore.addLogs(
      reports.map((r) => ({
        ...r,
        error_message: r.error_message || '',
      }))
    );

    return NextResponse.json({
      status: 'success',
      processed_records: reports.length,
      db_persisted: dbSuccess,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

async function triggerTransitionAlert(item: ReportItem) {
  let targetName = `Target #${item.target_id}`;
  let targetUrl = 'http://localhost';
  let userId: string | undefined = undefined;

  try {
    const targets = await queryDB<any>(
      'SELECT name, url, user_id FROM health_targets WHERE id = $1',
      [item.target_id]
    );
    if (targets && targets[0]) {
      targetName = targets[0].name;
      targetUrl = targets[0].url;
      userId = targets[0].user_id;
    } else {
      const memTarget = memoryStore.targets.find((t) => t.id === item.target_id);
      if (memTarget) {
        targetName = memTarget.name;
        targetUrl = memTarget.url;
      }
    }
  } catch {
    const memTarget = memoryStore.targets.find((t) => t.id === item.target_id);
    if (memTarget) {
      targetName = memTarget.name;
      targetUrl = memTarget.url;
    }
  }

  await dispatchAlerts(
    item.target_id,
    targetName,
    targetUrl,
    item.is_success,
    item.status_code,
    item.latency_ms,
    item.error_message,
    userId
  );
}

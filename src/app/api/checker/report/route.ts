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

interface TargetAlertState {
  targetId: number;
  name: string;
  url: string;
  userId?: string;
  failThreshold: number;
  consecutiveFailures: number;
  isDownAlerted: boolean;
  dirty?: boolean;
}

// Fallback in-memory alert state cache (used when DB fallback fails)
const fallbackAlertStateCache = new Map<number, TargetAlertState>();

async function loadTargetAlertStates(targetIds: number[]): Promise<Map<number, TargetAlertState>> {
  const states = new Map<number, TargetAlertState>();
  if (targetIds.length === 0) return states;

  try {
    if (DB_TYPE === 'postgres') {
      const res = await pool.query<{
        id: string | number;
        name: string;
        url: string;
        user_id: string | null;
        fail_threshold: number | null;
        consecutive_failures: number | null;
        is_down_alerted: boolean | null;
      }>(
        `SELECT id, name, url, user_id,
                COALESCE(fail_threshold, 2) AS fail_threshold,
                COALESCE(consecutive_failures, 0) AS consecutive_failures,
                COALESCE(is_down_alerted, false) AS is_down_alerted
         FROM health_targets
         WHERE id = ANY($1::bigint[])`,
        [targetIds]
      );
      for (const row of res.rows) {
        const id = Number(row.id);
        const state: TargetAlertState = {
          targetId: id,
          name: row.name,
          url: row.url,
          userId: row.user_id || undefined,
          failThreshold: Math.min(5, Math.max(1, Number(row.fail_threshold) || 2)),
          consecutiveFailures: Math.max(0, Number(row.consecutive_failures) || 0),
          isDownAlerted: Boolean(row.is_down_alerted),
        };
        states.set(id, state);
        fallbackAlertStateCache.set(id, { ...state });
      }
    } else {
      for (const id of targetIds) {
        const rows = await queryDB<any>(
          `SELECT id, name, url, user_id, fail_threshold, consecutive_failures, is_down_alerted
           FROM health_targets
           WHERE id = $1`,
          [id]
        );
        if (rows && rows[0]) {
          const row = rows[0];
          const state: TargetAlertState = {
            targetId: id,
            name: row.name,
            url: row.url,
            userId: row.user_id ? String(row.user_id) : undefined,
            failThreshold: Math.min(5, Math.max(1, Number(row.fail_threshold) || 2)),
            consecutiveFailures: Math.max(0, Number(row.consecutive_failures) || 0),
            isDownAlerted: Boolean(row.is_down_alerted),
          };
          states.set(id, state);
          fallbackAlertStateCache.set(id, { ...state });
        }
      }
    }
  } catch {
    // Fallback to memoryStore / cache below
  }

  for (const id of targetIds) {
    if (states.has(id)) continue;
    const cached = fallbackAlertStateCache.get(id);
    if (cached) {
      states.set(id, { ...cached });
      continue;
    }
    const memTarget = memoryStore.targets.find((t) => t.id === id);
    const state: TargetAlertState = {
      targetId: id,
      name: memTarget?.name || `Target #${id}`,
      url: memTarget?.url || 'http://localhost',
      failThreshold: memTarget?.fail_threshold ?? 2,
      consecutiveFailures: memTarget?.consecutive_failures ?? 0,
      isDownAlerted: memTarget?.is_down_alerted ?? false,
    };
    states.set(id, state);
    fallbackAlertStateCache.set(id, { ...state });
  }

  return states;
}

async function persistTargetAlertStates(states: Map<number, TargetAlertState>): Promise<void> {
  const dirtyStates = Array.from(states.values()).filter((s) => s.dirty);
  if (dirtyStates.length === 0) return;

  for (const s of dirtyStates) {
    fallbackAlertStateCache.set(s.targetId, { ...s, dirty: false });
    const memTarget = memoryStore.targets.find((t) => t.id === s.targetId);
    if (memTarget) {
      memTarget.consecutive_failures = s.consecutiveFailures;
      memTarget.is_down_alerted = s.isDownAlerted;
    }
  }

  try {
    if (DB_TYPE === 'postgres') {
      await pool.query(
        `UPDATE health_targets AS t
         SET consecutive_failures = v.consecutive_failures,
             is_down_alerted = v.is_down_alerted
         FROM UNNEST(
           $1::bigint[],
           $2::int[],
           $3::boolean[]
         ) AS v(id, consecutive_failures, is_down_alerted)
         WHERE t.id = v.id`,
        [
          dirtyStates.map((s) => s.targetId),
          dirtyStates.map((s) => s.consecutiveFailures),
          dirtyStates.map((s) => s.isDownAlerted),
        ]
      );
      return;
    }

    for (const s of dirtyStates) {
      await queryDB(
        `UPDATE health_targets
         SET consecutive_failures = $1, is_down_alerted = $2
         WHERE id = $3`,
        [s.consecutiveFailures, s.isDownAlerted, s.targetId]
      );
    }
  } catch (err) {
    console.error('[Checker Report] Failed to persist target alert states:', err);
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

    // Load threshold & current failure counters before processing transitions
    const alertStates = await loadTargetAlertStates(uniqueTargetIds);

    let dbSuccess = false;
    try {
      dbSuccess = await persistReportsBatch(reports);
    } catch (err) {
      console.error('[Checker Report] Batch persistence failed:', err);
      dbSuccess = false;
    }

    // Evaluate transitions in chronological order using fail_threshold and await all alert dispatches
    const orderedReports = [...reports].sort((a, b) => {
      const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return ta - tb;
    });

    const alertPromises: Promise<void>[] = [];
    for (const item of orderedReports) {
      const targetId = Number(item.target_id);
      const state = alertStates.get(targetId);
      if (!state) continue;

      if (item.is_success) {
        if (state.consecutiveFailures !== 0) {
          state.consecutiveFailures = 0;
          state.dirty = true;
        }
        if (state.isDownAlerted) {
          state.isDownAlerted = false;
          state.dirty = true;
          alertPromises.push(triggerTransitionAlert(item, state));
        }
      } else {
        state.consecutiveFailures += 1;
        state.dirty = true;
        if (!state.isDownAlerted && state.consecutiveFailures >= state.failThreshold) {
          state.isDownAlerted = true;
          alertPromises.push(triggerTransitionAlert(item, state));
        }
      }
    }

    await persistTargetAlertStates(alertStates);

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

async function triggerTransitionAlert(item: ReportItem, state: TargetAlertState) {
  await dispatchAlerts(
    item.target_id,
    state.name,
    state.url,
    item.is_success,
    item.status_code,
    item.latency_ms,
    item.error_message,
    state.userId
  );
}

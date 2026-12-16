'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  BarChart3,
  Activity,
  CheckCircle2,
  Zap,
  Gauge,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { HealthStatusTarget } from '@/components/APICard';

interface StatsBucket {
  bucket_hour: string;
  total_checks: number;
  success_checks: number;
  uptime_percent: number;
  avg_latency_ms: number;
  max_latency_ms: number;
}

interface RecentLogItem {
  status_code: number | null;
  latency_ms: number;
  is_success: boolean;
  error_message: string | null;
  timestamp: string;
}

interface StatsResponse {
  target_id: number;
  hours: number;
  summary: {
    total_checks: number;
    success_checks: number;
    uptime_percent: number;
    avg_latency_ms: number;
    max_latency_ms: number;
  };
  buckets: StatsBucket[];
  recent_logs?: RecentLogItem[];
}

interface TargetStatsModalProps {
  target: HealthStatusTarget | null;
  onClose: () => void;
}

const PERIOD_OPTIONS: Array<{ hours: 24 | 168 | 720; label: string }> = [
  { hours: 24, label: '24시간' },
  { hours: 168, label: '7일' },
  { hours: 720, label: '30일' },
];

export const TargetStatsModal: React.FC<TargetStatsModalProps> = ({ target, onClose }) => {
  const [hours, setHours] = useState<24 | 168 | 720>(24);
  const [chartMode, setChartMode] = useState<'uptime' | 'latency'>('uptime');
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredBucket, setHoveredBucket] = useState<StatsBucket | null>(null);

  const fetchStats = useCallback(async () => {
    if (!target) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/health/stats?target_id=${target.id}&hours=${hours}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || '통계 데이터를 불러오지 못했습니다.');
      }
      const data: StatsResponse = await res.json();
      setStats(data);
      setHoveredBucket(data.buckets.length > 0 ? data.buckets[data.buckets.length - 1] : null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [target, hours]);

  useEffect(() => {
    if (target) {
      fetchStats();
    } else {
      setStats(null);
      setHoveredBucket(null);
    }
  }, [target, fetchStats]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  if (!target) return null;

  const summary = stats?.summary;
  const buckets = stats?.buckets || [];
  const maxChartLatency = Math.max(
    10,
    ...buckets.map((b) => Math.max(b.avg_latency_ms, b.max_latency_ms))
  );
  const failedChecks = summary ? Math.max(0, summary.total_checks - summary.success_checks) : 0;

  const formatBucketTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('ko-KR', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="instrument-card w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex items-start justify-between gap-4 shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BarChart3 size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h3 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {target.name} · 상세 가용성 통계
              </h3>
            </div>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
              {target.url} ({target.interval_seconds}s 주기 · 임계치 {target.fail_threshold ?? 2}회)
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fetchStats}
              disabled={isLoading}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title="새로고침"
              aria-label="새로고침"
            >
              <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="닫기"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Period Switcher + Chart Mode */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border font-mono text-xs"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.hours}
                  type="button"
                  onClick={() => setHours(opt.hours)}
                  className={`px-3 py-1 rounded-md font-bold transition-colors ${
                    hours === opt.hours
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg border font-mono text-xs"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setChartMode('uptime')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  chartMode === 'uptime'
                    ? 'bg-emerald-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                가동률 (%)
              </button>
              <button
                type="button"
                onClick={() => setChartMode('latency')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  chartMode === 'latency'
                    ? 'bg-cyan-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                응답속도 (ms)
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
          )}

          {/* Top KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono">
            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
                <CheckCircle2 size={12} /> 전체 가동률
              </div>
              <div
                className={`text-xl font-bold ${
                  !summary || summary.uptime_percent >= 99
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : summary.uptime_percent >= 95
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {summary ? `${summary.uptime_percent.toFixed(2)}%` : '—'}
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5">
                {summary ? `실패 ${failedChecks.toLocaleString()}건` : '집계 중'}
              </div>
            </div>

            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
                <Activity size={12} /> 총 점검 횟수
              </div>
              <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {summary ? summary.total_checks.toLocaleString() : '—'}
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5">
                {summary ? `정상 ${summary.success_checks.toLocaleString()}회` : '집계 중'}
              </div>
            </div>

            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
                <Zap size={12} /> 평균 응답속도
              </div>
              <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {summary ? `${summary.avg_latency_ms} ms` : '—'}
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5">시간별 가중 평균</div>
            </div>

            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1 mb-1">
                <Gauge size={12} /> 최대 응답속도
              </div>
              <div className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                {summary ? `${summary.max_latency_ms} ms` : '—'}
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5">구간 피크 지연</div>
            </div>
          </div>

          {/* Hourly Bar Chart */}
          <div
            className="p-4 rounded-xl border"
            style={{
              backgroundColor: 'var(--bg-surface-elevated)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                {chartMode === 'uptime' ? '시간별 가동률 추이' : '시간별 평균/최대 응답지연 추이'}
              </span>
              {hoveredBucket && (
                <span className="font-mono text-[11px] text-zinc-600 dark:text-zinc-300">
                  {formatBucketTime(hoveredBucket.bucket_hour)} · 가동률{' '}
                  <strong>{hoveredBucket.uptime_percent}%</strong> · 평균{' '}
                  <strong>{hoveredBucket.avg_latency_ms}ms</strong> (최대 {hoveredBucket.max_latency_ms}
                  ms, {hoveredBucket.total_checks}회)
                </span>
              )}
            </div>

            {isLoading && buckets.length === 0 ? (
              <div className="h-44 flex items-center justify-center font-mono text-xs text-zinc-500 animate-pulse">
                시간별 통계 데이터를 불러오는 중...
              </div>
            ) : buckets.length === 0 ? (
              <div className="h-44 flex items-center justify-center font-mono text-xs text-zinc-500 border border-dashed rounded-lg border-zinc-300 dark:border-zinc-700">
                선택한 기간 내 집계된 시간별 통계가 아직 없습니다.
              </div>
            ) : (
              <div>
                <div className="h-44 flex items-end gap-[2px] pt-2 pb-1 px-1 overflow-x-auto">
                  {buckets.map((b) => {
                    const heightPct =
                      chartMode === 'uptime'
                        ? Math.max(8, b.uptime_percent)
                        : Math.max(8, Math.round((b.avg_latency_ms / maxChartLatency) * 100));

                    const barColor =
                      chartMode === 'uptime'
                        ? b.uptime_percent >= 99
                          ? 'bg-emerald-500 hover:bg-emerald-400'
                          : b.uptime_percent >= 90
                            ? 'bg-amber-500 hover:bg-amber-400'
                            : 'bg-rose-500 hover:bg-rose-400'
                        : b.avg_latency_ms <= 300
                          ? 'bg-cyan-500 hover:bg-cyan-400'
                          : b.avg_latency_ms <= 1000
                            ? 'bg-amber-500 hover:bg-amber-400'
                            : 'bg-rose-500 hover:bg-rose-400';

                    const isSelected = hoveredBucket?.bucket_hour === b.bucket_hour;

                    return (
                      <div
                        key={b.bucket_hour}
                        onMouseEnter={() => setHoveredBucket(b)}
                        onClick={() => setHoveredBucket(b)}
                        className="flex-1 min-w-[6px] h-full flex items-end cursor-pointer group"
                        title={`${formatBucketTime(b.bucket_hour)} | 가동률 ${b.uptime_percent}% | 평균 ${b.avg_latency_ms}ms`}
                      >
                        <div
                          className={`w-full rounded-t-[2px] transition-all ${barColor} ${
                            isSelected ? 'ring-2 ring-zinc-900 dark:ring-white/80' : 'opacity-85'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between font-mono text-[10px] text-zinc-500 mt-1.5 px-1">
                  <span>{formatBucketTime(buckets[0].bucket_hour)}</span>
                  <span>{formatBucketTime(buckets[buckets.length - 1].bucket_hour)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Recent Raw Logs */}
          {stats?.recent_logs && stats.recent_logs.length > 0 && (
            <div>
              <h4 className="text-xs font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                최근 점검 로그 (최신 {stats.recent_logs.length}건)
              </h4>
              <div
                className="rounded-lg border divide-y font-mono text-[11px] overflow-hidden"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                {stats.recent_logs.map((log, idx) => (
                  <div
                    key={`${log.timestamp}-${idx}`}
                    className="px-3 py-2 flex items-center justify-between gap-3"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          log.is_success ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      />
                      <span className="text-zinc-500 shrink-0">
                        {new Date(log.timestamp).toLocaleString('ko-KR', {
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                          hour12: false,
                        })}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          log.is_success
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {log.status_code ? `HTTP ${log.status_code}` : 'ERR'}
                      </span>
                      {log.error_message && (
                        <span className="text-rose-600 dark:text-rose-400 truncate">
                          {log.error_message}
                        </span>
                      )}
                    </div>
                    <span className="text-zinc-600 dark:text-zinc-300 shrink-0">
                      {log.latency_ms} ms
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

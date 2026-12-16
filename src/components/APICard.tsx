'use client';

import React, { useState, useEffect } from 'react';
import { Zap, Hash, Pencil, Trash2, ArrowUpRight, AlertTriangle, Clock, BarChart3 } from 'lucide-react';

export interface HealthStatusTarget {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
  timeout_seconds?: number;
  fail_threshold?: number;
  consecutive_failures?: number;
  status: 'ONLINE' | 'OFFLINE' | 'PENDING' | string;
  last_check: string | null;
  last_latency_ms: number;
  last_status_code: number;
  error_message?: string;
  history: number[]; // 1: success, 0: fail
}

interface APICardProps {
  target: HealthStatusTarget;
  isAdmin: boolean;
  onViewStats?: (target: HealthStatusTarget) => void;
  onEdit?: (target: HealthStatusTarget) => void;
  onDelete?: (id: number, name: string) => void;
}

export const APICard: React.FC<APICardProps> = ({
  target,
  isAdmin,
  onViewStats,
  onEdit,
  onDelete,
}) => {
  const isOnline = target.status === 'ONLINE';
  const isPending = target.status === 'PENDING';

  // Relative timestamp calculation
  const [secondsAgo, setSecondsAgo] = useState<number | null>(null);

  useEffect(() => {
    if (!target.last_check) {
      setSecondsAgo(null);
      return;
    }

    const calcSeconds = () => {
      const checkTime = new Date(target.last_check!).getTime();
      const now = new Date().getTime();
      const diffSec = Math.max(0, Math.floor((now - checkTime) / 1000));
      setSecondsAgo(diffSec);
    };

    calcSeconds();
    const timer = setInterval(calcSeconds, 1000);
    return () => clearInterval(timer);
  }, [target.last_check]);

  // Micro-bars renderer (20 slots for fine-grained instrument look)
  const renderHistoryBars = () => {
    const totalSlots = 20;
    const history = target.history || [];
    const paddingCount = Math.max(0, totalSlots - history.length);
    const bars = [];

    // Empty historical slots
    for (let i = 0; i < paddingCount; i++) {
      bars.push(
        <div
          key={`pad-${i}`}
          className="w-1.5 h-3 rounded-[1px] bg-zinc-200 dark:bg-zinc-800"
          title="이력 대기"
        />
      );
    }

    // Actual check bars
    history.forEach((val, idx) => {
      const isSuccess = val === 1;
      const isLatest = idx === history.length - 1;

      bars.push(
        <div
          key={`hist-${idx}`}
          className={`w-1.5 h-3.5 rounded-[1px] transition-all hover:h-5 ${
            isSuccess
              ? 'bg-emerald-600 dark:bg-emerald-500 hover:bg-emerald-500'
              : 'bg-rose-600 dark:bg-rose-500 hover:bg-rose-500'
          } ${isLatest ? 'ring-1 ring-zinc-900/40 dark:ring-white/60' : ''}`}
          title={isSuccess ? `[#${idx + 1}] 정상 점검` : `[#${idx + 1}] 장애 감지`}
        />
      );
    });

    return <div className="flex items-end gap-1 overflow-x-hidden">{bars}</div>;
  };

  const formatRelativeTime = () => {
    if (isPending || secondsAgo === null) return '대기 중';
    if (secondsAgo <= 10) return '방금 전';
    if (secondsAgo < 60) return `${secondsAgo}초 전`;
    return `${Math.floor(secondsAgo / 60)}분 전`;
  };

  const formattedExactTime = target.last_check
    ? new Date(target.last_check).toLocaleString('ko-KR')
    : undefined;

  return (
    <div
      onClick={() => onViewStats?.(target)}
      className={`instrument-card p-5 flex flex-col justify-between group ${
        onViewStats ? 'cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors' : ''
      }`}
    >
      <div>
        {/* Card Header: Title, URL, Status Badge */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {target.name}
              </h3>
              {isAdmin && target.url !== 'Hidden (Admin Only)' && (
                <a
                  href={target.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors"
                  title="새 창에서 열기"
                >
                  <ArrowUpRight size={13} />
                </a>
              )}
            </div>
            <p className="font-mono text-xs truncate mt-0.5 text-zinc-500 dark:text-zinc-400">
              {target.url}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Status Beacon Pill */}
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold border ${
                isPending
                  ? 'bg-zinc-100 text-zinc-600 border-zinc-300 dark:bg-zinc-800/40 dark:text-zinc-400 dark:border-zinc-700/50'
                  : isOnline
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                  : 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isPending
                    ? 'bg-zinc-500'
                    : isOnline
                    ? 'bg-emerald-600 dark:bg-emerald-500 animate-pulse'
                    : 'bg-rose-600 dark:bg-rose-500 animate-pulse'
                }`}
              />
              <span>{target.status}</span>
            </div>

            {/* Stats, Edit & Delete Actions */}
            {(onViewStats || (isAdmin && (onEdit || onDelete))) && (
              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                {onViewStats && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewStats(target);
                    }}
                    className="p-1 rounded text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                    title="통계 보기"
                    aria-label="통계 보기"
                  >
                    <BarChart3 size={13} />
                  </button>
                )}
                {isAdmin && onEdit && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(target);
                    }}
                    className="p-1 rounded text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    title="수정"
                    aria-label="수정"
                  >
                    <Pencil size={13} />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(target.id, target.name);
                    }}
                    className="p-1 rounded text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                    title="삭제"
                    aria-label="삭제"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 py-3 px-3 rounded-lg border font-mono mb-4 border-zinc-200 dark:border-zinc-800"
          style={{ backgroundColor: 'var(--bg-surface-elevated)' }}>
          <div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold flex items-center gap-1">
              <Zap size={11} /> 응답 지연
            </span>
            <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {isPending ? '—' : `${target.last_latency_ms} ms`}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold flex items-center gap-1">
              <Hash size={11} /> HTTP 응답
            </span>
            <span
              className={`text-sm font-bold ${
                target.last_status_code >= 200 && target.last_status_code < 400
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : target.last_status_code > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-zinc-500'
              }`}
            >
              {isPending ? '—' : target.last_status_code > 0 ? `${target.last_status_code}` : 'TIMEOUT'}
            </span>
          </div>
        </div>

        {/* Failure Message Banner if Offline */}
        {!isOnline && !isPending && target.error_message && (
          <div className="mb-4 p-2.5 rounded-md text-xs font-mono bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 flex items-start gap-2">
            <AlertTriangle size={13} className="shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span className="break-all font-semibold">{target.error_message}</span>
          </div>
        )}
      </div>

      {/* Footer: Micro History Bars + Last Check Time */}
      <div className="pt-3 border-t flex items-center justify-between gap-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <div className="text-[10px] font-mono text-zinc-500 dark:text-zinc-400 mb-1.5 font-semibold">
            {target.interval_seconds}s 주기 · 임계치 {target.fail_threshold ?? 2}회
          </div>
          {renderHistoryBars()}
        </div>

        <div className="text-right font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
          <span
            className="flex items-center gap-1 justify-end font-semibold"
            title={formattedExactTime ? `마지막 점검: ${formattedExactTime}` : undefined}
          >
            <Clock size={11} />
            {formatRelativeTime()}
          </span>
          <span className="text-[10px] text-zinc-500">ICN Node</span>
        </div>
      </div>
    </div>
  );
};

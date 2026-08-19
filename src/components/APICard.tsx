'use client';

import React, { useState, useEffect } from 'react';
import { Zap, Hash, Trash2, Activity } from 'lucide-react';

export interface HealthStatusTarget {
  id: number;
  name: string;
  url: string;
  interval_seconds: number;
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
  onDelete?: (id: number, name: string) => void;
}

export const APICard: React.FC<APICardProps> = ({ target, isAdmin, onDelete }) => {
  const isOnline = target.status === 'ONLINE';
  const isPending = target.status === 'PENDING';

  // Live relative timestamp ticker
  const [secondsAgo, setSecondsAgo] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);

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

  // Flash card border when new data arrives (ring only, no scale)
  useEffect(() => {
    if (target.last_check) {
      setIsFlashing(true);
      const timeout = setTimeout(() => setIsFlashing(false), 1000);
      return () => clearTimeout(timeout);
    }
  }, [target.last_check, target.last_latency_ms]);

  // Render 10 LED history dots — only the newest dot gets ping animation
  const renderHistoryDots = () => {
    const totalDots = 10;
    const history = target.history || [];
    const paddingCount = Math.max(0, totalDots - history.length);
    const dots = [];

    for (let i = 0; i < paddingCount; i++) {
      dots.push(
        <div key={`empty-${i}`} className="history-dot" title="이력 없음" />
      );
    }

    history.forEach((val, idx) => {
      const isSuccess = val === 1;
      const isLatestDot = idx === history.length - 1;

      dots.push(
        <div key={`hist-${idx}`} className="relative flex items-center justify-center">
          {/* Ping ripple only on the LATEST dot */}
          {isLatestDot && (
            <span
              className={`animate-ping absolute inline-flex h-full w-full rounded opacity-60 ${
                isSuccess ? 'bg-emerald-400' : 'bg-red-400'
              }`}
            />
          )}
          <div
            className={`history-dot relative z-10 ${isSuccess ? 'success' : 'fail'}`}
            title={
              isSuccess
                ? `${isLatestDot ? '[최신] ' : ''}정상`
                : `${isLatestDot ? '[최신] ' : ''}장애`
            }
          />
        </div>
      );
    });

    return <div className="flex items-end gap-1.5">{dots}</div>;
  };

  const getRelativeTimeText = () => {
    if (isPending || secondsAgo === null) return '첫 체크 대기 중...';
    if (secondsAgo === 0) return '방금 전 점검 완료';
    if (secondsAgo < 60) return `${secondsAgo}초 전 점검 완료`;
    const min = Math.floor(secondsAgo / 60);
    return `${min}분 전 점검 완료`;
  };

  return (
    <article
      className={`theme-card p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-400 ${
        isFlashing ? 'ring-2 ring-cyan-400/60 shadow-[0_0_20px_rgba(6,182,212,0.12)]' : ''
      } ${!isOnline && !isPending ? 'border-red-400! dark:border-red-600/50!' : ''}`}
      style={
        !isOnline && !isPending
          ? { background: 'rgba(239, 68, 68, 0.04)', borderColor: 'rgba(239, 68, 68, 0.4)' }
          : undefined
      }
    >
      {/* Card Header */}
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-base font-black truncate tracking-wide" style={{ color: 'var(--text-main)' }}>
              {target.name}
            </h3>
            <div className="mt-1 text-xs truncate max-w-[240px]">
              {isAdmin && target.url !== 'Hidden (Admin Only)' ? (
                <a
                  href={target.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-600 dark:text-cyan-400 hover:underline font-mono font-semibold"
                >
                  {target.url}
                </a>
              ) : (
                <span className="font-mono font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {target.url}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Status Badge */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border ${
                isPending
                  ? 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  : isOnline
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-red-300 bg-red-100 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300'
              }`}
            >
              <span className="relative flex h-1.5 w-1.5">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isPending ? 'bg-slate-400' : isOnline ? 'bg-emerald-400' : 'bg-red-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-1.5 w-1.5 ${
                    isPending ? 'bg-slate-500' : isOnline ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                />
              </span>
              {target.status}
            </div>

            {/* Admin Delete */}
            {isAdmin && onDelete && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(target.id, target.name); }}
                className="p-1.5 rounded-lg transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
                style={{ color: 'var(--text-muted)' }}
                title="대상 삭제"
                type="button"
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Metrics */}
        <div className="space-y-2 mt-3 text-xs border-t pt-3" style={{ borderColor: 'var(--card-border)', color: 'var(--text-sub)' }}>
          <div className="flex justify-between items-center">
            <span className="flex items-center gap-1.5 font-semibold">
              <Zap size={12} style={{ color: 'var(--text-muted)' }} />
              응답 속도
            </span>
            <span
              className={`font-mono font-black text-sm transition-all ${
                isFlashing ? 'text-cyan-600 dark:text-cyan-400' : ''
              }`}
              style={isFlashing ? undefined : { color: 'var(--text-main)' }}
            >
              {isPending ? '—' : `${target.last_latency_ms}ms`}
            </span>
          </div>

          <div className="flex justify-between items-center">
            <span className="flex items-center gap-1.5 font-semibold">
              <Hash size={12} style={{ color: 'var(--text-muted)' }} />
              응답 코드
            </span>
            <span className="font-mono font-black text-sm" style={{ color: 'var(--text-main)' }}>
              {isPending
                ? '—'
                : target.last_status_code > 0
                ? target.last_status_code
                : 'Err'}
            </span>
          </div>

          {/* History Dots */}
          <div className="pt-2">
            <div className="flex justify-between items-center text-[11px] font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>
              <span>최근 10회 이력 (주기: {target.interval_seconds}초)</span>
              <span className="font-mono font-black text-cyan-600 dark:text-cyan-400">LIVE</span>
            </div>
            {renderHistoryDots()}
          </div>
        </div>
      </div>

      {/* Error Box if Offline */}
      {!isOnline && !isPending && target.error_message && (
        <div className="mt-3 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 text-xs font-semibold text-red-800 dark:text-red-300 flex items-start gap-1.5">
          <span className="shrink-0 mt-px">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="inline">
              <path d="M6 2L10.5 10H1.5L6 2Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
              <path d="M6 5.5V7.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
              <circle cx="6" cy="9" r="0.6" fill="currentColor"/>
            </svg>
          </span>
          <span className="break-all">{target.error_message}</span>
        </div>
      )}

      {/* Footer Ticker */}
      <div className="mt-3 pt-2.5 border-t flex items-center justify-between text-[11px] font-semibold" style={{ borderColor: 'var(--card-border)', color: 'var(--text-muted)' }}>
        <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-mono font-black">
          <Activity size={11} className="animate-pulse" />
          ACTIVE
        </span>
        <span className="font-mono">{getRelativeTimeText()}</span>
      </div>
    </article>
  );
};

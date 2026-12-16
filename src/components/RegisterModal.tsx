'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { getPlanPolicy, PlanPolicyMap } from '@/lib/plan-policy';
import { HealthStatusTarget } from '@/components/APICard';

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  planTier?: string;
  planPolicies?: PlanPolicyMap;
  isAdmin?: boolean;
  editingTarget?: HealthStatusTarget | null;
}

const BASE_INTERVAL_OPTIONS = [
  { value: 300, label: '300초 (5분 · Free)' },
  { value: 60, label: '60초 (1분 · Starter+)' },
  { value: 30, label: '30초 (Business+)' },
  { value: 5, label: '5초 (Admin 전용)' },
];

export const RegisterModal: React.FC<RegisterModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  planTier = 'Free',
  planPolicies,
  isAdmin = false,
  editingTarget = null,
}) => {
  const policy = getPlanPolicy(planTier, isAdmin, planPolicies);
  const isEditMode = Boolean(editingTarget);
  const intervalOptions = React.useMemo(() => {
    const map = new Map<number, string>();
    for (const opt of BASE_INTERVAL_OPTIONS) {
      map.set(opt.value, opt.label);
    }
    if (!map.has(policy.minIntervalSeconds)) {
      map.set(
        policy.minIntervalSeconds,
        `${policy.minIntervalSeconds}초 (${policy.planName} 최소 주기)`
      );
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([value, label]) => ({ value, label }));
  }, [policy.minIntervalSeconds, policy.planName]);

  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [interval, setInterval] = useState(policy.defaultIntervalSeconds);
  const [timeout, setTimeout] = useState(2);
  const [failThreshold, setFailThreshold] = useState(2);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingTarget) {
      setName(editingTarget.name);
      setUrl(editingTarget.url);
      setInterval(editingTarget.interval_seconds);
      setTimeout(editingTarget.timeout_seconds ?? 2);
      setFailThreshold(editingTarget.fail_threshold ?? 2);
    } else {
      setName('');
      setUrl('');
      setInterval(policy.defaultIntervalSeconds);
      setTimeout(2);
      setFailThreshold(2);
    }
  }, [isOpen, editingTarget, policy.defaultIntervalSeconds]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/health/targets', {
        method: isEditMode ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...(isEditMode ? { id: editingTarget!.id } : {}),
          name,
          url,
          interval_seconds: interval,
          timeout_seconds: timeout,
          fail_threshold: failThreshold,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message || (isEditMode ? '헬스체크 대상 수정 실패' : '헬스체크 대상 등록 실패')
        );
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity">
      <div className="premium-glass-card w-full max-w-md p-6 relative border border-cyan-500/30 shadow-2xl bg-white dark:bg-slate-900/90 text-slate-900 dark:text-slate-100">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <span className="text-xl">{isEditMode ? '✏️' : '➕'}</span>
            <h3 className="font-heading text-lg font-semibold text-slate-900 dark:text-slate-100">
              {isEditMode ? 'API 헬스체크 수정' : '신규 API 헬스체크 등록'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-lg transition-colors p-1"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-pink-950/60 border border-red-200 dark:border-pink-500/30 text-xs text-red-600 dark:text-pink-300 space-y-1.5">
            <div>⚠️ {error}</div>
            {(error.includes('플랜') || error.includes('업그레이드')) && (
              <div>
                <Link
                  href="/pricing"
                  onClick={onClose}
                  className="inline-flex items-center font-semibold underline text-cyan-700 dark:text-cyan-300"
                >
                  요금제 비교 및 업그레이드 안내 보기 →
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              서비스 명칭 *
            </label>
            <input
              type="text"
              required
              placeholder="예: 메인 쇼핑몰 API"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              대상 URL (HTTP / HTTPS) *
            </label>
            <input
              type="url"
              required
              placeholder="https://example.com/api/health"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-sm font-mono focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                점검 주기 (초) *
              </label>
              <select
                value={interval}
                onChange={(e) => setInterval(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 transition-colors"
              >
                {intervalOptions.map((opt) => {
                  const isLegacyKept =
                    isEditMode && editingTarget?.interval_seconds === opt.value;
                  return (
                    <option
                      key={opt.value}
                      value={opt.value}
                      disabled={opt.value < policy.minIntervalSeconds && !isLegacyKept}
                    >
                      {isLegacyKept && opt.value < policy.minIntervalSeconds
                        ? `${opt.value}초 (기존 설정 유지)`
                        : opt.label}
                    </option>
                  );
                })}
              </select>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                현재 {policy.planName} 플랜 최소 주기: {policy.minIntervalSeconds}초 ·{' '}
                <Link
                  href="/pricing"
                  onClick={onClose}
                  className="underline text-cyan-600 dark:text-cyan-400 hover:opacity-80"
                >
                  요금제 안내
                </Link>
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                타임아웃 (초) *
              </label>
              <select
                value={timeout}
                onChange={(e) => setTimeout(Number(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 transition-colors"
              >
                <option value={2}>2초 (권장)</option>
                <option value={5}>5초</option>
                <option value={10}>10초</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              장애 알림 발송 임계치 (연속 실패 허용 횟수) *
            </label>
            <select
              value={failThreshold}
              onChange={(e) => setFailThreshold(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-white/10 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-cyan-500 transition-colors"
            >
              <option value={1}>1회 실패 시 즉시 알림</option>
              <option value={2}>2회 연속 실패 시 알림 (권장 · 오탐 방지)</option>
              <option value={3}>3회 연속 실패 시 알림</option>
              <option value={4}>4회 연속 실패 시 알림</option>
              <option value={5}>5회 연속 실패 시 알림</option>
            </select>
            <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
              일시적인 네트워크 지연을 걸러내고, 지정한 횟수만큼 연속 실패할 때만 알림을 발송합니다.
            </p>
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              취소
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-950 bg-gradient-to-r from-cyan-400 to-blue-400 hover:from-cyan-300 hover:to-blue-300 transition-all shadow-md shadow-cyan-500/20 disabled:opacity-50"
            >
              {isSubmitting
                ? isEditMode
                  ? '저장 중...'
                  : '등록 중...'
                : isEditMode
                  ? '수정 저장'
                  : '헬스체크 추가'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

'use client';

import React, { useState } from 'react';
import { Lock, ShieldCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

interface OpsPinGateProps {
  portalKey: string;
  adminEmail: string;
  onUnlocked: () => void;
}

export function OpsPinGate({ portalKey, adminEmail, onUnlocked }: OpsPinGateProps) {
  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch('/api/ops/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ portalKey, pin }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || '2차 인증에 실패했습니다.');
      }

      setPin('');
      onUnlocked();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="instrument-card w-full max-w-md p-8 space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo size="sm" />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
            <ShieldCheck size={12} />
            OPS 2FA GATE
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            운영자 2차 보안 인증
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            인증된 관리자 계정(<span className="font-mono font-semibold">{adminEmail}</span>)의 2차 패스프레이즈를 입력해 세션을 잠금 해제하세요.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 text-xs font-mono flex items-center gap-2">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="ops-pin-input"
              className="block text-xs font-semibold mb-1.5 text-zinc-700 dark:text-zinc-300"
            >
              관리자 패스프레이즈 (ADMIN_PIN)
            </label>
            <div className="relative">
              <Lock
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
              />
              <input
                id="ops-pin-input"
                type="password"
                required
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="패스프레이즈 입력"
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !pin}
            className="btn-primary w-full py-2.5 text-xs font-bold disabled:opacity-50"
          >
            <span>{isSubmitting ? '검증 중...' : '운영자 콘솔 잠금 해제'}</span>
            <ArrowRight size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}

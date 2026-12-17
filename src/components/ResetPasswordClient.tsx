'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

interface ResetPasswordClientProps {
  token: string;
}

export function ResetPasswordClient({ token }: ResetPasswordClientProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const hasValidShape = /^[a-f0-9]{64}$/i.test(token);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError('새 비밀번호는 최소 6자리 이상이어야 합니다.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('새 비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || '비밀번호 재설정에 실패했습니다.');
      }
      setDoneMsg(data.message || '비밀번호가 변경되었습니다. 새 비밀번호로 로그인해 주세요.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ backgroundColor: 'var(--bg-app)' }}>
      <div className="instrument-card w-full max-w-md p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <BrandLogo size="sm" />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ArrowLeft size={13} />
            로그인으로
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            새 비밀번호 설정
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5">
            사용하실 새 비밀번호(6자리 이상)를 입력해 주세요.
          </p>
        </div>

        {!hasValidShape ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 text-xs flex items-start gap-2">
              <AlertTriangle size={15} className="shrink-0 mt-0.5" />
              <span>유효하지 않거나 손상된 재설정 링크입니다. 비밀번호 찾기를 다시 진행해 주세요.</span>
            </div>
            <Link href="/forgot-password" className="btn-primary w-full py-2.5 text-xs justify-center">
              비밀번호 찾기 다시 요청하기
            </Link>
          </div>
        ) : doneMsg ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:text-emerald-300 text-xs flex items-start gap-2.5 leading-relaxed">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{doneMsg}</span>
            </div>
            <Link href="/login" className="btn-primary w-full py-2.5 text-xs justify-center">
              새 비밀번호로 로그인하기
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 text-xs font-mono flex items-start gap-2">
                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                새 비밀번호 (최소 6자리) *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg text-xs border focus:outline-none text-zinc-900 dark:text-zinc-100"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                새 비밀번호 확인 *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg text-xs border focus:outline-none text-zinc-900 dark:text-zinc-100"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary w-full py-2.5 text-xs justify-center disabled:opacity-50"
            >
              <Lock size={14} />
              <span>{isLoading ? '변경 중...' : '비밀번호 변경 완료'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

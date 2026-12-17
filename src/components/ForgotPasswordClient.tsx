'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Mail, CheckCircle2, AlertTriangle } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { SUPPORT_EMAIL } from '@/lib/site-config';

interface ForgotPasswordClientProps {
  emailConfigured: boolean;
}

export function ForgotPasswordClient({ emailConfigured }: ForgotPasswordClientProps) {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || '요청 처리 중 오류가 발생했습니다.');
      }
      setSuccessMsg(
        data.message ||
          '입력하신 이메일이 등록된 계정이라면 비밀번호 재설정 안내 메일을 발송했습니다.'
      );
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
            비밀번호 재설정
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
            가입하신 이메일 주소를 입력하시면 30분 동안 유효한 비밀번호 재설정 링크를 보내드립니다.
          </p>
        </div>

        {!emailConfigured && (
          <div className="p-3.5 rounded-lg border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200 space-y-1.5">
            <p className="font-semibold">현재 이메일 자동 발송(Resend / SMTP) 설정이 대기 중입니다.</p>
            <p className="text-[11px] opacity-90">
              운영 환경에서 메일이 발송되지 않을 경우{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-mono font-bold">
                {SUPPORT_EMAIL}
              </a>
              으로 계정 초기화를 요청해 주세요.
            </p>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 text-xs font-mono flex items-start gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:text-emerald-300 text-xs flex items-start gap-2.5 leading-relaxed">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
            <Link href="/login" className="btn-primary w-full py-2.5 text-xs justify-center">
              로그인 화면으로 돌아가기
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                가입된 이메일 주소 *
              </label>
              <input
                type="email"
                required
                placeholder="developer@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
              <Mail size={14} />
              <span>{isLoading ? '발송 요청 중...' : '재설정 링크 메일 받기'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

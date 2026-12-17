'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

interface LoginFormClientProps {
  hasGoogle: boolean;
  hasGithub: boolean;
  initialError?: string | null;
}

export function LoginFormClient({
  hasGoogle,
  hasGithub,
  initialError = null,
}: LoginFormClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const hasAnySocial = hasGoogle || hasGithub;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError(res.error);
      } else {
        router.push('/');
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'github') => {
    signIn(provider, { callbackUrl: '/' });
  };

  return (
    <div className="min-h-screen flex items-stretch" style={{ backgroundColor: 'var(--bg-app)' }}>
      {/* ======================================================
          LEFT: Technical Blueprint Panel (Desktop Only)
      ====================================================== */}
      <div
        className="hidden lg:flex lg:w-[460px] xl:w-[500px] flex-col justify-between p-12 relative border-r"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Top: Brand Identity */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 mb-12 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors text-xs font-mono font-semibold"
          >
            <ArrowLeft size={13} />
            <span>메인으로 돌아가기</span>
          </Link>

          <div className="space-y-4">
            <div
              className="inline-flex items-center gap-2 px-2.5 py-1 rounded text-xs font-mono border"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">CONTROL CONSOLE</span>
            </div>

            <h2
              className="text-3xl font-bold tracking-tight leading-snug"
              style={{ color: 'var(--text-primary)' }}
            >
              인프라의 침묵을
              <br />
              가장 먼저 깨웁니다.
            </h2>

            <p className="text-xs sm:text-sm font-normal leading-relaxed text-zinc-600 dark:text-zinc-400">
              분산 Go 노드의 실시간 메트릭스를 한곳에서 통제하고, 카카오 알림톡 정책을 즉시 배포하세요.
            </p>
          </div>
        </div>

        {/* Bottom Specs */}
        <div
          className="space-y-3 border-t pt-8 font-mono text-xs font-semibold"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span>Probe Latency</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">sub-millisecond</span>
          </div>
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span>Alert Propagation</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-200">&lt; 3.0 sec</span>
          </div>
          <div className="flex items-center justify-between text-zinc-600 dark:text-zinc-400">
            <span>Security Layer</span>
            <span className="font-bold text-zinc-900 dark:text-zinc-200">HMAC-SHA256</span>
          </div>
        </div>
      </div>

      {/* ======================================================
          RIGHT: Clean Login Form
      ====================================================== */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-6">
          {/* Header */}
          <div>
            <div className="mb-2 lg:hidden">
              <BrandLogo size="sm" wordmarkClassName="font-heading font-bold text-sm" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              콘솔 로그인
            </h1>
            <p className="text-xs mt-1 text-zinc-600 dark:text-zinc-400 font-medium">
              가용성 관제 센터 계정으로 접속하세요.
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 text-xs font-mono flex items-center gap-2">
              <AlertTriangle size={14} className="text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Social Logins (Only shown when configured) */}
          {hasAnySocial && (
            <>
              <div className="space-y-2.5">
                {hasGoogle && (
                  <button
                    onClick={() => handleSocialLogin('google')}
                    type="button"
                    className="btn-secondary w-full py-2.5 text-xs justify-center font-semibold"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#EA4335"
                        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9c-.2-.7-.4-1.5-.4-2.3z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 22.3 12 23z"
                      />
                    </svg>
                    Google 계정으로 계속하기
                  </button>
                )}

                {hasGithub && (
                  <button
                    onClick={() => handleSocialLogin('github')}
                    type="button"
                    className="btn-secondary w-full py-2.5 text-xs justify-center font-semibold"
                  >
                    <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                    </svg>
                    GitHub 계정으로 계속하기
                  </button>
                )}
              </div>

              {/* Divider */}
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t" style={{ borderColor: 'var(--border-subtle)' }} />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase font-mono">
                  <span
                    className="px-2 font-bold"
                    style={{ backgroundColor: 'var(--bg-app)', color: 'var(--text-tertiary)' }}
                  >
                    OR EMAIL
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleSubmit} className="space-y-4 font-mono">
            <div>
              <label className="block text-xs font-semibold mb-1 text-zinc-700 dark:text-zinc-300">
                Email
              </label>
              <input
                type="email"
                required
                placeholder="developer@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs border focus:outline-none transition-all font-sans text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-[11px] font-sans text-zinc-500 hover:text-emerald-600 dark:hover:text-emerald-400 underline underline-offset-2"
                >
                  비밀번호를 잊으셨나요?
                </Link>
              </div>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-xs border focus:outline-none transition-all font-sans text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                }}
              />
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full py-2.5 text-xs mt-2">
              {isLoading ? '접속 중...' : '콘솔에 접속하기'}
            </button>
          </form>

          {/* Footer */}
          <div className="text-center text-xs text-zinc-600 dark:text-zinc-400">
            계정이 아직 없으신가요?{' '}
            <Link
              href="/register"
              className="font-bold underline underline-offset-4 text-zinc-900 dark:text-zinc-200 hover:text-emerald-600 transition-colors"
            >
              새 계정 만들기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';

interface RegisterFormClientProps {
  hasGoogle: boolean;
  hasGithub: boolean;
}

export function RegisterFormClient({ hasGoogle, hasGithub }: RegisterFormClientProps) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [website, setWebsite] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hasAnySocial = hasGoogle || hasGithub;

  const handleSocialRegister = (provider: 'google' | 'github') => {
    signIn(provider, { callbackUrl: '/' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!agreedToTerms) {
      setError('이용약관 및 개인정보처리방침에 동의해 주세요.');
      return;
    }

    if (password !== confirmPassword) {
      setError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    if (password.length < 6) {
      setError('비밀번호는 최소 6자리 이상이어야 합니다.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, agreedToTerms, website }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '회원가입에 실패했습니다.');
      }

      alert('회원가입이 완료되었습니다! 로그인해 주세요.');
      router.push('/login');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="theme-card w-full max-w-md p-8 relative shadow-2xl">
        {/* Header Logo */}
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center mb-2">
            <BrandLogo size="lg" wordmarkClassName="font-heading text-2xl font-black tracking-tight" />
          </Link>
          <p className="text-xs font-semibold theme-text-sub">
            무료(Free) 플랜으로 실시간 가용성 관제를 시작하세요
          </p>
        </div>

        {/* Social Sign-Up Options */}
        {hasAnySocial && (
          <div className="mb-5">
            <div className="space-y-2.5">
              {hasGoogle && (
                <button
                  onClick={() => handleSocialRegister('google')}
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
                  Google 계정으로 간편 가입
                </button>
              )}

              {hasGithub && (
                <button
                  onClick={() => handleSocialRegister('github')}
                  type="button"
                  className="btn-secondary w-full py-2.5 text-xs justify-center font-semibold"
                >
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  GitHub 계정으로 간편 가입
                </button>
              )}
            </div>

            <p className="mt-2 text-[11px] text-center theme-text-muted">
              소셜 가입 시{' '}
              <Link href="/terms" target="_blank" className="underline hover:text-cyan-600">
                이용약관
              </Link>{' '}
              및{' '}
              <Link href="/privacy" target="_blank" className="underline hover:text-cyan-600">
                개인정보처리방침
              </Link>
              에 동의하게 됩니다.
            </p>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
              <span
                className="text-[10px] uppercase font-mono font-bold shrink-0"
                style={{ color: 'var(--text-tertiary)' }}
              >
                또는 이메일로 가입
              </span>
              <div className="flex-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-100 border border-red-300 text-xs font-bold text-red-900 flex items-center gap-2">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Honeypot field for bot defense */}
          <div className="absolute -left-[9999px] opacity-0 pointer-events-none" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input
              id="website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-bold theme-text-sub mb-1">
              이름 / 닉네임 *
            </label>
            <input
              type="text"
              required
              placeholder="홍길동"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 theme-text-main text-sm font-semibold focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold theme-text-sub mb-1">
              이메일 주소 *
            </label>
            <input
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 theme-text-main text-sm font-semibold focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold theme-text-sub mb-1">
              비밀번호 (최소 6자리) *
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 theme-text-main text-sm font-semibold focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold theme-text-sub mb-1">
              비밀번호 확인 *
            </label>
            <input
              type="password"
              required
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-300 theme-text-main text-sm font-semibold focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
            />
          </div>

          <div className="pt-1">
            <label className="flex items-start gap-2 text-xs theme-text-sub cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 rounded border-slate-300"
              />
              <span>
                <span className="font-bold text-cyan-700 dark:text-cyan-400">[필수]</span>{' '}
                <Link
                  href="/terms"
                  target="_blank"
                  className="underline font-semibold hover:text-cyan-600"
                >
                  이용약관
                </Link>{' '}
                및{' '}
                <Link
                  href="/privacy"
                  target="_blank"
                  className="underline font-semibold hover:text-cyan-600"
                >
                  개인정보처리방침
                </Link>
                에 동의합니다.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-xl text-xs font-black text-white bg-cyan-600 hover:bg-cyan-700 transition-all shadow-md disabled:opacity-50 mt-2"
          >
            {isLoading ? '가입 회원 정보 생성 중...' : '무료 회원가입 계정 생성'}
          </button>
        </form>

        {/* Footer Link */}
        <div className="mt-6 pt-4 border-t border-slate-200 text-center text-xs font-semibold theme-text-muted">
          이미 계정이 있으신가요?{' '}
          <Link href="/login" className="text-cyan-600 font-bold hover:underline">
            로그인하기
          </Link>
        </div>
      </div>
    </div>
  );
}

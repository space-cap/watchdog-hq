'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Activity, Radio, ShieldCheck, AlertTriangle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <div className="min-h-screen flex items-stretch">
      {/* ======================================================
          LEFT: Branding Panel (desktop only)
      ====================================================== */}
      <div className="hidden lg:flex lg:w-[420px] xl:w-[480px] flex-col justify-between p-10 relative overflow-hidden shrink-0"
        style={{ background: 'linear-gradient(160deg, #0891b2 0%, #1e40af 60%, #1e1b4b 100%)' }}>
        {/* Mesh overlay */}
        <div className="absolute inset-0 opacity-15 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 15% 85%, #fff 0%, transparent 45%), radial-gradient(circle at 85% 15%, #fff 0%, transparent 45%)' }}
        />

        {/* Brand top */}
        <div className="relative">
          <Link href="/" className="flex items-center gap-2.5 mb-12">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white font-black text-lg">
              W
            </div>
            <span className="font-heading text-xl font-black text-white">watchdog-hq</span>
          </Link>

          <h2 className="font-heading text-3xl xl:text-4xl font-black text-white leading-tight mb-4">
            장애를 먼저<br />알아차리는<br />서비스
          </h2>
          <p className="text-sm text-white/75 font-semibold leading-relaxed">
            전 세계 분산 Go 수집 노드로 API와<br />
            웹사이트를 실시간으로 감시합니다.
          </p>
        </div>

        {/* Feature list */}
        <div className="relative space-y-4">
          {[
            { icon: <Activity size={16} />, text: '5초 주기 실시간 폴링' },
            { icon: <Radio size={16} />, text: '분산 노드 헬스체크 엔진' },
            { icon: <ShieldCheck size={16} />, text: 'Zero Trust 보안 아키텍처' },
          ].map((item) => (
            <div key={item.text} className="flex items-center gap-3 text-white/80 text-sm font-semibold">
              <span className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                {item.icon}
              </span>
              {item.text}
            </div>
          ))}

          <p className="text-[11px] text-white/40 font-semibold pt-2">
            © 2026 watchdog-hq. All rights reserved.
          </p>
        </div>
      </div>

      {/* ======================================================
          RIGHT: Login Form
      ====================================================== */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10" style={{ background: 'var(--bg-primary)' }}>
        <div className="w-full max-w-sm">
          {/* Mobile-only logo */}
          <div className="lg:hidden text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 mb-1">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-black text-lg shadow-md">
                W
              </div>
              <span className="font-heading text-xl font-black" style={{ color: 'var(--text-main)' }}>watchdog-hq</span>
            </Link>
          </div>

          <div className="mb-7">
            <h1 className="font-heading text-2xl font-black mb-1" style={{ color: 'var(--text-main)' }}>
              로그인
            </h1>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
              가용성 관제 포털 계정으로 시작하세요
            </p>
          </div>

          {/* Error Alert */}
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 text-xs font-semibold text-red-800 dark:text-red-300 flex items-center gap-2">
              <AlertTriangle size={13} className="shrink-0" />
              {error}
            </div>
          )}

          {/* Social Login */}
          <div className="space-y-2.5 mb-6">
            <button
              onClick={() => handleSocialLogin('google')}
              type="button"
              className="w-full py-2.5 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-3 transition-all hover:bg-slate-100 dark:hover:bg-white/5"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)', color: 'var(--text-main)' }}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z" />
                <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15s.7 5.3 1.9 7.7l3.7-2.9c-.2-.7-.4-1.5-.4-2.3z" />
                <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 22.3 12 23z" />
              </svg>
              Google 계정으로 계속하기
            </button>

            <button
              onClick={() => handleSocialLogin('github')}
              type="button"
              className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-3 transition-all bg-slate-900 hover:bg-slate-800 text-white border border-slate-700"
            >
              <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              GitHub 계정으로 계속하기
            </button>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t" style={{ borderColor: 'var(--card-border)' }} />
            </div>
            <div className="relative flex justify-center">
              <span className="px-3 text-[11px] font-bold uppercase tracking-wider" style={{ background: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
                또는 이메일 로그인
              </span>
            </div>
          </div>

          {/* Credentials Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-sub)' }}>
                이메일 주소
              </label>
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                style={{
                  background: 'var(--card-bg)',
                  borderColor: 'var(--card-border)',
                  color: 'var(--text-main)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" style={{ color: 'var(--text-sub)' }}>
                비밀번호
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                style={{
                  background: 'var(--card-bg)',
                  borderColor: 'var(--card-border)',
                  color: 'var(--text-main)',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-sm font-black text-white bg-cyan-600 hover:bg-cyan-700 transition-all shadow-md disabled:opacity-50 mt-1"
            >
              {isLoading ? '로그인 처리 중...' : '이메일로 로그인'}
            </button>
          </form>

          {/* Footer Link */}
          <div className="mt-6 text-center text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            아직 계정이 없으신가요?{' '}
            <Link href="/register" className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline">
              무료 회원가입
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

interface PublicPageShellProps {
  children: React.ReactNode;
}

/**
 * Shared SSR navigation and footer shell for public SEO documentation & comparison pages.
 */
export function PublicPageShell({ children }: PublicPageShellProps) {
  return (
    <div className="flex-1 flex flex-col">
      <header className="precision-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-6">
              <Link href="/" className="flex items-center">
                <BrandLogo size="sm" />
              </Link>

              <nav aria-label="문서 및 비교 메뉴" className="hidden md:flex items-center gap-5 text-xs font-semibold">
                <Link
                  href="/pricing"
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  요금제
                </Link>
                <Link
                  href="/docs/agent-install"
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  에이전트 설치
                </Link>
                <Link
                  href="/docs/kakao-alert-setup"
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  카카오 알림톡 연동
                </Link>
                <Link
                  href="/alternatives/uptimerobot"
                  className="text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  UptimeRobot 비교
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/login" className="btn-secondary py-1.5 px-3 text-xs">
                  로그인
                </Link>
                <Link href="/register" className="btn-primary py-1.5 px-3 text-xs">
                  무료 회원가입
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex-1">
        {children}
      </main>

      <footer
        className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 mt-16 border-t flex flex-col sm:flex-row items-center justify-between text-xs font-mono gap-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-400">
          <Link href="/" className="font-bold text-zinc-900 dark:text-zinc-200 hover:underline">
            watchdog
          </Link>
          <span>•</span>
          <span>Zero-Downtime Reliability Engine</span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-zinc-600 dark:text-zinc-400">
          <Link href="/pricing" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            요금제 안내
          </Link>
          <Link href="/docs/agent-install" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            에이전트 설치 가이드
          </Link>
          <Link href="/docs/kakao-alert-setup" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            알림톡 · 웹훅 가이드
          </Link>
          <Link href="/alternatives/uptimerobot" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            UptimeRobot 대안 비교
          </Link>
          <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            이용약관
          </Link>
          <Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            개인정보처리방침
          </Link>
        </div>
      </footer>
    </div>
  );
}

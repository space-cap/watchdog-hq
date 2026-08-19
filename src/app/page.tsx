'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import { Radio, Monitor, Bell, Plus, Activity, ChevronDown } from 'lucide-react';
import { APICard, HealthStatusTarget } from '@/components/APICard';
import { RegisterModal } from '@/components/RegisterModal';
import { AlertSettingsModal } from '@/components/AlertSettingsModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LandingHero } from '@/components/LandingHero';
import { AgentMonitorTab } from '@/components/AgentMonitorTab';
import { MobileMenu } from '@/components/MobileMenu';

export default function DashboardPage() {
  const { data: session, status: authStatus } = useSession();
  const [activeTab, setActiveTab] = useState<'server-tab' | 'health-tab'>('health-tab');
  const [targets, setTargets] = useState<HealthStatusTarget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Fetch status list
  const fetchStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/health/status');
      if (!response.ok) return;

      const data: HealthStatusTarget[] = await response.json();
      setTargets(data);

      const hasUnmaskedURL = data.some(
        (item) => item.url && item.url !== 'Hidden (Admin Only)'
      );
      if (hasUnmaskedURL || session?.user) {
        setIsAdmin(true);
      }
    } catch (error) {
      console.error('Failed to fetch status:', error);
    } finally {
      setIsLoading(false);
    }
  }, [session]);

  // Poll every 5 seconds
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isMobileMenuOpen]);

  // Handle Target Delete
  const handleDeleteTarget = async (id: number, name: string) => {
    if (!confirm(`'${name}' 헬스체크 대상을 삭제하시겠습니까?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/health/targets?id=${id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('삭제 처리 중 오류가 발생했습니다.');
      }

      fetchStatus();
    } catch (error) {
      alert((error as Error).message);
    }
  };

  const planTier = (session?.user as any)?.planTier || 'Free';
  const isLoggedIn = !!session?.user || isAdmin;

  return (
    <div className="flex-1 flex flex-col">
      {/* ============================================================
          STICKY HEADER
      ============================================================ */}
      <header className="site-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Row 1: Brand + Session */}
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Brand */}
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/"
                className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-black text-sm shadow-md hover:scale-105 transition-transform"
                aria-label="홈으로"
              >
                W
              </Link>
              <div className="hidden sm:block">
                <div className="flex items-center gap-2">
                  <h1 className="font-heading text-lg font-black tracking-tight" style={{ color: 'var(--text-main)' }}>
                    watchdog-hq
                  </h1>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900 border border-cyan-300 dark:bg-cyan-500/10 dark:text-cyan-300 dark:border-cyan-500/20 font-mono font-bold">
                    v1.0
                  </span>
                </div>
                <p className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  분산 모니터링 &amp; 카카오톡 실시간 관제
                </p>
              </div>
            </div>

            {/* Desktop: Session Area */}
            <div className="hidden md:flex items-center gap-2">
              <ThemeToggle />

              {session?.user ? (
                /* Logged in: compact profile pill */
                <div className="flex items-center gap-2 pl-3 pr-1 py-1 rounded-lg border"
                  style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}>
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-black text-xs shrink-0">
                    {(session.user.name || session.user.email || '?')[0].toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-black leading-tight" style={{ color: 'var(--text-main)' }}>
                      {session.user.name || session.user.email}
                    </span>
                    <span className="text-[10px] font-mono font-bold text-cyan-700 dark:text-cyan-400">
                      {planTier}
                    </span>
                  </div>
                  <button
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="ml-1 px-2.5 py-1 rounded-md text-[11px] font-bold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  >
                    로그아웃
                  </button>
                </div>
              ) : (
                /* Guest: login / register buttons */
                <div className="flex items-center gap-2">
                  <Link
                    href="/login"
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors border hover:bg-slate-100 dark:hover:bg-white/5"
                    style={{ color: 'var(--text-main)', borderColor: 'var(--card-border)' }}
                  >
                    로그인
                  </Link>
                  <Link
                    href="/register"
                    className="px-3.5 py-1.5 rounded-lg text-xs font-black text-white bg-cyan-600 hover:bg-cyan-700 transition-colors shadow-sm"
                  >
                    무료 회원가입
                  </Link>
                </div>
              )}

              {/* Active Polling indicator */}
              {session?.user && (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  LIVE
                </div>
              )}
            </div>

            {/* Mobile: Theme + Hamburger */}
            <div className="flex md:hidden items-center gap-2">
              <ThemeToggle />
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-2 rounded-lg border transition-colors hover:bg-slate-100 dark:hover:bg-white/10"
                style={{ borderColor: 'var(--card-border)', color: 'var(--text-main)' }}
                aria-label="메뉴 열기"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="2" y1="5" x2="16" y2="5" />
                  <line x1="2" y1="9" x2="16" y2="9" />
                  <line x1="2" y1="13" x2="16" y2="13" />
                </svg>
              </button>
            </div>
          </div>

          {/* Row 2: Tab Nav (authenticated only) + Action Buttons */}
          {isLoggedIn && (
            <div className="flex items-center justify-between border-t" style={{ borderColor: 'var(--header-border)' }}>
              {/* Underline Tabs */}
              <nav className="flex items-center -mb-px" aria-label="메인 탭 네비게이션">
                <button
                  onClick={() => setActiveTab('health-tab')}
                  className={`tab-nav-item flex items-center gap-2 ${activeTab === 'health-tab' ? 'active' : ''}`}
                >
                  <Radio size={14} />
                  <span className="hidden sm:inline">서비스 API 헬스체크</span>
                  <span className="sm:hidden">헬스체크</span>
                </button>
                <button
                  onClick={() => setActiveTab('server-tab')}
                  className={`tab-nav-item flex items-center gap-2 ${activeTab === 'server-tab' ? 'active' : ''}`}
                >
                  <Monitor size={14} />
                  <span className="hidden sm:inline">서버 자원 모니터링</span>
                  <span className="sm:hidden">서버</span>
                </button>
              </nav>

              {/* Desktop Action Buttons (health tab only) */}
              {activeTab === 'health-tab' && (
                <div className="hidden md:flex items-center gap-2 py-2">
                  <button
                    onClick={() => setIsAlertModalOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
                    style={{ color: 'var(--text-sub)', borderColor: 'var(--card-border)' }}
                  >
                    <Bell size={13} />
                    알림 설정
                  </button>
                  <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black text-white bg-cyan-600 hover:bg-cyan-700 transition-colors shadow-sm"
                  >
                    <Plus size={13} />
                    등록
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ============================================================
          MAIN CONTENT
      ============================================================ */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 flex-1 flex flex-col">
        {isLoggedIn ? (
          /* ====== AUTHENTICATED CONSOLE ====== */
          <main className="flex-1">
            {activeTab === 'health-tab' ? (
              <div>
                {isLoading ? (
                  <div className="py-20 text-center text-sm font-bold animate-pulse" style={{ color: 'var(--text-muted)' }}>
                    실시간 가용성 데이터를 동기화하는 중...
                  </div>
                ) : targets.length === 0 ? (
                  <div className="theme-card p-12 text-center my-8 max-w-lg mx-auto">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center mx-auto mb-4">
                      <Radio size={24} style={{ color: 'var(--text-muted)' }} />
                    </div>
                    <h3 className="font-heading font-black text-base mb-1" style={{ color: 'var(--text-main)' }}>
                      등록된 헬스체크 대상이 없습니다.
                    </h3>
                    <p className="text-xs mb-5 font-semibold" style={{ color: 'var(--text-sub)' }}>
                      새로운 API 또는 웹사이트 URL을 추가하여 실시간 감시를 시작하세요.
                    </p>
                    <button
                      onClick={() => setIsModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 transition-colors"
                    >
                      <Plus size={13} />
                      첫 헬스체크 등록하기
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {targets.map((target) => (
                      <APICard
                        key={target.id}
                        target={target}
                        isAdmin={isAdmin || !!session?.user}
                        onDelete={handleDeleteTarget}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <AgentMonitorTab />
            )}
          </main>
        ) : (
          /* ====== UNAUTHENTICATED LANDING ====== */
          <main className="flex-1">
            <LandingHero />
          </main>
        )}

        {/* Page Footer */}
        <footer className="mt-16 pt-6 border-t flex flex-col sm:flex-row items-center justify-between text-xs font-semibold gap-2"
          style={{ borderColor: 'var(--card-border)', color: 'var(--text-muted)' }}>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-gradient-to-br from-cyan-500 to-blue-600 inline-flex items-center justify-center text-white font-black text-[10px]">W</span>
            <span>© 2026 watchdog-hq. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-3">
            <span>한국형 SaaS 관제</span>
            <span className="w-1 h-1 rounded-full bg-current opacity-40" />
            <span>카카오 알림톡 연동</span>
            <span className="w-1 h-1 rounded-full bg-current opacity-40" />
            <Activity size={12} className="opacity-60" />
            <span>5초 실시간 폴링</span>
          </div>
        </footer>
      </div>

      {/* Mobile Menu Drawer */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        session={session}
        isAdmin={isAdmin}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenRegister={() => setIsModalOpen(true)}
        onOpenAlert={() => setIsAlertModalOpen(true)}
      />

      {/* Modals */}
      <RegisterModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={fetchStatus}
      />
      <AlertSettingsModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
      />
    </div>
  );
}

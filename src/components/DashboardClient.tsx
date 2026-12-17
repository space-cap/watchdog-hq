'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link';
import {
  Radio,
  Monitor,
  Bell,
  Plus,
  LogOut,
  Settings,
  History,
  Sparkles,
  ShieldAlert,
} from 'lucide-react';
import { APICard, HealthStatusTarget } from '@/components/APICard';
import { RegisterModal } from '@/components/RegisterModal';
import { AlertSettingsModal } from '@/components/AlertSettingsModal';
import { TargetStatsModal } from '@/components/TargetStatsModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AgentMonitorTab } from '@/components/AgentMonitorTab';
import { MobileMenu } from '@/components/MobileMenu';
import { BrandLogo } from '@/components/BrandLogo';
import { PlanPolicyMap } from '@/lib/plan-policy';
import { SUPPORT_EMAIL } from '@/lib/site-config';

interface DashboardClientProps {
  initialHasSession: boolean;
  initialIsAdmin: boolean;
  initialPlanTier: string;
  initialSuspended?: boolean;
  initialPlanPolicies?: PlanPolicyMap;
  initialUserName?: string | null;
  landingSlot: React.ReactNode;
}

export function DashboardClient({
  initialHasSession,
  initialIsAdmin,
  initialPlanTier,
  initialSuspended = false,
  initialPlanPolicies,
  initialUserName,
  landingSlot,
}: DashboardClientProps) {
  const { data: session, status: authStatus } = useSession();
  const [activeTab, setActiveTab] = useState<'server-tab' | 'health-tab'>('health-tab');
  const [targets, setTargets] = useState<HealthStatusTarget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<HealthStatusTarget | null>(null);
  const [statsTarget, setStatsTarget] = useState<HealthStatusTarget | null>(null);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertModalTab, setAlertModalTab] = useState<'channels' | 'logs'>('channels');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const hasSessionUser = authStatus === 'loading' ? initialHasSession : !!session?.user;
  const isLoggedIn = hasSessionUser || isAdmin;
  const showServerTab = initialIsAdmin && !hasSessionUser;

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

  // Poll every 5 seconds when logged in / authorized
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, [fetchStatus]);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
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

  const planTier = initialPlanTier || (session?.user as any)?.planTier || 'Free';
  const displayName =
    session?.user?.name ||
    session?.user?.email?.split('@')[0] ||
    initialUserName ||
    'User';

  const onlineCount = targets.filter((t) => t.status === 'ONLINE').length;
  const offlineCount = targets.filter((t) => t.status === 'OFFLINE').length;

  return (
    <div className="flex-1 flex flex-col">
      {/* ============================================================
          TOP PRECISION NAVIGATION
      ============================================================ */}
      <header className="precision-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            {/* Left: Brand Identity */}
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center">
                <BrandLogo size="sm" />
              </Link>

              {/* Minimal System Badge */}
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-mono border bg-zinc-100 border-zinc-300 text-zinc-800 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-200 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
                <span className="font-semibold tracking-tight">v1.0 • PRODUCTION</span>
              </div>
            </div>

            {/* Right: Actions / Auth Session */}
            <div className="flex items-center gap-2">
              <ThemeToggle />

              {hasSessionUser ? (
                /* Authenticated User Status */
                <div className="hidden md:flex items-center gap-2 pl-2">
                  <Link
                    href="/pricing"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors"
                    title="요금제 비교 및 업그레이드"
                  >
                    <Sparkles size={12} />
                    <span>{planTier.toLowerCase() === 'free' ? '업그레이드' : '요금제'}</span>
                  </Link>
                  <Link
                    href="/settings"
                    title="마이페이지 · 설정"
                    className="flex items-center gap-2 px-2.5 py-1 rounded-md border text-xs font-mono hover:border-zinc-400 dark:hover:border-zinc-500 transition-colors"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {displayName}
                    </span>
                    <span className="text-[10px] px-1 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold">
                      {planTier}
                    </span>
                    <Settings size={12} className="text-zinc-500" />
                  </Link>
                  <button
                    onClick={() => signOut({ callbackUrl: '/' })}
                    className="p-1.5 rounded text-zinc-500 hover:text-rose-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    title="로그아웃"
                    aria-label="로그아웃"
                  >
                    <LogOut size={14} />
                  </button>
                </div>
              ) : (
                /* Guest Nav */
                <div className="hidden sm:flex items-center gap-2">
                  <Link href="/login" className="btn-secondary py-1.5 px-3 text-xs">
                    로그인
                  </Link>
                  <Link href="/register" className="btn-primary py-1.5 px-3 text-xs">
                    무료 회원가입
                  </Link>
                </div>
              )}

              {/* Mobile Hamburger Button */}
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="p-1.5 rounded border sm:hidden transition-colors"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                aria-label="메뉴 열기"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <line x1="2" y1="4" x2="14" y2="4" />
                  <line x1="2" y1="8" x2="14" y2="8" />
                  <line x1="2" y1="12" x2="14" y2="12" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================
          MAIN BODY VIEWPORT
      ============================================================ */}
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1 flex flex-col">
        {initialSuspended && hasSessionUser ? (
          <main className="flex-1 flex items-center justify-center py-12">
            <div className="instrument-card p-8 max-w-md w-full text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center">
                <ShieldAlert size={22} />
              </div>
              <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                계정 이용이 일시 정지되었습니다
              </h1>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                관리자에 의해 현재 계정의 모니터링 및 콘솔 접근이 중지되었습니다. 해제가 필요한 경우 운영팀(
                <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-mono">
                  {SUPPORT_EMAIL}
                </a>
                )으로 문의해 주세요.
              </p>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: '/' })}
                className="btn-secondary py-2 px-4 text-xs"
              >
                <LogOut size={13} />
                <span>로그아웃</span>
              </button>
            </div>
          </main>
        ) : isLoggedIn ? (
          /* ============================================================
              AUTHENTICATED INSTRUMENT CONSOLE
          ============================================================ */
          <main className="flex-1 space-y-6">
            {/* Control Bar: Tabs + Stat Counters + Actions */}
            <div
              className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {/* Tab Selector */}
              <div
                className="flex items-center gap-1 p-1 rounded-lg border font-mono text-xs"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
              >
                <button
                  onClick={() => setActiveTab('health-tab')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-colors ${
                    activeTab === 'health-tab'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <Radio size={13} />
                  <span>API 헬스체크</span>
                  <span className="ml-1 text-[10px] opacity-75">({targets.length})</span>
                </button>

                {showServerTab && (
                  <button
                    onClick={() => setActiveTab('server-tab')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-colors ${
                      activeTab === 'server-tab'
                        ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Monitor size={13} />
                    <span>서버 리소스</span>
                  </button>
                )}
              </div>

              {/* Status Counters & Primary Action */}
              {activeTab === 'health-tab' && (
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  {/* Status Indicator Badges */}
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold">
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {onlineCount} Online
                    </span>
                    {offlineCount > 0 && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                        {offlineCount} Down
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setAlertModalTab('logs');
                        setIsAlertModalOpen(true);
                      }}
                      className="btn-secondary py-1.5 px-2.5 text-xs"
                      title="알림 발송 이력"
                    >
                      <History size={13} />
                      <span className="hidden md:inline">알림 이력</span>
                    </button>
                    <button
                      onClick={() => {
                        setAlertModalTab('channels');
                        setIsAlertModalOpen(true);
                      }}
                      className="btn-secondary py-1.5 px-3 text-xs"
                    >
                      <Bell size={13} />
                      <span className="hidden sm:inline">알림 설정</span>
                    </button>
                    <button
                      onClick={() => {
                        setEditingTarget(null);
                        setIsModalOpen(true);
                      }}
                      className="btn-primary py-1.5 px-3 text-xs"
                    >
                      <Plus size={13} />
                      <span>대상 등록</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Tab Views */}
            {activeTab === 'health-tab' ? (
              <div>
                {isLoading ? (
                  <div className="py-24 text-center font-mono text-xs text-zinc-500 dark:text-zinc-400 animate-pulse font-semibold">
                    [PROBING] 동기화된 가용성 메트릭스를 불러오는 중...
                  </div>
                ) : targets.length === 0 ? (
                  <div className="instrument-card p-12 text-center max-w-md mx-auto my-12">
                    <div
                      className="w-10 h-10 rounded-lg border mx-auto mb-3 flex items-center justify-center text-zinc-600 dark:text-zinc-400"
                      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface-elevated)' }}
                    >
                      <Radio size={18} />
                    </div>
                    <h3 className="text-sm font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                      감시 중인 대상이 없습니다
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mb-5 font-normal">
                      서비스 URL을 등록하고 5초 단위 실시간 관제를 시작하세요.
                    </p>
                    <button
                      onClick={() => {
                        setEditingTarget(null);
                        setIsModalOpen(true);
                      }}
                      className="btn-primary text-xs py-2 px-4"
                    >
                      <Plus size={13} />
                      <span>첫 헬스체크 등록</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {targets.map((target) => (
                      <APICard
                        key={target.id}
                        target={target}
                        isAdmin={isAdmin || !!session?.user}
                        onViewStats={(t) => setStatsTarget(t)}
                        onEdit={(t) => {
                          setEditingTarget(t);
                          setIsModalOpen(true);
                        }}
                        onDelete={handleDeleteTarget}
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : showServerTab ? (
              <AgentMonitorTab />
            ) : null}
          </main>
        ) : (
          /* ============================================================
              UNAUTHENTICATED PUBLIC LANDING (SSR SLOT)
          ============================================================ */
          <main className="flex-1">{landingSlot}</main>
        )}

        {/* ============================================================
            PRECISION FOOTER
        ============================================================ */}
        <footer
          className="mt-24 pt-6 border-t flex flex-col sm:flex-row items-center justify-between text-xs font-mono gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-400">
            <span className="font-bold text-zinc-900 dark:text-zinc-200">watchdog</span>
            <span>•</span>
            <span>Zero-Downtime Reliability Engine</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 text-zinc-600 dark:text-zinc-400">
            <Link href="/pricing" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              요금제 안내
            </Link>
            <Link href="/docs/agent-install" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              에이전트 설치
            </Link>
            <Link href="/docs/kakao-alert-setup" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              알림톡 연동
            </Link>
            <Link href="/alternatives/uptimerobot" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              UptimeRobot 비교
            </Link>
            <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              이용약관
            </Link>
            <Link href="/privacy" className="hover:text-zinc-900 dark:hover:text-zinc-200">
              개인정보처리방침
            </Link>
            <span className="hidden sm:inline text-zinc-400 dark:text-zinc-600">|</span>
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
              <span className="beacon-dot beacon-online" />
              All Systems Operational
            </span>
            <span className="text-zinc-400 dark:text-zinc-600">|</span>
            <span>© 2026</span>
          </div>
        </footer>
      </div>

      {/* Mobile Menu Drawer */}
      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        session={session}
        isAdmin={isAdmin}
        showServerTab={showServerTab}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenRegister={() => {
          setEditingTarget(null);
          setIsModalOpen(true);
        }}
        onOpenAlert={() => {
          setAlertModalTab('channels');
          setIsAlertModalOpen(true);
        }}
      />

      {/* Modals */}
      <RegisterModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTarget(null);
        }}
        onSuccess={fetchStatus}
        planTier={planTier}
        planPolicies={initialPlanPolicies}
        isAdmin={isAdmin && !hasSessionUser}
        editingTarget={editingTarget}
      />
      <AlertSettingsModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        initialTab={alertModalTab}
        planTier={planTier}
        planPolicies={initialPlanPolicies}
        isAdmin={isAdmin && !hasSessionUser}
      />
      <TargetStatsModal
        target={statsTarget}
        onClose={() => setStatsTarget(null)}
      />
    </div>
  );
}

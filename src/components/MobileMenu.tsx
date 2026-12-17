'use client';

import React, { useState } from 'react';
import { X, Radio, Monitor, Bell, Plus, Settings, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  session: any;
  isAdmin: boolean;
  showServerTab?: boolean;
  activeTab: string;
  setActiveTab: (tab: 'health-tab' | 'server-tab') => void;
  onOpenRegister: () => void;
  onOpenAlert: () => void;
}

export function MobileMenu({
  isOpen,
  onClose,
  session,
  isAdmin,
  showServerTab = false,
  activeTab,
  setActiveTab,
  onOpenRegister,
  onOpenAlert,
}: MobileMenuProps) {
  if (!isOpen) return null;

  const planTier = (session?.user as any)?.planTier || 'Free';

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <div className="fixed top-0 right-0 z-50 h-full w-72 flex flex-col shadow-2xl modal-enter"
        style={{ background: 'var(--card-bg)', borderLeft: '1px solid var(--card-border)' }}>
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'var(--card-border)' }}>
          <span className="font-heading font-black text-base" style={{ color: 'var(--text-main)' }}>
            메뉴
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="닫기"
          >
            <X size={18} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        {/* User Info (logged in) */}
        {session?.user && (
          <div className="px-5 py-4 border-b" style={{ borderColor: 'var(--card-border)' }}>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-black text-sm shrink-0">
                {(session.user.name || session.user.email || '?')[0].toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black truncate" style={{ color: 'var(--text-main)' }}>
                  {session.user.name || session.user.email}
                </p>
                <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {session.user.email}
                </p>
              </div>
              <span className="ml-auto shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-900 border border-cyan-300 font-mono font-bold">
                {planTier}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        {(session?.user || isAdmin) && (
          <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--card-border)' }}>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
              대시보드
            </p>
            <button
              onClick={() => { setActiveTab('health-tab'); onClose(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-bold transition-colors mb-1 ${
                activeTab === 'health-tab'
                  ? 'bg-cyan-50 text-cyan-800 dark:bg-cyan-500/10 dark:text-cyan-300'
                  : 'hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
              style={{ color: activeTab === 'health-tab' ? undefined : 'var(--text-sub)' }}
            >
              <Radio size={16} />
              서비스 API 헬스체크
            </button>
            {showServerTab && (
              <button
                onClick={() => { setActiveTab('server-tab'); onClose(); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-bold transition-colors ${
                  activeTab === 'server-tab'
                    ? 'bg-cyan-50 text-cyan-800 dark:bg-cyan-500/10 dark:text-cyan-300'
                    : 'hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
                style={{ color: activeTab === 'server-tab' ? undefined : 'var(--text-sub)' }}
              >
                <Monitor size={16} />
                서버 자원 모니터링
              </button>
            )}
          </div>
        )}

        {/* Actions */}
        {(session?.user || isAdmin) && activeTab === 'health-tab' && (
          <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--card-border)' }}>
            <p className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
              빠른 작업
            </p>
            <button
              onClick={() => { onOpenAlert(); onClose(); }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-bold transition-colors hover:bg-slate-100 dark:hover:bg-white/5 mb-1"
              style={{ color: 'var(--text-sub)' }}
            >
              <Bell size={16} />
              알림 채널 설정
            </button>
            <button
              onClick={() => { onOpenRegister(); onClose(); }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-black text-cyan-700 dark:text-cyan-400 transition-colors hover:bg-cyan-50 dark:hover:bg-cyan-500/10"
            >
              <Plus size={16} />
              API 헬스체크 등록
            </button>
          </div>
        )}

        {/* Footer Auth */}
        <div className="mt-auto px-4 py-4 space-y-2">
          <Link
            href="/pricing"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-2 border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 transition-colors"
          >
            <Sparkles size={15} />
            요금제 · 업그레이드
          </Link>
          {session?.user ? (
            <>
              <Link
                href="/settings"
                onClick={onClose}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-bold flex items-center justify-center gap-2 border transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
                style={{ color: 'var(--text-main)', borderColor: 'var(--card-border)' }}
              >
                <Settings size={15} />
                마이페이지 · 설정
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-bold text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/50 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
              >
                로그아웃
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                href="/login"
                onClick={onClose}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-bold text-center border transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
                style={{ color: 'var(--text-main)', borderColor: 'var(--card-border)' }}
              >
                로그인
              </Link>
              <Link
                href="/register"
                onClick={onClose}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-black text-center text-white bg-cyan-600 hover:bg-cyan-700 transition-colors"
              >
                무료 회원가입
              </Link>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

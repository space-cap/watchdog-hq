'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import {
  ArrowLeft,
  User,
  Lock,
  ShieldCheck,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Gauge,
  Receipt,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { formatKrw } from '@/lib/plan-policy';

interface BillingOrderItem {
  order_id: string;
  plan_key: string;
  duration_months: number;
  amount: number;
  order_name: string;
  status: string;
  method: string | null;
  receipt_url: string | null;
  fail_reason: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface AccountProfile {
  id: string;
  email: string;
  name: string;
  hasPassword: boolean;
  authProvider?: string;
  planTier: string;
  expiresAt?: string | null;
  targetCount: number;
  maxTargets: number;
  minIntervalSeconds: number;
  createdAt: string;
}

interface SettingsClientProps {
  initialProfile: AccountProfile;
}

export function SettingsClient({ initialProfile }: SettingsClientProps) {
  const { update } = useSession();
  const [profile, setProfile] = useState<AccountProfile>(initialProfile);

  // Profile form state
  const [nameInput, setNameInput] = useState(initialProfile.name);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Delete account state
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  // Billing history state
  const [billingOrders, setBillingOrders] = useState<BillingOrderItem[]>([]);
  const [billingLoading, setBillingLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/billing/history');
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setBillingOrders(Array.isArray(data.orders) ? data.orders : []);
          }
        }
      } catch {
        // Ignore fetch errors
      } finally {
        if (active) setBillingLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'profile', name: nameInput }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '닉네임 수정 실패');

      setProfile((prev) => ({ ...prev, name: data.name }));
      await update({ name: data.name });
      setProfileMsg({ type: 'ok', text: '닉네임이 성공적으로 저장되었습니다.' });
    } catch (err) {
      setProfileMsg({ type: 'err', text: (err as Error).message });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);

    if (newPassword.length < 6) {
      setPwMsg({ type: 'err', text: '새 비밀번호는 최소 6자리 이상이어야 합니다.' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwMsg({ type: 'err', text: '새 비밀번호 확인이 일치하지 않습니다.' });
      return;
    }

    setPwSaving(true);
    try {
      const res = await fetch('/api/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'password',
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '비밀번호 변경 실패');

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwMsg({ type: 'ok', text: '비밀번호가 안전하게 변경되었습니다.' });
    } catch (err) {
      setPwMsg({ type: 'err', text: (err as Error).message });
    } finally {
      setPwSaving(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteErr(null);

    if (
      !confirm(
        '정말로 회원 탈퇴를 진행하시겠습니까?\n등록된 모든 헬스체크 대상, 점검 이력, 알림 채널이 영구 삭제됩니다.'
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          profile.hasPassword ? { password: deleteInput } : { confirmText: deleteInput }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || '회원 탈퇴 처리 실패');

      await signOut({ callbackUrl: '/' });
    } catch (err) {
      setDeleteErr((err as Error).message);
      setIsDeleting(false);
    }
  };

  const usagePercent =
    profile.maxTargets > 0
      ? Math.min(100, Math.round((profile.targetCount / profile.maxTargets) * 100))
      : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="precision-nav">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <span className="text-xs font-mono text-zinc-500">/ settings</span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="btn-secondary py-1.5 px-3 text-xs">
              <ArrowLeft size={13} />
              <span>대시보드로 돌아가기</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6 flex-1">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            마이페이지 · 계정 설정
          </h1>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
            프로필 정보, 요금제 사용량, 비밀번호 및 계정 관리를 진행할 수 있습니다.
          </p>
        </div>

        {/* Plan & Usage Overview */}
        <section className="instrument-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Gauge size={17} className="text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                현재 요금제 및 사용량
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                {profile.planTier} 플랜
                {profile.expiresAt && profile.planTier !== 'Free'
                  ? ` (만료: ${new Date(profile.expiresAt).toLocaleDateString('ko-KR')})`
                  : ''}
              </span>
              <Link href="/pricing" className="btn-primary py-1 px-3 text-xs">
                요금제 결제 · 연장
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">등록 타겟 사용량</div>
              <div className="text-lg font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                {profile.targetCount} / {profile.maxTargets}개
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    usagePercent >= 100 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            </div>

            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">최소 점검 주기</div>
              <div className="text-lg font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                {profile.minIntervalSeconds}초
              </div>
              <div className="text-[11px] text-zinc-500 mt-1">
                {profile.minIntervalSeconds <= 30
                  ? '고빈도 실시간 점검 가능'
                  : profile.minIntervalSeconds <= 60
                    ? '1분 단위 점검 가능'
                    : '5분 단위 기본 점검'}
              </div>
            </div>

            <div
              className="p-3.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-[11px] text-zinc-500 dark:text-zinc-400">가입일</div>
              <div className="text-lg font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                {new Date(profile.createdAt).toLocaleDateString('ko-KR')}
              </div>
              <div className="text-[11px] text-zinc-500 mt-1 truncate">
                {profile.email} ·{' '}
                {profile.authProvider === 'google'
                  ? 'Google 가입'
                  : profile.authProvider === 'github'
                    ? 'GitHub 가입'
                    : '이메일 가입'}
              </div>
            </div>
          </div>
        </section>

        {/* Billing History Section */}
        <section className="instrument-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Receipt size={17} className="text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                결제 및 영수증 내역
              </h2>
            </div>
            <Link href="/pricing" className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline">
              이용권 결제하기 →
            </Link>
          </div>

          {billingLoading ? (
            <div className="text-xs font-mono text-zinc-500 py-4">결제 내역을 불러오는 중...</div>
          ) : billingOrders.length === 0 ? (
            <div
              className="p-4 rounded-lg border border-dashed text-xs text-zinc-500 text-center"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              아직 결제 내역이 없습니다.
            </div>
          ) : (
            <div className="space-y-2.5">
              {billingOrders.map((order) => (
                <div
                  key={order.order_id}
                  className="p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          order.status === 'DONE'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : order.status === 'FAILED'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                              : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {order.status === 'DONE' ? '결제완료' : order.status === 'FAILED' ? '실패' : order.status}
                      </span>
                      <span className="font-sans font-bold" style={{ color: 'var(--text-primary)' }}>
                        {order.order_name}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      주문번호: {order.order_id} · {order.method || '결제대기'} ·{' '}
                      {new Date(order.approved_at || order.created_at).toLocaleString('ko-KR')}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {formatKrw(Number(order.amount))}
                    </span>
                    {order.receipt_url && (
                      <a
                        href={order.receipt_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary py-1 px-2.5 text-[11px]"
                      >
                        영수증
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Profile Form */}
        <section className="instrument-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <User size={17} className="text-cyan-600 dark:text-cyan-400" />
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              기본 프로필 수정
            </h2>
          </div>

          {profileMsg && (
            <div
              className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
                profileMsg.type === 'ok'
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300'
              }`}
            >
              {profileMsg.type === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
              <span>{profileMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                이메일 계정
              </label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-3.5 py-2 rounded-lg border text-sm font-mono opacity-60 cursor-not-allowed bg-zinc-100 dark:bg-zinc-900 border-zinc-300 dark:border-zinc-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                닉네임 / 이름 *
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="btn-primary py-2 px-4 text-xs disabled:opacity-50"
            >
              {profileSaving ? '저장 중...' : '닉네임 저장'}
            </button>
          </form>
        </section>

        {/* Password Change Form */}
        <section className="instrument-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock size={17} className="text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              비밀번호 변경
            </h2>
          </div>

          {!profile.hasPassword ? (
            <div className="p-3.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
              <ShieldCheck size={15} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>소셜 로그인(OAuth)으로 가입된 계정은 별도 비밀번호를 사용하지 않습니다.</span>
            </div>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
              {pwMsg && (
                <div
                  className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
                    pwMsg.type === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {pwMsg.type === 'ok' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  <span>{pwMsg.text}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  현재 비밀번호 *
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  새 비밀번호 (최소 6자리) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  새 비밀번호 확인 *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border text-sm bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                disabled={pwSaving}
                className="btn-secondary py-2 px-4 text-xs disabled:opacity-50"
              >
                {pwSaving ? '변경 중...' : '비밀번호 변경'}
              </button>
            </form>
          )}
        </section>

        {/* Danger Zone: Account Deletion */}
        <section className="instrument-card p-6 space-y-4 border-rose-300/70 dark:border-rose-900/50">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <Trash2 size={17} />
            <h2 className="text-sm font-bold">회원 탈퇴 (계정 영구 삭제)</h2>
          </div>

          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            탈퇴 시 등록하신 모든 감시 대상 URL, 점검 로그, 시간별 통계, 알림 수신처 및 알림 이력이
            즉시 영구 삭제되며 복구할 수 없습니다.
          </p>

          {deleteErr && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 text-xs text-rose-700 dark:text-rose-300">
              ⚠️ {deleteErr}
            </div>
          )}

          <form onSubmit={handleDeleteAccount} className="space-y-3 max-w-md">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                {profile.hasPassword
                  ? '본인 확인을 위해 현재 비밀번호를 입력해 주세요'
                  : '확인을 위해 아래 입력칸에 "회원탈퇴" 를 입력해 주세요'}
              </label>
              <input
                type={profile.hasPassword ? 'password' : 'text'}
                required
                placeholder={profile.hasPassword ? '현재 비밀번호' : '회원탈퇴'}
                value={deleteInput}
                onChange={(e) => setDeleteInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border text-sm bg-white dark:bg-zinc-900 border-rose-300 dark:border-rose-800/60 focus:outline-none focus:border-rose-500"
              />
            </div>

            <button
              type="submit"
              disabled={isDeleting}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {isDeleting ? '탈퇴 처리 중...' : '회원 탈퇴 및 데이터 삭제'}
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}

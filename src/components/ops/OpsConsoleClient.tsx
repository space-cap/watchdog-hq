'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Database,
  Lock,
  Radio,
  RefreshCw,
  Search,
  Shield,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { OpsPinGate } from '@/components/ops/OpsPinGate';
import { PlanKey, PlanPolicyRecord } from '@/lib/plan-policy';

interface OpsConsoleClientProps {
  portalKey: string;
  adminEmail: string;
  adminName: string;
  initialUnlocked: boolean;
}

type OpsTab = 'overview' | 'users' | 'plans' | 'targets' | 'system';

interface OverviewData {
  users: { total: number; plans: Record<string, number> };
  targets: {
    total: number;
    active: number;
    paused: number;
    online: number;
    offline: number;
    pending: number;
  };
  telemetry24h: {
    totalChecks: number;
    uptimePercent: number;
    avgLatencyMs: number;
  };
  checker: {
    lastReportAt: string | null;
    secondsSinceLastReport: number | null;
    healthy: boolean;
  };
}

interface OpsUserRow {
  id: string;
  email: string;
  name: string | null;
  role: string;
  auth_provider?: string;
  plan_tier: string;
  subscription_status: string;
  target_count: number;
  created_at: string;
}

interface OpsTargetRow {
  id: string;
  name: string;
  url: string;
  interval_seconds: number;
  is_active: boolean;
  owner_email: string;
  owner_plan: string;
  status: string;
  last_latency_ms: number;
  last_status_code: number;
  last_check: string | null;
}

interface OpsPartitionRow {
  table_name: string;
  bound: string;
  total_bytes: number;
  estimated_rows: number;
}

interface AuditLogRow {
  id: string;
  admin_email: string;
  action: string;
  target_type: string;
  target_id: string | null;
  detail: any;
  ip_address: string | null;
  created_at: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function OpsConsoleClient({
  portalKey,
  adminEmail,
  adminName,
  initialUnlocked,
}: OpsConsoleClientProps) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [activeTab, setActiveTab] = useState<OpsTab>('overview');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [users, setUsers] = useState<OpsUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userPlanFilter, setUserPlanFilter] = useState('ALL');
  const [planDrafts, setPlanDrafts] = useState<Record<string, { plan: string; status: string }>>({});

  const [targets, setTargets] = useState<OpsTargetRow[]>([]);
  const [targetSearch, setTargetSearch] = useState('');
  const [targetStatusFilter, setTargetStatusFilter] = useState('ALL');

  const [partitions, setPartitions] = useState<OpsPartitionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRow[]>([]);
  const [policyDrafts, setPolicyDrafts] = useState<Record<string, PlanPolicyRecord>>({});
  const [savingPlanKey, setSavingPlanKey] = useState<string | null>(null);

  const fetchJson = useCallback(async (url: string) => {
    const res = await fetch(url);
    if (res.status === 404 || res.status === 401) {
      setUnlocked(false);
      throw new Error('운영자 세션이 만료되었습니다. 2차 인증을 다시 진행해 주세요.');
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || '데이터 조회 실패');
    }
    return res.json();
  }, []);

  const loadCurrentTab = useCallback(async () => {
    if (!unlocked) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      if (activeTab === 'overview') {
        const data = await fetchJson('/api/ops/overview');
        setOverview(data);
      } else if (activeTab === 'users') {
        const params = new URLSearchParams();
        if (userSearch) params.set('q', userSearch);
        if (userPlanFilter !== 'ALL') params.set('plan', userPlanFilter);
        const data = await fetchJson(`/api/ops/users?${params.toString()}`);
        const list: OpsUserRow[] = data.users || [];
        setUsers(list);
        const drafts: Record<string, { plan: string; status: string }> = {};
        for (const u of list) {
          drafts[u.id] = {
            plan: u.plan_tier || 'Free',
            status: u.subscription_status || 'active',
          };
        }
        setPlanDrafts(drafts);
      } else if (activeTab === 'plans') {
        const data = await fetchJson('/api/ops/plans');
        const list: PlanPolicyRecord[] = data.plans || [];
        const drafts: Record<string, PlanPolicyRecord> = {};
        for (const p of list) {
          drafts[p.planKey] = { ...p };
        }
        setPolicyDrafts(drafts);
      } else if (activeTab === 'targets') {
        const params = new URLSearchParams();
        if (targetSearch) params.set('q', targetSearch);
        if (targetStatusFilter !== 'ALL') params.set('status', targetStatusFilter);
        const data = await fetchJson(`/api/ops/targets?${params.toString()}`);
        setTargets(data.targets || []);
      } else if (activeTab === 'system') {
        const [partData, auditData] = await Promise.all([
          fetchJson('/api/ops/partitions'),
          fetchJson('/api/ops/audit-logs'),
        ]);
        setPartitions(partData.partitions || []);
        setAuditLogs(auditData.logs || []);
      }
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [
    unlocked,
    activeTab,
    userSearch,
    userPlanFilter,
    targetSearch,
    targetStatusFilter,
    fetchJson,
  ]);

  useEffect(() => {
    loadCurrentTab();
  }, [loadCurrentTab]);

  const handleLock = async () => {
    await fetch('/api/ops/auth', { method: 'DELETE' });
    setUnlocked(false);
  };

  const handleSaveUserPlan = async (userId: string) => {
    const draft = planDrafts[userId];
    if (!draft) return;
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ops/users/${userId}/plan`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan_tier: draft.plan, status: draft.status }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || '요금제 변경 실패');
      }
      setNotice(`회원 요금제를 ${draft.plan} (${draft.status})로 변경했습니다.`);
      loadCurrentTab();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleSavePlanPolicy = async (planKey: PlanKey) => {
    const draft = policyDrafts[planKey];
    if (!draft) return;
    setNotice(null);
    setErrorMsg(null);
    setSavingPlanKey(planKey);
    try {
      const res = await fetch('/api/ops/plans', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planKey,
          displayName: draft.displayName,
          maxTargets: draft.maxTargets,
          minIntervalSeconds: draft.minIntervalSeconds,
          maxAlertChannels: draft.maxAlertChannels,
          allowKakaoAlert: draft.allowKakaoAlert,
          monthlyKakaoQuota: draft.allowKakaoAlert ? draft.monthlyKakaoQuota : 0,
          monthlyPriceKrw: planKey === 'Free' ? 0 : draft.monthlyPriceKrw,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || '요금제 정책 저장 실패');
      }
      setNotice(
        `${planKey} 플랜 정책을 저장했습니다. (타겟 ${data.plan.maxTargets}개 / 최소 ${data.plan.minIntervalSeconds}초 / 수신처 ${data.plan.maxAlertChannels}개 / ${Number(data.plan.monthlyPriceKrw || 0).toLocaleString('ko-KR')}원)`
      );
      loadCurrentTab();
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setSavingPlanKey(null);
    }
  };

  const handleToggleTarget = async (id: string, nextActive: boolean) => {
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ops/targets/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: nextActive }),
      });
      if (!res.ok) throw new Error('타겟 상태 변경 실패');
      setNotice(`타겟 #${id}을 ${nextActive ? '활성화' : '중지'}했습니다.`);
      loadCurrentTab();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleDeleteTarget = async (id: string, name: string) => {
    if (!confirm(`'${name}' (#${id}) 감시 타겟을 완전히 삭제하시겠습니까?`)) return;
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ops/targets/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('타겟 삭제 실패');
      setNotice(`타겟 '${name}'을 삭제했습니다.`);
      loadCurrentTab();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  const handleSyncPartitions = async () => {
    setNotice(null);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ops/partitions', { method: 'POST' });
      if (!res.ok) throw new Error('파티션 동기화 실패');
      const data = await res.json();
      setNotice(
        `파티션 동기화 완료 (검증/생성: ${(data.createdOrVerified || []).length}개, 정리: ${(data.dropped || []).length}개)`
      );
      loadCurrentTab();
    } catch (err) {
      setErrorMsg((err as Error).message);
    }
  };

  if (!unlocked) {
    return (
      <OpsPinGate
        portalKey={portalKey}
        adminEmail={adminEmail}
        onUnlocked={() => setUnlocked(true)}
      />
    );
  }

  return (
    <div className="flex-1 flex flex-col">
      {/* Header */}
      <header className="precision-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center">
                <BrandLogo size="sm" />
              </Link>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                <Shield size={11} />
                OPS CONSOLE
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden md:inline text-xs font-mono text-zinc-600 dark:text-zinc-400">
                {adminName} ({adminEmail})
              </span>
              <ThemeToggle />
              <Link href="/" className="btn-secondary py-1.5 px-3 text-xs">
                서비스 홈
              </Link>
              <button
                onClick={handleLock}
                className="btn-secondary py-1.5 px-3 text-xs text-rose-600 dark:text-rose-400"
                title="2차 관리자 세션 잠금"
              >
                <Lock size={13} />
                <span className="hidden sm:inline">잠금</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-6 flex-1">
        {/* Tabs & Refresh */}
        <div
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-lg border font-mono text-xs"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            {(
              [
                { id: 'overview', label: '전체 현황', icon: Activity },
                { id: 'users', label: '회원 · 요금제', icon: Users },
                { id: 'plans', label: '요금제 정책', icon: Sliders },
                { id: 'targets', label: '전체 타겟', icon: Radio },
                { id: 'system', label: '파티션 · 감사 로그', icon: Database },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-colors ${
                    active
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon size={13} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={loadCurrentTab}
            disabled={isLoading}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>새로고침</span>
          </button>
        </div>

        {/* Notices */}
        {notice && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/30 dark:border-emerald-800/40 dark:text-emerald-300 text-xs font-mono">
            ✅ {notice}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 dark:bg-rose-950/30 dark:border-rose-800/40 dark:text-rose-300 text-xs font-mono">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="instrument-card p-5 space-y-2">
                <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">총 가입자</div>
                <div className="text-3xl font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                  {overview.users.total}
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  Free {overview.users.plans.Free || 0} · Starter {overview.users.plans.Starter || 0} · Business{' '}
                  {(overview.users.plans.Business || 0) + (overview.users.plans.Professional || 0)}
                </div>
              </div>

              <div className="instrument-card p-5 space-y-2">
                <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">전체 감시 타겟</div>
                <div className="text-3xl font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                  {overview.targets.total}
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  Online {overview.targets.online} · Offline {overview.targets.offline} · Paused{' '}
                  {overview.targets.paused}
                </div>
              </div>

              <div className="instrument-card p-5 space-y-2">
                <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">24시간 체크 / 가동률</div>
                <div className="text-3xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {overview.telemetry24h.uptimePercent}%
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  {overview.telemetry24h.totalChecks.toLocaleString()}회 · 평균 {overview.telemetry24h.avgLatencyMs}ms
                </div>
              </div>

              <div className="instrument-card p-5 space-y-2">
                <div className="text-xs font-mono text-zinc-500 dark:text-zinc-400">Go Checker 상태</div>
                <div
                  className={`text-2xl font-bold font-mono ${
                    overview.checker.healthy
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {overview.checker.healthy ? 'HEALTHY' : 'STALE / DOWN'}
                </div>
                <div className="text-[11px] font-mono text-zinc-600 dark:text-zinc-400">
                  {overview.checker.secondsSinceLastReport !== null
                    ? `마지막 보고 ${overview.checker.secondsSinceLastReport}초 전`
                    : '보고 이력 없음'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USERS */}
        {activeTab === 'users' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="이메일 또는 이름 검색..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <select
                value={userPlanFilter}
                onChange={(e) => setUserPlanFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="ALL">전체 플랜</option>
                <option value="Free">Free</option>
                <option value="Starter">Starter</option>
                <option value="Business">Business</option>
              </select>
            </div>

            <div className="instrument-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className="border-b font-mono"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-elevated)',
                    }}
                  >
                    <th className="py-3 px-4">회원</th>
                    <th className="py-3 px-4">가입 방식</th>
                    <th className="py-3 px-4">권한</th>
                    <th className="py-3 px-4">타겟 수</th>
                    <th className="py-3 px-4">요금제</th>
                    <th className="py-3 px-4">구독 상태</th>
                    <th className="py-3 px-4">가입일</th>
                    <th className="py-3 px-4 text-right">적용</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                  {users.map((u) => {
                    const draft = planDrafts[u.id] || {
                      plan: u.plan_tier,
                      status: u.subscription_status,
                    };
                    return (
                      <tr key={u.id}>
                        <td className="py-3 px-4">
                          <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                            {u.name || '-'}
                          </div>
                          <div className="font-mono text-[11px] text-zinc-500">{u.email}</div>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.auth_provider === 'google'
                                ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400'
                                : u.auth_provider === 'github'
                                  ? 'bg-purple-500/15 text-purple-700 dark:text-purple-400'
                                  : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            {u.auth_provider === 'google'
                              ? 'Google'
                              : u.auth_provider === 'github'
                                ? 'GitHub'
                                : '이메일'}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              u.role === 'admin'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono">{u.target_count}</td>
                        <td className="py-3 px-4">
                          <select
                            value={draft.plan}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [u.id]: { ...draft, plan: e.target.value },
                              }))
                            }
                            className="px-2 py-1 rounded border text-xs font-mono"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <option value="Free">Free</option>
                            <option value="Starter">Starter</option>
                            <option value="Business">Business</option>
                            <option value="Professional">Professional</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setPlanDrafts((prev) => ({
                                ...prev,
                                [u.id]: { ...draft, status: e.target.value },
                              }))
                            }
                            className="px-2 py-1 rounded border text-xs font-mono"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          >
                            <option value="active">active</option>
                            <option value="suspended">suspended</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-zinc-500">
                          {new Date(u.created_at).toLocaleDateString('ko-KR')}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleSaveUserPlan(u.id)}
                            className="btn-primary py-1 px-3 text-[11px]"
                          >
                            저장
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2.5: PLAN POLICIES */}
        {activeTab === 'plans' && (
          <div className="space-y-4">
            <div className="instrument-card p-4 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              각 요금제의 <strong style={{ color: 'var(--text-primary)' }}>감시 대상 수 · 최소 점검 주기 · 알림 수신처 한도 · 카카오 알림톡 허용 및 월 발송 한도</strong>를
              코드 배포 없이 즉시 조정할 수 있습니다. 저장 시 <code className="font-mono">/pricing</code> 안내 및 모든 API 제한에 실시간 반영됩니다.
            </div>

            <div className="instrument-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className="border-b font-mono"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-elevated)',
                    }}
                  >
                    <th className="py-3 px-4">플랜</th>
                    <th className="py-3 px-4">최대 감시 대상 (개)</th>
                    <th className="py-3 px-4">최소 점검 주기 (초)</th>
                    <th className="py-3 px-4">최대 알림 수신처 (개)</th>
                    <th className="py-3 px-4">카카오 알림톡/SMS</th>
                    <th className="py-3 px-4">월 알림톡 한도 (건)</th>
                    <th className="py-3 px-4">월 요금 (원)</th>
                    <th className="py-3 px-4 text-right">저장</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                  {(['Free', 'Starter', 'Business'] as PlanKey[]).map((planKey) => {
                    const draft = policyDrafts[planKey];
                    if (!draft) return null;
                    return (
                      <tr key={planKey}>
                        <td className="py-3 px-4 font-mono">
                          <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                            {planKey}
                          </div>
                          <div className="text-[10px] text-zinc-500">{draft.displayName}</div>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={draft.maxTargets}
                            onChange={(e) =>
                              setPolicyDrafts((prev) => ({
                                ...prev,
                                [planKey]: { ...draft, maxTargets: Number(e.target.value) },
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded border text-xs font-mono"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={5}
                            max={86400}
                            value={draft.minIntervalSeconds}
                            onChange={(e) =>
                              setPolicyDrafts((prev) => ({
                                ...prev,
                                [planKey]: { ...draft, minIntervalSeconds: Number(e.target.value) },
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded border text-xs font-mono"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={draft.maxAlertChannels}
                            onChange={(e) =>
                              setPolicyDrafts((prev) => ({
                                ...prev,
                                [planKey]: { ...draft, maxAlertChannels: Number(e.target.value) },
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded border text-xs font-mono"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <label className="inline-flex items-center gap-2 cursor-pointer font-mono">
                            <input
                              type="checkbox"
                              checked={draft.allowKakaoAlert}
                              onChange={(e) =>
                                setPolicyDrafts((prev) => ({
                                  ...prev,
                                  [planKey]: {
                                    ...draft,
                                    allowKakaoAlert: e.target.checked,
                                    monthlyKakaoQuota: e.target.checked
                                      ? draft.monthlyKakaoQuota || 50
                                      : 0,
                                  },
                                }))
                              }
                              className="rounded border-zinc-400"
                            />
                            <span
                              className={`text-[11px] font-bold ${
                                draft.allowKakaoAlert
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-zinc-500'
                              }`}
                            >
                              {draft.allowKakaoAlert ? '허용' : '차단'}
                            </span>
                          </label>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            disabled={!draft.allowKakaoAlert}
                            value={draft.allowKakaoAlert ? draft.monthlyKakaoQuota : 0}
                            onChange={(e) =>
                              setPolicyDrafts((prev) => ({
                                ...prev,
                                [planKey]: {
                                  ...draft,
                                  monthlyKakaoQuota: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-24 px-2.5 py-1.5 rounded border text-xs font-mono disabled:opacity-40"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            min={0}
                            max={10000000}
                            step={100}
                            disabled={planKey === 'Free'}
                            value={planKey === 'Free' ? 0 : draft.monthlyPriceKrw ?? 0}
                            onChange={(e) =>
                              setPolicyDrafts((prev) => ({
                                ...prev,
                                [planKey]: {
                                  ...draft,
                                  monthlyPriceKrw: Number(e.target.value),
                                },
                              }))
                            }
                            className="w-28 px-2.5 py-1.5 rounded border text-xs font-mono disabled:opacity-40"
                            style={{
                              backgroundColor: 'var(--bg-surface-elevated)',
                              borderColor: 'var(--border-subtle)',
                            }}
                          />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            disabled={savingPlanKey === planKey}
                            onClick={() => handleSavePlanPolicy(planKey)}
                            className="btn-primary py-1.5 px-3 text-[11px] disabled:opacity-50"
                          >
                            {savingPlanKey === planKey ? '저장 중...' : '저장'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: TARGETS */}
        {activeTab === 'targets' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={targetSearch}
                  onChange={(e) => setTargetSearch(e.target.value)}
                  placeholder="타겟명, URL, 소유자 이메일 검색..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-mono"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>
              <select
                value={targetStatusFilter}
                onChange={(e) => setTargetStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border text-xs font-mono"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="ALL">전체 상태</option>
                <option value="ONLINE">ONLINE</option>
                <option value="OFFLINE">OFFLINE</option>
                <option value="PENDING">PENDING</option>
                <option value="PAUSED">PAUSED (중지)</option>
              </select>
            </div>

            <div className="instrument-card overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className="border-b font-mono"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface-elevated)',
                    }}
                  >
                    <th className="py-3 px-4">타겟 / URL</th>
                    <th className="py-3 px-4">소유자</th>
                    <th className="py-3 px-4">주기</th>
                    <th className="py-3 px-4">상태</th>
                    <th className="py-3 px-4">지연 / 코드</th>
                    <th className="py-3 px-4 text-right">제어</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                  {targets.map((t) => (
                    <tr key={t.id}>
                      <td className="py-3 px-4">
                        <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
                          {t.name}
                        </div>
                        <div className="font-mono text-[11px] text-zinc-500 max-w-xs truncate">
                          {t.url}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <div>{t.owner_email}</div>
                        <span className="text-zinc-500">{t.owner_plan}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">{t.interval_seconds}s</td>
                      <td className="py-3 px-4 font-mono">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            !t.is_active
                              ? 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                              : t.status === 'ONLINE'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                : t.status === 'OFFLINE'
                                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                                  : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          {t.is_active ? t.status : 'PAUSED'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        {t.last_latency_ms}ms / {t.last_status_code || '-'}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleTarget(t.id, !t.is_active)}
                          className="btn-secondary py-1 px-2.5 text-[11px]"
                        >
                          {t.is_active ? '중지' : '재개'}
                        </button>
                        <button
                          onClick={() => handleDeleteTarget(t.id, t.name)}
                          className="p-1.5 rounded text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="삭제"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: SYSTEM & AUDIT */}
        {activeTab === 'system' && (
          <div className="space-y-8">
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                  PostgreSQL 월별 파티션 (`health_logs`)
                </h2>
                <button onClick={handleSyncPartitions} className="btn-primary py-1.5 px-3 text-xs">
                  향후 6개월 동기화 · 만료 정리 실행
                </button>
              </div>
              <div className="instrument-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr
                      className="border-b"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface-elevated)',
                      }}
                    >
                      <th className="py-3 px-4">파티션 테이블</th>
                      <th className="py-3 px-4">범위</th>
                      <th className="py-3 px-4">예상 행 수</th>
                      <th className="py-3 px-4 text-right">총 용량</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                    {partitions.map((p) => (
                      <tr key={p.table_name}>
                        <td className="py-2.5 px-4 font-bold">{p.table_name}</td>
                        <td className="py-2.5 px-4 text-zinc-500 text-[11px]">{p.bound}</td>
                        <td className="py-2.5 px-4">{p.estimated_rows.toLocaleString()}</td>
                        <td className="py-2.5 px-4 text-right">{formatBytes(p.total_bytes)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-sm font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                운영자 감사 로그 (최근 50건)
              </h2>
              <div className="instrument-card overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr
                      className="border-b"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface-elevated)',
                      }}
                    >
                      <th className="py-3 px-4">시각</th>
                      <th className="py-3 px-4">관리자</th>
                      <th className="py-3 px-4">액션</th>
                      <th className="py-3 px-4">대상</th>
                      <th className="py-3 px-4">상세</th>
                      <th className="py-3 px-4">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="py-2.5 px-4 text-[11px] text-zinc-500 whitespace-nowrap">
                          {new Date(log.created_at).toLocaleString('ko-KR')}
                        </td>
                        <td className="py-2.5 px-4">{log.admin_email}</td>
                        <td className="py-2.5 px-4 font-bold">{log.action}</td>
                        <td className="py-2.5 px-4">
                          {log.target_type}
                          {log.target_id ? `#${log.target_id}` : ''}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-zinc-500 max-w-xs truncate">
                          {typeof log.detail === 'string' ? log.detail : JSON.stringify(log.detail)}
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-zinc-500">{log.ip_address || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

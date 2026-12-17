'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Check,
  ArrowLeft,
  ArrowUpRight,
  Sparkles,
  Copy,
  CheckCircle2,
  X,
  Gauge,
  Mail,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SUPPORT_EMAIL } from '@/lib/site-config';
import {
  DEFAULT_PLAN_POLICIES,
  normalizePlanKey,
  PlanKey,
  PlanPolicyMap,
} from '@/lib/plan-policy';

export interface PricingViewerContext {
  isLoggedIn: boolean;
  email: string | null;
  name: string | null;
  planTier: string;
  targetCount: number;
  maxTargets: number;
  minIntervalSeconds: number;
}

interface PlanSpec {
  id: 'Free' | 'Starter' | 'Business';
  badge: string;
  title: string;
  price: string;
  unit: string;
  description: string;
  highlighted?: boolean;
  maxTargetsLabel: string;
  minIntervalLabel: string;
  kakaoLabel: string;
  features: Array<{ text: string; included: boolean }>;
}

function formatIntervalText(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60}분 (${seconds}초)`;
  }
  return `${seconds}초`;
}

function buildPlans(policies: PlanPolicyMap): PlanSpec[] {
  const free = policies.Free;
  const starter = policies.Starter;
  const business = policies.Business;

  return [
    {
      id: 'Free',
      badge: 'DEVELOPER',
      title: free.displayName || 'Free',
      price: '$0',
      unit: '/ forever',
      description: '개인 사이트 및 사이드 프로젝트 가용성 모니터링',
      maxTargetsLabel: `${free.maxTargets}개`,
      minIntervalLabel: formatIntervalText(free.minIntervalSeconds),
      kakaoLabel: free.allowKakaoAlert ? `월 ${free.monthlyKakaoQuota}건` : '미지원',
      features: [
        { text: `감시 대상 최대 ${free.maxTargets}개`, included: true },
        { text: `${formatIntervalText(free.minIntervalSeconds)} 점검 주기`, included: true },
        { text: '연속 실패 임계치 (1~5회) & 상세 통계', included: true },
        { text: `Slack & Discord 웹훅 알림 (최대 ${free.maxAlertChannels}개 수신처)`, included: true },
        {
          text: free.allowKakaoAlert
            ? `카카오 알림톡 / SMS 월 ${free.monthlyKakaoQuota}건`
            : '카카오 알림톡 / SMS 미지원',
          included: free.allowKakaoAlert,
        },
      ],
    },
    {
      id: 'Starter',
      badge: 'MOST POPULAR',
      title: starter.displayName || 'Starter Team',
      price: '$5',
      unit: '/ month',
      description: '실제 서비스 운영 중인 스타트업 및 소규모 팀',
      highlighted: true,
      maxTargetsLabel: `${starter.maxTargets}개`,
      minIntervalLabel: formatIntervalText(starter.minIntervalSeconds),
      kakaoLabel: starter.allowKakaoAlert ? `월 ${starter.monthlyKakaoQuota}건` : '미지원',
      features: [
        { text: `감시 대상 최대 ${starter.maxTargets}개`, included: true },
        { text: `${formatIntervalText(starter.minIntervalSeconds)} 고속 점검 주기`, included: true },
        {
          text: starter.allowKakaoAlert
            ? `카카오 알림톡 / SMS 월 ${starter.monthlyKakaoQuota}건`
            : '카카오 알림톡 / SMS 미지원',
          included: starter.allowKakaoAlert,
        },
        {
          text: `Slack & Discord 웹훅 무제한 (최대 ${starter.maxAlertChannels}개 수신처)`,
          included: true,
        },
        { text: '연속 실패 임계치 & 30일 시간별 통계', included: true },
      ],
    },
    {
      id: 'Business',
      badge: 'PRODUCTION',
      title: business.displayName || 'Business',
      price: '$20',
      unit: '/ month',
      description: '중단 없는 가용성이 필수적인 프로덕션 비즈니스',
      maxTargetsLabel: `${business.maxTargets}개`,
      minIntervalLabel: formatIntervalText(business.minIntervalSeconds),
      kakaoLabel: business.allowKakaoAlert ? `월 ${business.monthlyKakaoQuota}건` : '미지원',
      features: [
        { text: `감시 대상 최대 ${business.maxTargets}개`, included: true },
        { text: `${formatIntervalText(business.minIntervalSeconds)} 초고속 실시간 점검`, included: true },
        {
          text: business.allowKakaoAlert
            ? `카카오 알림톡 / SMS 월 ${business.monthlyKakaoQuota}건`
            : '카카오 알림톡 / SMS 미지원',
          included: business.allowKakaoAlert,
        },
        {
          text: `Slack & Discord 웹훅 무제한 (최대 ${business.maxAlertChannels}개 수신처)`,
          included: true,
        },
        { text: '24/7 우선 기술 지원', included: true },
      ],
    },
  ];
}

export function PricingClient({
  viewer,
  policies = DEFAULT_PLAN_POLICIES,
}: {
  viewer: PricingViewerContext;
  policies?: PlanPolicyMap;
}) {
  const plans = buildPlans(policies);
  const currentTier = normalizePlanKey(viewer.planTier);
  const [selectedPlan, setSelectedPlan] = useState<PlanSpec | null>(null);
  const [copied, setCopied] = useState(false);

  const tierOrder: Record<PlanKey, number> = {
    Free: 0,
    Starter: 1,
    Business: 2,
  };

  const handleCopyRequest = async () => {
    if (!selectedPlan) return;
    const text = `[watchdog 플랜 변경 요청]\n- 계정 이메일: ${viewer.email || '(미입력)'}\n- 현재 요금제: ${viewer.planTier}\n- 희망 요금제: ${selectedPlan.title} (${selectedPlan.price}${selectedPlan.unit})`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="precision-nav">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <span className="text-xs font-mono text-zinc-500">/ pricing</span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {viewer.isLoggedIn ? (
              <>
                <Link href="/settings" className="btn-secondary py-1.5 px-3 text-xs hidden sm:inline-flex">
                  마이페이지
                </Link>
                <Link href="/" className="btn-primary py-1.5 px-3 text-xs">
                  <ArrowLeft size={13} />
                  <span>대시보드</span>
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-secondary py-1.5 px-3 text-xs">
                  로그인
                </Link>
                <Link href="/register" className="btn-primary py-1.5 px-3 text-xs">
                  무료 회원가입
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-10 flex-1">
        {/* Title & Current Plan Banner */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
              TRANSPARENT PRICING &amp; UPGRADE
            </div>
            <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              서비스 규모에 맞는 플랜 선택
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">
              더 많은 API 감시 대상과 30초·1분 단위의 빠른 장애 감지가 필요하다면 상위 플랜으로 업그레이드할 수 있습니다.
            </p>
          </div>

          {viewer.isLoggedIn && (
            <div
              className="instrument-card px-4 py-3 flex items-center gap-3 font-mono text-xs shrink-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Gauge size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  현재 적용 요금제 ({viewer.email})
                </div>
                <div className="font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {viewer.planTier} · 타겟 {viewer.targetCount}/{viewer.maxTargets}개 · 최소 {viewer.minIntervalSeconds}초
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3 Plan Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrent = viewer.isLoggedIn && currentTier === plan.id;
            const isUpgrade = viewer.isLoggedIn && tierOrder[plan.id] > tierOrder[currentTier];
            const isDowngrade = viewer.isLoggedIn && tierOrder[plan.id] < tierOrder[currentTier];

            return (
              <div
                key={plan.id}
                className={`instrument-card p-6 flex flex-col justify-between relative ${
                  plan.highlighted
                    ? 'border-2 border-emerald-500/90 dark:border-emerald-500/80 shadow-md'
                    : ''
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 right-6 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500 text-black">
                    MOST POPULAR
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`text-xs font-mono font-bold uppercase ${
                        plan.highlighted
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {plan.title}
                    </span>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                        현재 이용 중
                      </span>
                    )}
                  </div>

                  <div className="text-3xl font-bold font-mono mb-3" style={{ color: 'var(--text-primary)' }}>
                    {plan.price}{' '}
                    <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">
                      {plan.unit}
                    </span>
                  </div>

                  <p className="text-xs mb-6 font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {plan.description}
                  </p>

                  <ul
                    className="space-y-3 text-xs border-t pt-5"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    {plan.features.map((feat) => (
                      <li key={feat.text} className="flex items-center gap-2.5">
                        {feat.included ? (
                          <Check
                            size={15}
                            className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold"
                          />
                        ) : (
                          <span className="w-4 text-center font-mono text-zinc-400 dark:text-zinc-600 font-bold">
                            —
                          </span>
                        )}
                        <span
                          className={
                            feat.included
                              ? 'text-zinc-800 dark:text-zinc-200'
                              : 'text-zinc-400 dark:text-zinc-500'
                          }
                        >
                          {feat.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  {!viewer.isLoggedIn ? (
                    <Link
                      href="/register"
                      className={`w-full text-center text-xs ${
                        plan.highlighted
                          ? 'btn-primary bg-emerald-500 hover:bg-emerald-400 text-black'
                          : 'btn-secondary'
                      }`}
                    >
                      {plan.id === 'Free' ? '무료로 시작' : `${plan.title} 시작하기`}
                    </Link>
                  ) : isCurrent ? (
                    <Link href="/" className="btn-secondary w-full text-center text-xs opacity-75">
                      현재 사용 중인 플랜 (대시보드로)
                    </Link>
                  ) : isUpgrade ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCopied(false);
                        setSelectedPlan(plan);
                      }}
                      className={`w-full text-center text-xs ${
                        plan.highlighted
                          ? 'btn-primary bg-emerald-500 hover:bg-emerald-400 text-black'
                          : 'btn-primary'
                      }`}
                    >
                      <Sparkles size={13} />
                      <span>{plan.title} 업그레이드 신청</span>
                    </button>
                  ) : isDowngrade ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCopied(false);
                        setSelectedPlan(plan);
                      }}
                      className="btn-secondary w-full text-center text-xs"
                    >
                      플랜 변경 안내 보기
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Spec Comparison Table */}
        <section className="instrument-card overflow-hidden">
          <div
            className="px-6 py-4 border-b flex items-center justify-between"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              요금제별 세부 한도 비교
            </h2>
            <Link
              href="/docs/kakao-alert-setup"
              className="text-xs font-mono text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              카카오 알림톡 설정 가이드 <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr
                  className="border-b font-mono text-zinc-500 dark:text-zinc-400"
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <th className="py-3 px-5">항목</th>
                  <th className="py-3 px-5">Free ($0)</th>
                  <th className="py-3 px-5 text-emerald-600 dark:text-emerald-400">Starter ($5/월)</th>
                  <th className="py-3 px-5">Business ($20/월)</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono" style={{ borderColor: 'var(--border-subtle)' }}>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">최대 감시 대상</td>
                  <td className="py-3 px-5">{policies.Free.maxTargets}개</td>
                  <td className="py-3 px-5 font-bold">{policies.Starter.maxTargets}개</td>
                  <td className="py-3 px-5 font-bold">{policies.Business.maxTargets}개</td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">최소 점검 주기</td>
                  <td className="py-3 px-5">{formatIntervalText(policies.Free.minIntervalSeconds)}</td>
                  <td className="py-3 px-5 font-bold">
                    {formatIntervalText(policies.Starter.minIntervalSeconds)}
                  </td>
                  <td className="py-3 px-5 font-bold">
                    {formatIntervalText(policies.Business.minIntervalSeconds)}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">연속 실패 임계치</td>
                  <td className="py-3 px-5">1~5회 설정 가능</td>
                  <td className="py-3 px-5">1~5회 설정 가능</td>
                  <td className="py-3 px-5">1~5회 설정 가능</td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">카카오 알림톡 / SMS</td>
                  <td className="py-3 px-5 text-zinc-400">
                    {policies.Free.allowKakaoAlert
                      ? `월 ${policies.Free.monthlyKakaoQuota}건`
                      : '미지원'}
                  </td>
                  <td className="py-3 px-5">
                    {policies.Starter.allowKakaoAlert
                      ? `월 ${policies.Starter.monthlyKakaoQuota}건`
                      : '미지원'}
                  </td>
                  <td className="py-3 px-5">
                    {policies.Business.allowKakaoAlert
                      ? `월 ${policies.Business.monthlyKakaoQuota}건`
                      : '미지원'}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">Slack · Discord 웹훅</td>
                  <td className="py-3 px-5">최대 {policies.Free.maxAlertChannels}개 수신처</td>
                  <td className="py-3 px-5">
                    최대 {policies.Starter.maxAlertChannels}개 (무제한 발송)
                  </td>
                  <td className="py-3 px-5">
                    최대 {policies.Business.maxAlertChannels}개 (무제한 발송)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Upgrade Guide Modal */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setSelectedPlan(null)}
        >
          <div
            className="instrument-card w-full max-w-md p-6 space-y-4 shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                  PLAN UPGRADE GUIDE
                </div>
                <h3 className="text-lg font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {selectedPlan.title} 플랜 전환 안내
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="p-1 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                aria-label="닫기"
              >
                <X size={16} />
              </button>
            </div>

            <div
              className="p-3.5 rounded-lg border text-xs space-y-2 leading-relaxed"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <p style={{ color: 'var(--text-primary)' }}>
                현재 온라인 자동 결제(토스페이먼츠/포트원) 연동은 <strong>Phase 4 출시 예정</strong>
                입니다.
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">
                사전 업그레이드 또는 팀 도입을 원하시면 아래 정보를{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                    `[watchdog] ${selectedPlan.title} 플랜 업그레이드 신청`
                  )}&body=${encodeURIComponent(
                    `계정 이메일: ${viewer.email || ''}\n현재 요금제: ${viewer.planTier}\n희망 요금제: ${selectedPlan.title} (${selectedPlan.price}${selectedPlan.unit})`
                  )}`}
                  className="font-mono font-bold underline text-emerald-600 dark:text-emerald-400"
                >
                  {SUPPORT_EMAIL}
                </a>
                로 전달해 주세요. 운영팀 확인 즉시 플랜을 상향해 드립니다.
              </p>
            </div>

            <div
              className="p-3 rounded-lg border font-mono text-[11px] space-y-1 text-zinc-700 dark:text-zinc-300"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>• 문의처: {SUPPORT_EMAIL}</div>
              <div>• 계정 이메일: {viewer.email}</div>
              <div>• 현재 요금제: {viewer.planTier}</div>
              <div>
                • 희망 요금제: {selectedPlan.title} ({selectedPlan.price}
                {selectedPlan.unit})
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
                  `[watchdog] ${selectedPlan.title} 플랜 업그레이드 신청`
                )}&body=${encodeURIComponent(
                  `계정 이메일: ${viewer.email || ''}\n현재 요금제: ${viewer.planTier}\n희망 요금제: ${selectedPlan.title} (${selectedPlan.price}${selectedPlan.unit})`
                )}`}
                className="btn-secondary py-2 px-3 text-xs"
              >
                <Mail size={13} />
                <span>이메일 문의</span>
              </a>
              <button
                type="button"
                onClick={handleCopyRequest}
                className="btn-primary py-2 px-4 text-xs"
              >
                {copied ? <CheckCircle2 size={13} /> : <Copy size={13} />}
                <span>{copied ? '요청 정보 복사됨' : '신청 정보 복사'}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="btn-secondary py-2 px-4 text-xs"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

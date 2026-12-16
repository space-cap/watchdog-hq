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
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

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

const PLANS: PlanSpec[] = [
  {
    id: 'Free',
    badge: 'DEVELOPER',
    title: 'Free',
    price: '$0',
    unit: '/ forever',
    description: '개인 사이트 및 사이드 프로젝트 가용성 모니터링',
    maxTargetsLabel: '2개',
    minIntervalLabel: '300초 (5분)',
    kakaoLabel: '미지원',
    features: [
      { text: '감시 대상 최대 2개', included: true },
      { text: '5분 (300초) 점검 주기', included: true },
      { text: '연속 실패 임계치 (1~5회) & 상세 통계', included: true },
      { text: 'Slack & Discord 웹훅 알림 (최대 2개 수신처)', included: true },
      { text: '카카오 알림톡 / SMS 미지원', included: false },
    ],
  },
  {
    id: 'Starter',
    badge: 'MOST POPULAR',
    title: 'Starter Team',
    price: '$5',
    unit: '/ month',
    description: '실제 서비스 운영 중인 스타트업 및 소규모 팀',
    highlighted: true,
    maxTargetsLabel: '10개',
    minIntervalLabel: '60초 (1분)',
    kakaoLabel: '월 50건',
    features: [
      { text: '감시 대상 최대 10개', included: true },
      { text: '1분 (60초) 고속 점검 주기', included: true },
      { text: '카카오 알림톡 / SMS 월 50건', included: true },
      { text: 'Slack & Discord 웹훅 무제한 (최대 10개 수신처)', included: true },
      { text: '연속 실패 임계치 & 30일 시간별 통계', included: true },
    ],
  },
  {
    id: 'Business',
    badge: 'PRODUCTION',
    title: 'Business',
    price: '$20',
    unit: '/ month',
    description: '중단 없는 가용성이 필수적인 프로덕션 비즈니스',
    maxTargetsLabel: '50개',
    minIntervalLabel: '30초',
    kakaoLabel: '월 300건',
    features: [
      { text: '감시 대상 최대 50개', included: true },
      { text: '30초 초고속 실시간 점검', included: true },
      { text: '카카오 알림톡 / SMS 월 300건', included: true },
      { text: 'Slack & Discord 웹훅 무제한 (최대 30개 수신처)', included: true },
      { text: '24/7 우선 기술 지원', included: true },
    ],
  },
];

function normalizeTier(tier?: string | null): 'Free' | 'Starter' | 'Business' {
  const lower = (tier || 'Free').toLowerCase();
  if (lower.includes('pro') || lower.includes('business')) return 'Business';
  if (lower.includes('starter')) return 'Starter';
  return 'Free';
}

export function PricingClient({ viewer }: { viewer: PricingViewerContext }) {
  const currentTier = normalizeTier(viewer.planTier);
  const [selectedPlan, setSelectedPlan] = useState<PlanSpec | null>(null);
  const [copied, setCopied] = useState(false);

  const tierOrder: Record<'Free' | 'Starter' | 'Business', number> = {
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
          {PLANS.map((plan) => {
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
                  <td className="py-3 px-5">2개</td>
                  <td className="py-3 px-5 font-bold">10개</td>
                  <td className="py-3 px-5 font-bold">50개</td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">최소 점검 주기</td>
                  <td className="py-3 px-5">300초 (5분)</td>
                  <td className="py-3 px-5 font-bold">60초 (1분)</td>
                  <td className="py-3 px-5 font-bold">30초</td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">연속 실패 임계치</td>
                  <td className="py-3 px-5">1~5회 설정 가능</td>
                  <td className="py-3 px-5">1~5회 설정 가능</td>
                  <td className="py-3 px-5">1~5회 설정 가능</td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">카카오 알림톡 / SMS</td>
                  <td className="py-3 px-5 text-zinc-400">미지원</td>
                  <td className="py-3 px-5">월 50건</td>
                  <td className="py-3 px-5">월 300건</td>
                </tr>
                <tr>
                  <td className="py-3 px-5 font-sans font-semibold">Slack · Discord 웹훅</td>
                  <td className="py-3 px-5">최대 2개 수신처</td>
                  <td className="py-3 px-5">최대 10개 (무제한 발송)</td>
                  <td className="py-3 px-5">최대 30개 (무제한 발송)</td>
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
                사전 업그레이드 또는 팀 도입을 원하시면 아래 요청 정보를 복사해 운영팀에 전달해 주세요. 관리자 승인 즉시 요금제가 상향 적용됩니다.
              </p>
            </div>

            <div
              className="p-3 rounded-lg border font-mono text-[11px] space-y-1 text-zinc-700 dark:text-zinc-300"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <div>• 계정 이메일: {viewer.email}</div>
              <div>• 현재 요금제: {viewer.planTier}</div>
              <div>
                • 희망 요금제: {selectedPlan.title} ({selectedPlan.price}
                {selectedPlan.unit})
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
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

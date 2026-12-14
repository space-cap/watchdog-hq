import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicPageShell } from '@/components/PublicPageShell';
import { LandingCompare } from '@/components/LandingCompare';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const PAGE_URL = `${SITE_URL}/alternatives/uptimerobot`;

export const metadata: Metadata = {
  title: 'UptimeRobot 한국형 대안 비교 — 왜 watchdog으로 전환할까?',
  description:
    'UptimeRobot의 영어 UI·카카오톡 미지원 한계를 보완한 한국형 가용성 모니터링 서비스 watchdog과의 기능, 알림 채널, 리소스 감시, 요금 비교 안내입니다.',
  alternates: {
    canonical: '/alternatives/uptimerobot',
  },
  openGraph: {
    title: 'UptimeRobot 한국형 대안 비교 | watchdog',
    description:
      '카카오 알림톡, 100% 한국어 콘솔, 8.2MB Go 서버 리소스 모니터링까지 통합한 UptimeRobot 대안 watchdog을 비교해 보세요.',
    url: PAGE_URL,
    type: 'article',
    locale: 'ko_KR',
    siteName: SITE_NAME,
  },
};

const COMPARE_FAQS = [
  {
    question: 'UptimeRobot 대신 watchdog을 쓰면 어떤 점이 가장 좋은가요?',
    answer:
      'watchdog은 100% 한국어 대시보드와 국내 실무에 필수적인 카카오 알림톡·국내 SMS 알림을 기본 제공하며, HTTP URL 헬스체크뿐만 아니라 8.2MB Go 에이전트를 통한 서버 CPU·메모리·디스크 리소스 모니터링까지 한 곳에서 지원합니다.',
  },
  {
    question: 'UptimeRobot에서 watchdog으로 옮기는 데 얼마나 걸리나요?',
    answer:
      '기존에 감시하던 API 또는 웹사이트 URL과 점검 주기(30초~5분)를 콘솔에서 등록하면 3분 이내에 전환할 수 있으며, Slack·Discord 웹훅 URL도 그대로 재사용할 수 있습니다.',
  },
];

export default function UptimeRobotAlternativePage() {
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: COMPARE_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqSchema).replace(/</g, '\\u003c'),
        }}
      />

      <article className="space-y-14">
        {/* Header */}
        <header className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <Link href="/" className="hover:underline">
              홈
            </Link>
            <span>/</span>
            <span>대안 비교</span>
            <span>/</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              UptimeRobot
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            UptimeRobot 한국형 대안: watchdog 비교 가이드
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
            해외 Uptime 서비스는 영어 인터페이스와 카카오톡 알림 미지원으로 국내 쇼핑몰·스타트업 당직 대응에 한계가 있습니다.
            <strong> watchdog</strong>은 3초 이내 카카오 알림톡 전파와 Go 기반 서버 리소스 통합 관제를 제공합니다.
          </p>
        </header>

        {/* Key Reasons */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="instrument-card p-6 space-y-2">
            <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              카카오 알림톡 · 국내 SMS 지원
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              해외 문자 유실 걱정 없이 국내 카카오 알림톡과 SMS로 장애 발생·복구 상태를 즉각 수신할 수 있습니다.
            </p>
          </div>

          <div className="instrument-card p-6 space-y-2">
            <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              HTTP + 서버 리소스 통합 관제
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              외부 엔드포인트 헬스체크와 함께 Linux/Windows 서버의 CPU, 메모리, 디스크 상태를 한 콘솔에서 확인합니다.
            </p>
          </div>

          <div className="instrument-card p-6 space-y-2">
            <CheckCircle2 size={18} className="text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              다중 리전 오탐 방지
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              서울(ICN)·도쿄(NRT)·프랑크푸르트(FRA) 프로브 교차 검증으로 단일 회선 장애에 의한 가짜 알림을 줄입니다.
            </p>
          </div>
        </section>

        {/* Shared Comparison Table */}
        <LandingCompare />

        {/* Migration FAQ */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {COMPARE_FAQS.map((item) => (
            <div key={item.question} className="instrument-card p-6 space-y-2">
              <h3 className="text-sm sm:text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                {item.question}
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {item.answer}
              </p>
            </div>
          ))}
        </section>

        {/* CTA */}
        <section
          className="instrument-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--bg-surface-elevated)' }}
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              3분 만에 watchdog 무료 플랜으로 시작하세요
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              감시 대상 2개와 Slack/Discord 웹훅 알림은 평생 무료로 제공됩니다.
            </p>
          </div>
          <Link href="/register" className="btn-primary py-2.5 px-5 text-xs shrink-0">
            <span>무료로 전환 시작</span>
            <ArrowRight size={14} />
          </Link>
        </section>
      </article>
    </PublicPageShell>
  );
}

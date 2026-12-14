import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { ArrowRight, Bell, MessageSquare, Zap } from 'lucide-react';
import { PublicPageShell } from '@/components/PublicPageShell';
import { SITE_NAME, SITE_URL } from '@/lib/site-config';

const PAGE_URL = `${SITE_URL}/docs/kakao-alert-setup`;

export const metadata: Metadata = {
  title: '카카오 알림톡 · 슬랙(Slack) 장애 알림 연동 가이드',
  description:
    '서버나 REST API 장애 발생 3초 이내에 담당자 카카오톡 알림톡, 국내 SMS, Slack, Discord로 실시간 경보를 전송하도록 설정하는 방법입니다.',
  alternates: {
    canonical: '/docs/kakao-alert-setup',
  },
  openGraph: {
    title: '카카오 알림톡 · 슬랙 장애 알림 연동 가이드 | watchdog',
    description:
      '이메일보다 빠른 3초 이내 장애 전파: 카카오 알림톡, 국내 SMS, Slack, Discord 멀티채널 알림 설정 가이드.',
    url: PAGE_URL,
    type: 'article',
    locale: 'ko_KR',
    siteName: SITE_NAME,
  },
};

export default function KakaoAlertSetupPage() {
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: '카카오 알림톡 · 슬랙(Slack) 장애 알림 연동 가이드',
    description:
      'watchdog에서 카카오 알림톡, 국내 SMS, Slack, Discord 웹훅을 등록하고 테스트 알림을 발송하는 방법',
    url: PAGE_URL,
    inLanguage: 'ko-KR',
    author: { '@type': 'Organization', name: SITE_NAME },
    publisher: { '@type': 'Organization', name: SITE_NAME },
  };

  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c'),
        }}
      />

      <article className="space-y-10">
        <header className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-500 dark:text-zinc-400">
            <Link href="/" className="hover:underline">
              홈
            </Link>
            <span>/</span>
            <span>문서</span>
            <span>/</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              카카오 알림톡 · 웹훅 연동
            </span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            카카오 알림톡 &amp; 슬랙 장애 알림 연동 가이드
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
            장애 알림을 이메일로만 받으면 대응이 늦어집니다. watchdog은 상태 전이(ONLINE ↔ OFFLINE)가 감지되는 즉시
            <strong> 평균 3초 이내</strong>에 카카오톡 알림톡, 국내 SMS, Slack, Discord 채널로 원인 코드와 지연시간을 동시 발송합니다.
          </p>
        </header>

        {/* Channel Overview */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="instrument-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
              <MessageSquare size={14} />
              <span>KAKAO ALIMTALK / SMS</span>
            </div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              카카오 알림톡 · 국내 SMS
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              솔라피(Solapi) 연동으로 수신 번호만 등록하면 장애 발생·정상 복구 알림톡이 즉시 발송됩니다. (Starter 월 50건 / Business 월 300건)
            </p>
          </div>

          <div className="instrument-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
              <Bell size={14} />
              <span>SLACK INCOMING WEBHOOK</span>
            </div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Slack 팀 채널 연동
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Developer(Free) 플랜부터 무제한 지원합니다. 상태 코드, 응답 속도, 에러 메시지를 색상 배지로 구분해 전송합니다.
            </p>
          </div>

          <div className="instrument-card p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-indigo-600 dark:text-indigo-400">
              <Zap size={14} />
              <span>DISCORD WEBHOOK</span>
            </div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Discord 서버 웹훅
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Discord 채널 설정의 Webhook URL을 붙여넣으면 리치 Embed 포맷으로 실시간 장애와 복구 이력을 받아볼 수 있습니다.
            </p>
          </div>
        </section>

        {/* Step-by-step */}
        <section className="instrument-card p-6 sm:p-8 space-y-6">
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            연동 절차 (3단계)
          </h2>

          <ol className="space-y-4 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed list-decimal list-inside">
            <li>
              <strong className="text-zinc-900 dark:text-zinc-100">콘솔 접속 후 [알림 설정] 열기:</strong>{' '}
              대시보드 상단 우측의 <code>알림 설정</code> 버튼을 클릭해 채널 등록 모달을 엽니다.
            </li>
            <li>
              <strong className="text-zinc-900 dark:text-zinc-100">수신 채널 선택 및 주소 입력:</strong>{' '}
              카카오 알림톡/SMS는 <code>01012345678</code> 형태의 휴대폰 번호를, Slack·Discord는 발급받은 Incoming Webhook URL을 입력합니다.
            </li>
            <li>
              <strong className="text-zinc-900 dark:text-zinc-100">[테스트 발송]으로 즉시 검증:</strong>{' '}
              저장 전 <code>테스트 발송</code> 버튼으로 실제 스마트폰이나 슬랙 채널에 테스트 경보가 도착하는지 바로 확인합니다.
            </li>
          </ol>

          <div className="p-4 rounded-lg bg-zinc-950 text-zinc-200 font-mono text-xs border border-zinc-800 space-y-1">
            <div className="text-amber-400 font-bold">[watchdog 알림] 수신 메시지 예시</div>
            <div>등록하신 &apos;결제 API 게이트웨이&apos; 서비스의 상태가 [장애 발생(OFFLINE)]되었습니다.</div>
            <div>- 상태코드: 502</div>
            <div>- 발생시각: 14:05:12</div>
            <div>- 원인: Bad Gateway (timeout 5s exceeded)</div>
          </div>
        </section>

        {/* CTA */}
        <section
          className="instrument-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--bg-surface-elevated)' }}
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              지금 바로 Slack · 카카오 알림톡 테스트를 해보세요
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
              무료 플랜으로 가입 즉시 Slack·Discord 웹훅을 무제한으로 테스트할 수 있습니다.
            </p>
          </div>
          <Link href="/register" className="btn-primary py-2.5 px-5 text-xs shrink-0">
            <span>무료 계정 만들기</span>
            <ArrowRight size={14} />
          </Link>
        </section>
      </article>
    </PublicPageShell>
  );
}

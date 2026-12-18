import React from 'react';
import Link from 'next/link';
import {
  Check,
  ArrowRight,
  ShieldCheck,
  MessageSquare,
  Globe,
  Cpu,
} from 'lucide-react';
import { CopyCommandButton } from '@/components/CopyCommandButton';
import { LandingCompare } from '@/components/LandingCompare';
import { LandingFaq } from '@/components/LandingFaq';
import { DEFAULT_PLAN_POLICIES, formatKrw, PlanPolicyMap } from '@/lib/plan-policy';

function formatLandingInterval(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60}분`;
  }
  return `${seconds}초`;
}

export function LandingHero({ policies = DEFAULT_PLAN_POLICIES }: { policies?: PlanPolicyMap }) {
  const free = policies.Free;
  const starter = policies.Starter;
  const business = policies.Business;
  const installCmd = 'curl -fsSL https://get.watchdog.co.kr/agent.sh | sh';

  return (
    <div className="space-y-24 sm:space-y-32 pb-24">
      {/* ============================================================
          1. HERO SECTION (Editorial Left-Aligned + Live Terminal Mockup)
      ============================================================ */}
      <section className="pt-6 sm:pt-14 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Value Proposition */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* System Status Pill */}
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md text-xs font-mono border"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)'
              }}>
              <span className="beacon-dot beacon-online" />
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">PROBE CLUSTER: 3 NODES ACTIVE (ICN, NRT, FRA)</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]"
              style={{ color: 'var(--text-primary)' }}>
              장애를 고객보다<br />
              <span className="text-emerald-600 dark:text-emerald-400">3초 먼저</span> 감지합니다.
            </h1>

            {/* Subtext */}
            <p className="text-sm sm:text-base leading-relaxed max-w-xl font-normal text-zinc-600 dark:text-zinc-400">
              전 세계 분산 Go 노드가 밀리초 단위로 API와 웹 가용성을 검증합니다.
              서버 다운 즉시 엔지니어의 스마트폰 카카오 알림톡과 슬랙으로 진단 로그를 전송합니다.
            </p>

            {/* CTA + CLI Install Box */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/register"
                className="btn-primary py-3 px-5 text-sm font-semibold shadow-sm"
              >
                <span>무료로 관제 시작</span>
                <ArrowRight size={15} />
              </Link>

              {/* One-click CLI command box */}
              <CopyCommandButton command={installCmd} />
            </div>

            {/* Engineering Highlights */}
            <div className="pt-6 grid grid-cols-3 gap-4 border-t max-w-lg" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <div className="text-base sm:text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>&lt; 3.0s</div>
                <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">카카오 알림 전파</div>
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>8.2 MB</div>
                <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">Go 싱글 바이너리</div>
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold font-mono" style={{ color: 'var(--text-primary)' }}>Zero-DB</div>
                <div className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">토큰 기반 격리</div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Console + Real KakaoTalk Alert Overlay */}
          <div className="lg:col-span-5 relative">
            {/* Terminal Window (Always Dark Terminal Style) */}
            <div className="terminal-window p-4 sm:p-5 font-mono text-[11px] leading-relaxed text-zinc-300">
              {/* Window Title Bar */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-zinc-800/80">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                </div>
                <span className="text-[10px] text-zinc-400 font-medium">watchdog-node-seoul-01 (Go v1.24)</span>
                <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  ONLINE
                </span>
              </div>

              {/* Terminal Logs */}
              <div className="space-y-1 text-[11px] select-none font-mono">
                <div className="text-zinc-500">[18:34:01] INFO Probe engine initialized (threads: 4)</div>
                <div className="text-zinc-400 flex items-center gap-1.5 flex-wrap">
                  <span className="text-zinc-500">[18:34:05]</span>
                  <span className="text-emerald-400 font-bold">PASS</span>
                  <span>https://api.watchdog.co.kr/auth</span>
                  <span className="text-zinc-500">200 OK (8.2ms)</span>
                </div>
                <div className="text-zinc-400 flex items-center gap-1.5 flex-wrap">
                  <span className="text-zinc-500">[18:34:10]</span>
                  <span className="text-emerald-400 font-bold">PASS</span>
                  <span>https://pay.watchdog.co.kr/v1/health</span>
                  <span className="text-zinc-500">200 OK (14.1ms)</span>
                </div>
                <div className="text-rose-400 font-semibold bg-rose-950/40 px-1.5 py-0.5 rounded border border-rose-800/50 flex items-center gap-1.5 flex-wrap">
                  <span className="text-rose-500">[18:34:15]</span>
                  <span>FAIL</span>
                  <span>https://db.internal.watchdog/check</span>
                  <span className="text-rose-300 font-bold">502 Bad Gateway</span>
                </div>
                <div className="text-amber-300 flex items-center gap-1.5 flex-wrap">
                  <span className="text-zinc-500">[18:34:16]</span>
                  <span className="font-bold text-amber-400">WARN</span>
                  <span>Triggering KakaoTalk webhook (latency: 180ms)...</span>
                </div>
                <div className="text-emerald-400 flex items-center gap-1.5 flex-wrap">
                  <span className="text-zinc-500">[18:34:17]</span>
                  <span className="font-bold text-emerald-400">SENT</span>
                  <span>KakaoTalk AlertTalk delivered to 3 engineers.</span>
                </div>
              </div>
            </div>

            {/* KakaoTalk Real Alert Overlay Card */}
            <div className="mt-4 sm:-mt-8 sm:ml-8 sm:w-[90%] instrument-card p-4 shadow-xl border-l-4 border-l-amber-400 relative z-20">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-[#FEE500] text-black font-black flex items-center justify-center text-[10px] shadow-sm">
                    TALK
                  </div>
                  <div>
                    <h4 className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      [watchdog] 서비스 장애 경보
                    </h4>
                    <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">카카오 알림톡 • 방금 전</span>
                  </div>
                </div>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                  CRITICAL
                </span>
              </div>

              <div className="p-2.5 rounded-md text-[11px] space-y-1.5 font-mono mb-3 border border-zinc-200 dark:border-zinc-800"
                style={{ backgroundColor: 'var(--bg-surface-elevated)' }}>
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">대상 시스템:</span>
                  <span className="font-bold text-zinc-900 dark:text-zinc-100">DB 내부 게이트웨이</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">장애 코드:</span>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">502 Bad Gateway</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-600 dark:text-zinc-400">감시 주기:</span>
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">5초 (Node: Seoul-01)</span>
                </div>
              </div>

              <Link
                href="/login"
                className="btn-secondary w-full py-1.5 text-xs text-center block"
              >
                관제 콘솔에서 즉시 확인하기 →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          2. BENTO GRID ARCHITECTURE (Engineering Principles)
      ============================================================ */}
      <section className="max-w-7xl mx-auto">
        <div className="text-left mb-10 max-w-xl">
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
            01 / ARCHITECTURE
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            개발자를 위한 군더더기 없는 설계
          </h2>
          <p className="text-xs sm:text-sm mt-2 font-normal text-zinc-600 dark:text-zinc-400">
            무거운 에이전트와 불필요한 설정은 배제했습니다. 초경량 싱글 바이너리로 1분 안에 구축합니다.
          </p>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          
          {/* Bento 1: Ultra-lightweight Go Engine (Wide 7-cols) */}
          <div className="md:col-span-7 instrument-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <Cpu size={18} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                  CGO-FREE BINARY
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                메모리 8MB, CPU 점유율 0.05%
              </h3>
              <p className="text-xs leading-relaxed max-w-md font-normal text-zinc-600 dark:text-zinc-400">
                Rust나 Node.js 런타임 없이 독립 실행되는 순수 Go 정적 컴파일 바이너리입니다.
                서버 자원을 갉아먹지 않고 백그라운드 데몬으로 조용히 동작합니다.
              </p>
            </div>

            {/* Micro Benchmark Visual */}
            <div className="mt-6 pt-4 border-t grid grid-cols-3 gap-2 text-left font-mono" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Binary Size</div>
                <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">8.2 MB</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">RAM Usage</div>
                <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">12.4 MB</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400">Startup Time</div>
                <div className="text-sm font-bold text-zinc-900 dark:text-zinc-100">14 ms</div>
              </div>
            </div>
          </div>

          {/* Bento 2: KakaoTalk Multi-Channel Webhook (5-cols) */}
          <div className="md:col-span-5 instrument-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <MessageSquare size={18} className="text-amber-500 dark:text-amber-400" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                  MULTI-CHANNEL
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                카카오 알림톡 & 슬랙 동시 호출
              </h3>
              <p className="text-xs leading-relaxed font-normal text-zinc-600 dark:text-zinc-400">
                이메일 알림은 늦습니다. 당직 엔지니어의 카카오톡과 팀 슬랙 채널로 HTTP 상태 코드와 에러 스택을 직발송합니다.
              </p>
            </div>

            {/* Channels List */}
            <div className="mt-6 pt-4 border-t flex items-center justify-between text-xs font-semibold" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-zinc-800 dark:text-zinc-200">카카오 알림톡</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-zinc-800 dark:text-zinc-200">Slack</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-zinc-800 dark:text-zinc-200">Discord</span>
              </div>
            </div>
          </div>

          {/* Bento 3: Zero-Trust Security (5-cols) */}
          <div className="md:col-span-5 instrument-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <ShieldCheck size={18} className="text-emerald-600 dark:text-emerald-400" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                  ZERO-TRUST
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                DB 접속 권한 제로
              </h3>
              <p className="text-xs leading-relaxed font-normal text-zinc-600 dark:text-zinc-400">
                원격 노드는 데이터베이스 접속 정보를 절대 갖지 않습니다.
                단방향 토큰 인증(HMAC) API를 통해서만 수집 데이터를 전송합니다.
              </p>
            </div>

            <div className="mt-4 text-[11px] font-mono font-semibold text-zinc-500 dark:text-zinc-400">
              SHA-256 Bearer Token Verification
            </div>
          </div>

          {/* Bento 4: Distributed Probing Nodes (Wide 7-cols) */}
          <div className="md:col-span-7 instrument-card p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="p-2 rounded-lg" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <Globe size={18} className="text-cyan-600 dark:text-cyan-400" />
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">
                  MULTI-REGION
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                서울 • 도쿄 • 프랑크푸르트 분산 측정
              </h3>
              <p className="text-xs leading-relaxed max-w-md font-normal text-zinc-600 dark:text-zinc-400">
                특정 IDC 장애로 인한 오탐을 방지하기 위해 복수 리전의 프로브 노드가 교차 검증을 거친 후 경보를 발행합니다.
              </p>
            </div>

            {/* Region Latency Preview */}
            <div className="mt-6 pt-4 border-t grid grid-cols-3 gap-2 font-mono text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between p-2 rounded bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-700 dark:text-zinc-300 font-semibold">ICN (Seoul)</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">4.2ms</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-700 dark:text-zinc-300 font-semibold">NRT (Tokyo)</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">28.1ms</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-zinc-100 dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800">
                <span className="text-zinc-700 dark:text-zinc-300 font-semibold">FRA (Frankfurt)</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">142ms</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ============================================================
          3. PRICING TABLE (Engineering Specification Style)
      ============================================================ */}
      <section className="max-w-7xl mx-auto">
        <div className="text-left mb-10 max-w-xl">
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
            02 / TRANSPARENT PRICING
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            규모에 맞는 합리적인 플랜
          </h2>
          <p className="text-xs sm:text-sm mt-2 font-normal text-zinc-600 dark:text-zinc-400">
            개인 프로젝트부터 엔터프라이즈 인프라까지 숨겨진 비용 없이 투명하게 제공합니다.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Plan 1: Free */}
          <div className="instrument-card p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono font-bold uppercase text-zinc-600 dark:text-zinc-400 mb-1">Developer</div>
              <div className="text-3xl font-bold font-mono mb-4" style={{ color: 'var(--text-primary)' }}>
                0원 <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">/ 평생 무료</span>
              </div>
              <p className="text-xs mb-6 font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                개인 사이트 및 사이드 프로젝트 가용성 모니터링
              </p>

              <ul className="space-y-3.5 text-xs border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    감시 대상 {free.maxTargets}개
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    {formatLandingInterval(free.minIntervalSeconds)} 점검 주기
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    슬랙 &amp; 디스코드 웹훅 (최대 {free.maxAlertChannels}개)
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-4 text-center font-mono text-zinc-400 dark:text-zinc-600 font-bold">—</span>
                  <span className="pricing-feature-disabled" style={{ color: 'var(--pricing-text-muted)' }}>
                    {free.allowKakaoAlert
                      ? `카카오 알림톡 ${free.monthlyKakaoQuota}건 / 월`
                      : '카카오 알림톡 미지원'}
                  </span>
                </li>
              </ul>
            </div>

            <Link href="/register" className="btn-secondary w-full mt-8 text-center text-xs">
              무료로 시작
            </Link>
          </div>

          {/* Plan 2: Starter (Highlighted) */}
          <div className="instrument-card p-6 flex flex-col justify-between relative border-2 border-emerald-500/90 dark:border-emerald-500/80 shadow-md">
            <div className="absolute -top-3 right-6 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500 text-black">
              MOST POPULAR
            </div>
            <div>
              <div className="text-xs font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400 mb-1">Starter Team</div>
              <div className="text-3xl font-bold font-mono mb-4" style={{ color: 'var(--text-primary)' }}>
                {formatKrw(starter.monthlyPriceKrw)}{' '}
                <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">/ 월 (VAT 포함)</span>
              </div>
              <p className="text-xs mb-6 font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                실제 서비스 운영 중인 스타트업 및 소규모 팀
              </p>

              <ul className="space-y-3.5 text-xs border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    감시 대상 {starter.maxTargets}개
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    {formatLandingInterval(starter.minIntervalSeconds)} 고속 점검 주기
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    {starter.allowKakaoAlert
                      ? `카카오 알림톡 ${starter.monthlyKakaoQuota}건 / 월`
                      : '카카오 알림톡 미지원'}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    슬랙 &amp; 디스코드 무제한 (최대 {starter.maxAlertChannels}개)
                  </span>
                </li>
              </ul>
            </div>

            <Link href="/register" className="btn-primary w-full mt-8 text-center text-xs bg-emerald-500 hover:bg-emerald-400 text-black">
              스타터 시작하기
            </Link>
          </div>

          {/* Plan 3: Pro */}
          <div className="instrument-card p-6 flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono font-bold uppercase text-zinc-600 dark:text-zinc-400 mb-1">Business</div>
              <div className="text-3xl font-bold font-mono mb-4" style={{ color: 'var(--text-primary)' }}>
                {formatKrw(business.monthlyPriceKrw)}{' '}
                <span className="text-xs font-normal text-zinc-600 dark:text-zinc-400">/ 월 (VAT 포함)</span>
              </div>
              <p className="text-xs mb-6 font-medium text-zinc-600 dark:text-zinc-400 leading-relaxed">
                중단 없는 가용성이 필수적인 프로덕션 비즈니스
              </p>

              <ul className="space-y-3.5 text-xs border-t pt-5" style={{ borderColor: 'var(--border-subtle)' }}>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    감시 대상 {business.maxTargets}개
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    {formatLandingInterval(business.minIntervalSeconds)} 초고속 실시간 점검
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    {business.allowKakaoAlert
                      ? `카카오 알림톡 ${business.monthlyKakaoQuota}건 / 월`
                      : '카카오 알림톡 미지원'}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0 font-bold" />
                  <span className="pricing-feature-text" style={{ color: 'var(--pricing-text)' }}>
                    24/7 우선 기술 지원 (수신처 {business.maxAlertChannels}개)
                  </span>
                </li>
              </ul>
            </div>

            <Link href="/register" className="btn-secondary w-full mt-8 text-center text-xs">
              프로페셔널 시작
            </Link>
          </div>
        </div>
      </section>

      {/* ============================================================
          4. COMPARISON TABLE (GEO Entity & Alternative Benchmark)
      ============================================================ */}
      <LandingCompare />

      {/* ============================================================
          5. ANSWER-FIRST FAQ SECTION (AEO Structured Q&A)
      ============================================================ */}
      <LandingFaq />

      {/* ============================================================
          6. TERMINAL ACTION FOOTER (Engineers First)
      ============================================================ */}
      <section className="max-w-4xl mx-auto">
        <div className="instrument-card p-8 sm:p-12 text-center relative overflow-hidden"
          style={{ backgroundColor: 'var(--bg-surface-elevated)' }}>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3" style={{ color: 'var(--text-primary)' }}>
            침묵하는 장애를 끝내세요.
          </h2>
          <p className="text-xs sm:text-sm max-w-md mx-auto mb-8 font-normal text-zinc-600 dark:text-zinc-400">
            3분 만에 설치하고, 서버 다운 시 가장 먼저 스마트폰으로 알림을 수신하세요.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/register" className="btn-primary py-3 px-6 text-sm font-semibold">
              지금 무료로 계정 생성
            </Link>
            <Link href="/login" className="btn-secondary py-3 px-6 text-sm font-medium">
              기존 계정 로그인
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

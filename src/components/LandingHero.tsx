'use client';

import React from 'react';
import Link from 'next/link';
import { MessageSquare, Globe, ShieldCheck, Zap, CheckCircle2, XCircle } from 'lucide-react';

export function LandingHero() {
  return (
    <div className="space-y-20 pb-20">
      {/* ===================== 1. HERO SECTION ===================== */}
      <section className="text-center pt-10 sm:pt-16 pb-4 max-w-4xl mx-auto space-y-6 animate-fade-in-up">
        {/* Badge — subtle float, no bounce */}
        <div
          className="badge-float inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold shadow-sm border"
          style={{
            background: 'rgba(14, 165, 233, 0.08)',
            color: 'var(--text-sub)',
            borderColor: 'rgba(14, 165, 233, 0.2)',
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
          한국형 분산 가용성 관제 SaaS 플랫폼
        </div>

        <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight" style={{ color: 'var(--text-main)' }}>
          장애 발생 시{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-500 to-blue-500">
            3초 만에 알림톡
          </span>{' '}
          전송
        </h1>

        <p className="text-base sm:text-lg font-semibold max-w-2xl mx-auto leading-relaxed" style={{ color: 'var(--text-sub)' }}>
          이력 차트보다 빠른 장애 알림이 핵심입니다. 전 세계 분산 Go 수집 노드로 API와 웹사이트를 실시간 감시하고,
          장애 발생 시 카카오톡과 슬랙으로 즉시 알림을 받으세요.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <Link
            href="/register"
            className="px-8 py-3.5 rounded-xl text-sm font-black text-white bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 hover:scale-[1.02]"
          >
            <Zap size={16} />
            무료로 3초 만에 시작하기
          </Link>
          <Link
            href="/login"
            className="px-8 py-3.5 rounded-xl text-sm font-black flex items-center justify-center gap-2 border transition-all hover:bg-slate-100 dark:hover:bg-white/5"
            style={{ color: 'var(--text-main)', borderColor: 'var(--card-border)' }}
          >
            기존 계정 로그인
          </Link>
        </div>

        {/* Trust indicators */}
        <div className="pt-4 flex flex-wrap items-center justify-center gap-5 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            99.99% 가용성 보장
          </span>
          <span className="w-px h-3 bg-current opacity-30" />
          <span>카카오 알림톡 &amp; 슬랙 100% 연동</span>
          <span className="w-px h-3 bg-current opacity-30" />
          <span>신용카드 없이 시작</span>
        </div>
      </section>

      {/* ===================== 2. LIVE PREVIEW CARDS ===================== */}
      <section className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-[11px] font-black uppercase tracking-widest text-cyan-600 dark:text-cyan-400 mb-1">
            LIVE PREVIEW
          </p>
          <h2 className="font-heading text-2xl font-black" style={{ color: 'var(--text-main)' }}>
            전문가를 위해 설계된 실시간 Uptime 카드
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Sample Online Card */}
          <div className="theme-card p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="min-w-0">
                <h3 className="font-heading text-base font-black truncate" style={{ color: 'var(--text-main)' }}>
                  결제 게이트웨이 API
                </h3>
                <span className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400 truncate block">
                  https://api.payment.watchdog.co.kr/health
                </span>
              </div>
              <span className="ml-3 shrink-0 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                ONLINE
              </span>
            </div>
            <div className="space-y-2 text-xs border-t pt-4" style={{ borderColor: 'var(--card-border)', color: 'var(--text-sub)' }}>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 font-semibold"><Zap size={12} /> 응답 속도</span>
                <span className="font-mono font-black text-sm" style={{ color: 'var(--text-main)' }}>12ms</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold">응답 코드</span>
                <span className="font-mono font-black text-sm" style={{ color: 'var(--text-main)' }}>200 OK</span>
              </div>
              <div className="pt-2">
                <p className="text-[11px] font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>최근 10회 점검 이력</p>
                <div className="flex gap-1.5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div key={i} className="history-dot success" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sample Recovered Card */}
          <div className="theme-card p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="min-w-0">
                <h3 className="font-heading text-base font-black truncate" style={{ color: 'var(--text-main)' }}>
                  메인 쇼핑몰 프론트엔드
                </h3>
                <span className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400 truncate block">
                  https://store.watchdog.co.kr
                </span>
              </div>
              <span className="ml-3 shrink-0 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                ONLINE
              </span>
            </div>
            <div className="space-y-2 text-xs border-t pt-4" style={{ borderColor: 'var(--card-border)', color: 'var(--text-sub)' }}>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1.5 font-semibold"><Zap size={12} /> 응답 속도</span>
                <span className="font-mono font-black text-sm" style={{ color: 'var(--text-main)' }}>45ms</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-semibold">응답 코드</span>
                <span className="font-mono font-black text-sm" style={{ color: 'var(--text-main)' }}>200 OK</span>
              </div>
              <div className="pt-2">
                <p className="text-[11px] font-semibold mb-2" style={{ color: 'var(--text-muted)' }}>최근 10회 점검 이력</p>
                <div className="flex gap-1.5">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="history-dot success" />
                  ))}
                  <div className="history-dot fail" title="장애 감지 및 알림톡 발송" />
                  <div className="history-dot success" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== 3. FEATURES ===================== */}
      <section className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-[11px] font-black uppercase tracking-widest text-cyan-600 dark:text-cyan-400 mb-1">
            WHY WATCHDOG-HQ
          </p>
          <h2 className="font-heading text-3xl font-black" style={{ color: 'var(--text-main)' }}>
            왜 전문가들이 watchdog-hq를 선택할까요?
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: <MessageSquare size={22} />,
              color: 'from-cyan-500 to-blue-500',
              bg: 'bg-cyan-50 dark:bg-cyan-500/10',
              title: '3초 알림톡 & 슬랙 직발송',
              desc: '장애 발생 순간 3초 만에 담당자 카카오 알림톡과 슬랙 채널로 장애 원인 및 응답 코드가 전달됩니다.',
            },
            {
              icon: <Globe size={22} />,
              color: 'from-violet-500 to-purple-600',
              bg: 'bg-violet-50 dark:bg-violet-500/10',
              title: '분산 Go 헬스체크 엔진',
              desc: '초경량 Go 언어로 구축된 독립 수집 노드가 전 세계 분산 위치에서 초당 미세밀리초 단위 가용성을 정밀 측정합니다.',
            },
            {
              icon: <ShieldCheck size={22} />,
              color: 'from-emerald-500 to-teal-600',
              bg: 'bg-emerald-50 dark:bg-emerald-500/10',
              title: 'Zero Trust 보안 아키텍처',
              desc: '외부 VPS 수집 노드는 DB 접속 정보를 모른 채 토큰 인증 API만 통과하여 동작하므로 DB 유출 위험이 제로입니다.',
            },
          ].map((item) => (
            <div key={item.title} className="theme-card p-6 space-y-4 group">
              <div className={`w-11 h-11 rounded-xl ${item.bg} flex items-center justify-center`}>
                <span className={`text-transparent bg-clip-text bg-gradient-to-br ${item.color} [&>svg]:fill-none`}
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <span className={`text-cyan-600 dark:text-cyan-400 ${item.color.includes('violet') ? 'text-violet-600 dark:text-violet-400' : ''} ${item.color.includes('emerald') ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                    {item.icon}
                  </span>
                </span>
              </div>
              <h3 className="font-heading text-base font-black" style={{ color: 'var(--text-main)' }}>
                {item.title}
              </h3>
              <p className="text-xs leading-relaxed font-semibold" style={{ color: 'var(--text-sub)' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ===================== 4. PRICING ===================== */}
      <section className="max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-[11px] font-black uppercase tracking-widest text-cyan-600 dark:text-cyan-400 mb-1">
            PRICING PLANS
          </p>
          <h2 className="font-heading text-3xl font-black" style={{ color: 'var(--text-main)' }}>
            합리적인 요금제로 관제를 시작하세요
          </h2>
        </div>

        {/* Pricing Grid — lg:3cols to prevent tablet overflow */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Free */}
          <div className="theme-card p-6 flex flex-col justify-between min-h-[360px]">
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                FREE PLAN
              </span>
              <div className="font-heading text-4xl font-black mt-2 mb-1" style={{ color: 'var(--text-main)' }}>
                $0
                <span className="text-sm font-semibold ml-1" style={{ color: 'var(--text-muted)' }}>/ 월</span>
              </div>
              <ul className="space-y-2.5 text-xs font-semibold border-t mt-5 pt-5" style={{ borderColor: 'var(--card-border)', color: 'var(--text-sub)' }}>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 감시 대상 2개</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 5분 주기 헬스체크</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 슬랙 / 디스코드 웹훅</li>
                <li className="flex items-center gap-2 opacity-50"><XCircle size={14} className="shrink-0" /> 카카오 알림톡 미포함</li>
              </ul>
            </div>
            <Link
              href="/register"
              className="mt-6 w-full py-2.5 rounded-xl text-xs font-black text-center border transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
              style={{ color: 'var(--text-main)', borderColor: 'var(--card-border)' }}
            >
              무료로 시작하기
            </Link>
          </div>

          {/* Starter (Popular) — scale only on lg */}
          <div className="theme-card p-6 flex flex-col justify-between min-h-[360px] relative border-2 border-cyan-500 dark:border-cyan-400 lg:scale-105 lg:-my-2">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-cyan-600 text-white text-[10px] font-black uppercase tracking-wider shadow">
              MOST POPULAR
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest text-cyan-700 dark:text-cyan-400">
                STARTER PLAN
              </span>
              <div className="font-heading text-4xl font-black mt-2 mb-1" style={{ color: 'var(--text-main)' }}>
                $5
                <span className="text-sm font-semibold ml-1" style={{ color: 'var(--text-muted)' }}>/ 월</span>
              </div>
              <ul className="space-y-2.5 text-xs font-semibold border-t mt-5 pt-5" style={{ borderColor: 'var(--card-border)', color: 'var(--text-sub)' }}>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 감시 대상 10개</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 1분 주기 헬스체크</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 카카오 알림톡 50건 / 월</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 슬랙 &amp; 디스코드 웹훅</li>
              </ul>
            </div>
            <Link
              href="/register"
              className="mt-6 w-full py-2.5 rounded-xl text-xs font-black text-center text-white bg-cyan-600 hover:bg-cyan-700 transition-colors shadow-md"
            >
              스타터 시작하기
            </Link>
          </div>

          {/* Professional */}
          <div className="theme-card p-6 flex flex-col justify-between min-h-[360px]">
            <div>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                PROFESSIONAL
              </span>
              <div className="font-heading text-4xl font-black mt-2 mb-1" style={{ color: 'var(--text-main)' }}>
                $20
                <span className="text-sm font-semibold ml-1" style={{ color: 'var(--text-muted)' }}>/ 월</span>
              </div>
              <ul className="space-y-2.5 text-xs font-semibold border-t mt-5 pt-5" style={{ borderColor: 'var(--card-border)', color: 'var(--text-sub)' }}>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 감시 대상 50개</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 30초 초고속 헬스체크</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 카카오 알림톡 300건 / 월</li>
                <li className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /> 우선적 기술 지원 (24/7)</li>
              </ul>
            </div>
            <Link
              href="/register"
              className="mt-6 w-full py-2.5 rounded-xl text-xs font-black text-center border transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
              style={{ color: 'var(--text-main)', borderColor: 'var(--card-border)' }}
            >
              프로페셔널 시작하기
            </Link>
          </div>
        </div>
      </section>

      {/* ===================== 5. BOTTOM CTA ===================== */}
      <section className="max-w-4xl mx-auto text-center rounded-3xl overflow-hidden relative p-10 sm:p-14"
        style={{ background: 'linear-gradient(135deg, #0891b2 0%, #1d4ed8 100%)' }}>
        {/* Subtle mesh overlay */}
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 80%, #fff 0%, transparent 50%), radial-gradient(circle at 80% 20%, #fff 0%, transparent 50%)' }}
        />
        <div className="relative">
          <h2 className="font-heading text-3xl sm:text-4xl font-black text-white mb-3">
            지금 3초 만에 관제를 시작하세요
          </h2>
          <p className="text-sm font-semibold text-white/80 mb-8 max-w-xl mx-auto">
            서버와 API가 예고 없이 다운되는 순간을 방치하지 마세요.<br />
            watchdog-hq가 가장 빠른 알림으로 서비스를 지켜드립니다.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-sm font-black text-slate-900 bg-white hover:bg-slate-50 transition-all shadow-xl hover:scale-105"
          >
            <Zap size={16} />
            무료 회원가입 후 시작하기
          </Link>
        </div>
      </section>
    </div>
  );
}

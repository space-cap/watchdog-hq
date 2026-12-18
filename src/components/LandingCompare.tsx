import React from 'react';
import { Check, Minus } from 'lucide-react';

const COMPARISON_ROWS = [
  {
    feature: '카카오 알림톡 · 국내 SMS',
    watchdog: '기본 지원 (월 50~300건)',
    uptimerobot: '미지원',
    betterstack: '미지원 (해외 SMS 유료)',
    watchdogHighlight: true,
  },
  {
    feature: '100% 한국어 콘솔 및 알림',
    watchdog: '기본 지원',
    uptimerobot: '영어 중심',
    betterstack: '영어 전용',
    watchdogHighlight: true,
  },
  {
    feature: '최소 점검 주기',
    watchdog: '30초 (Business) / 1분 (Starter)',
    uptimerobot: '1분 (유료) / 5분 (무료)',
    betterstack: '30초 (유료) / 3분 (무료)',
    watchdogHighlight: false,
  },
  {
    feature: '서버 리소스(CPU/RAM/Disk) 통합',
    watchdog: '8.2MB Go 싱글 바이너리 포함',
    uptimerobot: 'HTTP/Ping 위주',
    betterstack: '별도 로그/메트릭 에이전트',
    watchdogHighlight: true,
  },
  {
    feature: '시작 요금 (월간)',
    watchdog: '0원 무료 / Starter 6,900원 / Business 27,000원',
    uptimerobot: '$0 무료 / Solo $7~',
    betterstack: '$0 무료 / Responder $29~',
    watchdogHighlight: false,
  },
];

export function LandingCompare() {
  return (
    <section className="max-w-7xl mx-auto" aria-labelledby="comparison-heading">
      <div className="text-left mb-10 max-w-2xl">
        <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
          03 / COMPARISON
        </div>
        <h2
          id="comparison-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          왜 한국 팀은 watchdog을 선택할까요?
        </h2>
        <p className="text-xs sm:text-sm mt-2 font-normal text-zinc-600 dark:text-zinc-400 leading-relaxed">
          watchdog은 Go 기반 초경량 에이전트와 다중 리전 프로브(서울·도쿄·프랑크푸르트)로
          API 가용성과 서버 리소스를 통합 관제하며, 장애 즉시 국내 실무 환경에 맞는 카카오톡 알림톡으로 전파합니다.
        </p>
      </div>

      <div className="instrument-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr
                className="border-b font-mono text-xs"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-elevated)',
                }}
              >
                <th className="py-3.5 px-5 font-bold text-zinc-600 dark:text-zinc-400">
                  비교 항목
                </th>
                <th className="py-3.5 px-5 font-bold text-emerald-700 dark:text-emerald-400">
                  watchdog
                </th>
                <th className="py-3.5 px-5 font-semibold text-zinc-600 dark:text-zinc-400">
                  UptimeRobot
                </th>
                <th className="py-3.5 px-5 font-semibold text-zinc-600 dark:text-zinc-400">
                  BetterStack
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200/70 dark:divide-zinc-800/80">
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.feature} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors">
                  <td
                    className="py-3.5 px-5 font-semibold whitespace-nowrap"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {row.feature}
                  </td>
                  <td className="py-3.5 px-5 font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Check size={14} className="shrink-0" />
                      <span>{row.watchdog}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {row.uptimerobot.startsWith('미지원') && <Minus size={13} className="shrink-0 text-zinc-400" />}
                      <span>{row.uptimerobot}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {row.betterstack.startsWith('미지원') && <Minus size={13} className="shrink-0 text-zinc-400" />}
                      <span>{row.betterstack}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

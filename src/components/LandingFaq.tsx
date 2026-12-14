import React from 'react';
import { LANDING_FAQS } from '@/data/faq';

export function LandingFaq() {
  return (
    <section className="max-w-7xl mx-auto" aria-labelledby="faq-heading">
      <div className="text-left mb-10 max-w-2xl">
        <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">
          04 / FAQ
        </div>
        <h2
          id="faq-heading"
          className="text-2xl sm:text-3xl font-bold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          자주 묻는 질문
        </h2>
        <p className="text-xs sm:text-sm mt-2 font-normal text-zinc-600 dark:text-zinc-400">
          watchdog 도입 전 아키텍처, 카카오 알림톡, 보안 및 요금제에 대해 가장 자주 묻는 핵심 질문입니다.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {LANDING_FAQS.map((item) => (
          <article key={item.question} className="instrument-card p-6 space-y-2.5">
            <h3
              className="text-sm sm:text-base font-bold leading-snug"
              style={{ color: 'var(--text-primary)' }}
            >
              {item.question}
            </h3>
            <p className="text-xs sm:text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 font-normal">
              {item.answer}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

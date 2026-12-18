'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';

function BillingFailContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get('code') || 'PAYMENT_CANCELED';
  const message =
    searchParams.get('message') || '결제가 취소되었거나 정상적으로 완료되지 않았습니다.';
  const orderId = searchParams.get('orderId') || '';

  return (
    <div className="min-h-screen flex flex-col">
      <header className="precision-nav">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <BrandLogo size="sm" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="instrument-card w-full max-w-lg p-7 space-y-6 text-center">
          <AlertTriangle size={38} className="mx-auto text-amber-500" />
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
              PAYMENT NOT COMPLETED
            </div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              결제가 완료되지 않았습니다
            </h1>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{message}</p>
          </div>

          <div
            className="rounded-lg border p-3 text-[11px] font-mono text-left space-y-1 text-zinc-500"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface-elevated)',
            }}
          >
            <div>오류 코드: {code}</div>
            {orderId && <div>주문번호: {orderId}</div>}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Link href="/pricing" className="btn-primary flex-1 justify-center text-xs">
              <ArrowLeft size={14} />
              <span>요금제 페이지로 다시 이동</span>
            </Link>
            <Link href="/" className="btn-secondary flex-1 justify-center text-xs">
              대시보드로 이동
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function BillingFailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs font-mono text-zinc-500">
          안내 화면을 불러오는 중...
        </div>
      }
    >
      <BillingFailContent />
    </Suspense>
  );
}

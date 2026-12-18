'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, AlertTriangle, Loader2, ArrowRight, Receipt } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { formatKrw } from '@/lib/plan-policy';

interface ConfirmResult {
  orderId: string;
  orderName: string;
  planKey: string;
  durationMonths: number;
  amount: number;
  method: string;
  receiptUrl: string | null;
  approvedAt: string | null;
  expiresAt: string | null;
}

function BillingSuccessContent() {
  const searchParams = useSearchParams();
  const paymentKey = searchParams.get('paymentKey') || '';
  const orderId = searchParams.get('orderId') || '';
  const rawAmount = searchParams.get('amount') || '';
  const parsedAmount = Number(rawAmount);
  const hasValidParams = Boolean(
    paymentKey && orderId && Number.isInteger(parsedAmount) && parsedAmount > 0
  );
  const hasTriggeredRef = useRef(false);

  const [state, setState] = useState<'loading' | 'success' | 'error'>(
    hasValidParams ? 'loading' : 'error'
  );
  const [result, setResult] = useState<ConfirmResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>(
    hasValidParams ? '' : '유효하지 않은 결제 완료 정보입니다.'
  );

  useEffect(() => {
    if (!hasValidParams || hasTriggeredRef.current) return;
    hasTriggeredRef.current = true;

    (async () => {
      try {
        const res = await fetch('/api/billing/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ paymentKey, orderId, amount: parsedAmount }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || '결제 승인 검증에 실패했습니다.');
        }
        setResult(data);
        setState('success');
      } catch (err) {
        setErrorMessage((err as Error).message);
        setState('error');
      }
    })();
  }, [hasValidParams, paymentKey, orderId, parsedAmount]);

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
        <div className="instrument-card w-full max-w-lg p-7 space-y-6">
          {state === 'loading' && (
            <div className="py-10 text-center space-y-3">
              <Loader2 size={32} className="mx-auto animate-spin text-emerald-500" />
              <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                결제 승인을 확인하고 있습니다...
              </h1>
              <p className="text-xs text-zinc-500">
                토스페이먼츠 승인 완료 및 요금제 반영 중이니 잠시만 기다려 주세요.
              </p>
            </div>
          )}

          {state === 'success' && result && (
            <>
              <div className="text-center space-y-2">
                <CheckCircle2 size={38} className="mx-auto text-emerald-500" />
                <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                  PAYMENT CONFIRMED
                </div>
                <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  요금제 업그레이드가 완료되었습니다
                </h1>
                <p className="text-xs text-zinc-600 dark:text-zinc-400">
                  즉시 확장된 감시 대상 한도와 알림 기능을 이용하실 수 있습니다.
                </p>
              </div>

              <div
                className="rounded-lg border p-4 space-y-2 text-xs font-mono"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-elevated)',
                }}
              >
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">주문번호</span>
                  <span className="font-semibold text-right break-all">{result.orderId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">이용 상품</span>
                  <span className="font-semibold text-right">{result.orderName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">결제 금액</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {formatKrw(result.amount)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">결제 수단</span>
                  <span>{result.method}</span>
                </div>
                {result.expiresAt && (
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-500">이용 만료일</span>
                    <span className="font-semibold">
                      {new Date(result.expiresAt).toLocaleDateString('ko-KR')}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {result.receiptUrl && (
                  <a
                    href={result.receiptUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary flex-1 justify-center text-xs"
                  >
                    <Receipt size={14} />
                    <span>매출전표 확인</span>
                  </a>
                )}
                <Link href="/" className="btn-primary flex-1 justify-center text-xs">
                  <span>대시보드로 이동</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </>
          )}

          {state === 'error' && (
            <>
              <div className="text-center space-y-2">
                <AlertTriangle size={38} className="mx-auto text-rose-500" />
                <div className="text-[11px] font-mono font-bold uppercase tracking-widest text-rose-600 dark:text-rose-400">
                  PAYMENT VERIFICATION FAILED
                </div>
                <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  결제 승인 확인에 실패했습니다
                </h1>
                <p className="text-xs text-rose-600 dark:text-rose-400 font-mono break-all">
                  {errorMessage}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link href="/pricing" className="btn-primary flex-1 justify-center text-xs">
                  요금제 페이지로 돌아가기
                </Link>
                <Link href="/settings" className="btn-secondary flex-1 justify-center text-xs">
                  마이페이지 확인
                </Link>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function BillingSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-xs font-mono text-zinc-500">
          결제 확인 화면을 불러오는 중...
        </div>
      }
    >
      <BillingSuccessContent />
    </Suspense>
  );
}

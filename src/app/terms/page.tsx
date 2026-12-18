import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { BUSINESS_INFO, SITE_NAME, SUPPORT_EMAIL } from '@/lib/site-config';

export const metadata: Metadata = {
  title: '이용약관 — watchdog',
  description: 'watchdog 실시간 API 및 서비스 가용성 관제 플랫폼의 서비스 이용약관입니다.',
  alternates: {
    canonical: '/terms',
  },
};

export default function TermsPage() {
  return (
    <PublicPageShell>
      <article className="space-y-8">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            TERMS OF SERVICE
          </div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {SITE_NAME} 서비스 이용약관
          </h1>
          <p className="text-xs font-mono text-zinc-500">시행일: 2026년 12월 17일</p>
        </header>

        <div className="space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              제1조 (목적)
            </h2>
            <p>
              본 약관은 {SITE_NAME}(이하 &ldquo;서비스&rdquo;)가 제공하는 웹사이트 및 API 가용성 모니터링,
              장애 감지 알림(Slack, Discord, 카카오 알림톡/SMS 등) 및 관련 부가 기능의 이용 조건과
              절차, 회사와 회원 간의 권리·의무를 규정함을 목적으로 합니다.
            </p>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              제2조 (계정 및 이용 자격)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>회원은 정확한 이메일 정보로 가입해야 하며, 계정 보안 유지 책임은 회원 본인에게 있습니다.</li>
              <li>타인의 계정을 도용하거나 허위 정보를 입력한 경우 사전 통보 없이 이용이 제한될 수 있습니다.</li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              제3조 (감시 대상 등록 및 금지 행위)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                회원은 본인이 소유하거나 정당한 모니터링 권한을 가진 도메인·URL·API 엔드포인트만 등록해야 합니다.
              </li>
              <li>
                타인의 서비스에 과도한 트래픽을 유발하거나 DDoS·무단 취약점 스캔·부하 테스트 용도로
                서비스를 악용하는 행위는 엄격히 금지되며, 적발 시 즉시 계정 이용이 정지(`suspended`)됩니다.
              </li>
              <li>
                요금제(Free, Starter, Business)에 따라 등록 가능한 감시 대상 수, 최소 점검 주기,
                알림 수신처 개수 및 월간 알림 발송 한도가 차등 적용됩니다.
              </li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              제4조 (서비스 제공 및 면책)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                서비스는 안정적인 실시간 헬스체크와 알림 발송을 위해 노력하나, 외부 네트워크 장애,
                통신사·메신저(Slack, Discord, 카카오 등) API 장애 또는 클라우드 인프라 불가항력으로 인한
                알림 지연·누락에 대해서는 책임을 지지 않습니다.
              </li>
              <li>
                점검 로그 및 통계 데이터는 운영 정책에 따라 일정 기간(예: 최근 3개월) 보관 후 자동 정리될 수 있습니다.
              </li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              제5조 (유료 이용권 결제, 이용 기간 및 환불 규정)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                유료 요금제(Starter, Business)는 1개월(30일) 또는 12개월(365일) 기간제 단건 결제로 제공되며,
                이용 기간 만료 후 회원의 동의 없이 자동으로 정기 청구되지 않습니다.
              </li>
              <li>
                동일한 유료 요금제의 기간을 연장 결제할 경우 기존 잔여 만료일에 결제 기간이 누적 가산되며,
                이용 기간이 만료되면 계정은 자동으로 Free 플랜 한도로 전환됩니다.
              </li>
              <li>
                <strong>청약철회 및 환불:</strong> 결제일로부터 7일 이내에 유료 기능(유료 플랜 한도 내 감시 대상
                추가, SMS/알림톡 발송 등)을 사용하지 않은 경우 전액 환불(결제 취소)이 가능합니다.
                이미 유료 서비스를 개시한 이후에는 관계 법령 및 이용 일수(또는 발송된 유료 알림 건수)에 따른
                공정 기준을 적용하여 환불 여부를 안내하며, 환불 및 결제 문의는{' '}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-mono">
                  {SUPPORT_EMAIL}
                </a>
                로 접수할 수 있습니다.
              </li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              제6조 (계정 해지 및 문의)
            </h2>
            <p>
              회원은 언제든지{' '}
              <Link href="/settings" className="underline font-semibold text-emerald-600 dark:text-emerald-400">
                마이페이지(/settings)
              </Link>
              에서 직접 회원 탈퇴를 진행할 수 있으며, 탈퇴 즉시 관련 감시 대상·알림 채널·이력이 삭제됩니다.
              이용약관 관련 문의는{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-mono">
                {SUPPORT_EMAIL}
              </a>
              {BUSINESS_INFO.supportPhone ? ` 또는 고객센터(${BUSINESS_INFO.supportPhone})` : ''}
              으로 연락해 주세요.
            </p>
            {BUSINESS_INFO.companyName && (
              <p className="text-xs text-zinc-500 pt-1">
                운영 사업자: {BUSINESS_INFO.companyName}
                {BUSINESS_INFO.businessRegNo ? ` (사업자등록번호: ${BUSINESS_INFO.businessRegNo})` : ''}
              </p>
            )}
          </section>
        </div>
      </article>
    </PublicPageShell>
  );
}

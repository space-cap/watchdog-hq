import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicPageShell } from '@/components/PublicPageShell';
import { BUSINESS_INFO, SITE_NAME, SUPPORT_EMAIL } from '@/lib/site-config';

export const metadata: Metadata = {
  title: '개인정보처리방침 — watchdog',
  description: 'watchdog 서비스가 수집하는 개인정보 항목, 이용 목적, 보관 기간 및 파기 절차 안내입니다.',
  alternates: {
    canonical: '/privacy',
  },
};

export default function PrivacyPage() {
  return (
    <PublicPageShell>
      <article className="space-y-8">
        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            PRIVACY POLICY
          </div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {SITE_NAME} 개인정보처리방침
          </h1>
          <p className="text-xs font-mono text-zinc-500">시행일: 2026년 12월 17일</p>
        </header>

        <div className="space-y-6 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              1. 수집하는 개인정보 항목 및 수집 방법
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong>회원가입 및 로그인:</strong> 이메일 주소, 이름(닉네임), 비밀번호(일방향 bcrypt 해시 암호화 보관)
              </li>
              <li>
                <strong>소셜 로그인(OAuth) 시:</strong> Google 또는 GitHub 계정의 이메일, 표시 이름
              </li>
              <li>
                <strong>알림 수신처 설정 시(선택):</strong> Slack/Discord 웹훅 URL, 알림톡/SMS 수신 휴대폰 번호
              </li>
              <li>
                <strong>서비스 이용 과정:</strong> 등록된 모니터링 URL 및 헬스체크 결과 로그, 운영 보안 접속 기록
              </li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              2. 개인정보의 이용 목적
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>회원 식별, 로그인 인증, 부정 이용 방지 및 요금제 한도 관리</li>
              <li>등록된 서비스 URL의 주기적 헬스체크 및 장애·복구 알림 발송</li>
              <li>서비스 안정성 개선, 오류 진단 및 고객 문의 대응</li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              3. 개인정보의 보유 및 파기
            </h2>
            <p>
              회원의 개인정보는 원칙적으로 회원 탈퇴 시 지체 없이 파기합니다. 회원이{' '}
              <Link href="/settings" className="underline font-semibold text-emerald-600 dark:text-emerald-400">
                마이페이지(/settings)
              </Link>
              에서 탈퇴를 완료하면 계정 정보와 함께 등록된 감시 대상, 점검 로그, 알림 수신처 및 발송 이력이
              데이터베이스에서 즉시 삭제됩니다. (단, 관계 법령상 보존 의무가 있는 경우 해당 기간 동안 보관)
            </p>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              4. 개인정보 처리 위탁 및 외부 연동
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>웹 애플리케이션 호스팅 및 런타임: Vercel Inc.</li>
              <li>데이터베이스 및 헬스체크 노드 인프라: Oracle Cloud Infrastructure(OCI)</li>
              <li>알림 메시지 전송(회원이 수신처 등록 시): Slack, Discord, 주식회사 솔라피(Solapi)</li>
            </ul>
          </section>

          <section className="instrument-card p-6 space-y-2">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              5. 이용자의 권리 및 개인정보보호책임자
            </h2>
            <p>
              이용자는 언제든지 자신의 개인정보를 조회·수정하거나 회원 탈퇴를 통해 삭제를 요청할 수 있습니다.
              개인정보 관련 문의, 열람·정정·삭제 요청 및 불만 처리는 아래 개인정보보호책임자 또는 고객문의
              채널로 연락해 주시기 바랍니다.
            </p>
            <ul className="list-disc pl-5 space-y-1 pt-1">
              {BUSINESS_INFO.companyName && (
                <li>운영 주체: {BUSINESS_INFO.companyName}</li>
              )}
              <li>
                개인정보보호책임자:{' '}
                {BUSINESS_INFO.privacyOfficerName || `${SITE_NAME} 개인정보보호 담당자`}
              </li>
              <li>
                이메일:{' '}
                <a href={`mailto:${BUSINESS_INFO.privacyOfficerContact}`} className="underline font-mono">
                  {BUSINESS_INFO.privacyOfficerContact}
                </a>
                {BUSINESS_INFO.privacyOfficerContact !== SUPPORT_EMAIL && (
                  <>
                    {' '}
                    (고객센터:{' '}
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="underline font-mono">
                      {SUPPORT_EMAIL}
                    </a>
                    )
                  </>
                )}
              </li>
              {BUSINESS_INFO.supportPhone && (
                <li>전화번호: {BUSINESS_INFO.supportPhone}</li>
              )}
            </ul>
          </section>
        </div>
      </article>
    </PublicPageShell>
  );
}

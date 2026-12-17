import React from 'react';
import Link from 'next/link';
import {
  BUSINESS_INFO,
  SITE_NAME,
  getFtcBusinessInfoUrl,
} from '@/lib/site-config';

interface SiteFooterProps {
  /**
   * PublicPageShell처럼 외부 컨테이너 폭/패딩을 자체적으로 감싸야 할 때 사용합니다.
   */
  contained?: boolean;
  className?: string;
}

/**
 * 국내 상용 서비스 및 PG 심사 기준(전자상거래법·개인정보 보호법)에 대응하는 공통 푸터입니다.
 * `NEXT_PUBLIC_COMPANY_*` 환경변수가 설정되면 사업자등록·통신판매업·개인정보보호책임자 정보를 자동 노출합니다.
 */
export function SiteFooter({ contained = false, className = '' }: SiteFooterProps) {
  const ftcUrl = getFtcBusinessInfoUrl(BUSINESS_INFO.businessRegNo);
  const copyrightOwner = BUSINESS_INFO.companyName || SITE_NAME;
  const privacyOfficerLabel =
    BUSINESS_INFO.privacyOfficerName || `${SITE_NAME} 개인정보보호 담당자`;

  const containerClass = contained
    ? `max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 mt-16 border-t text-xs font-mono ${className}`
    : `mt-24 pt-6 border-t text-xs font-mono ${className}`;

  return (
    <footer
      className={containerClass.trim()}
      style={{ borderColor: 'var(--border-subtle)' }}
    >
      {/* 상단 라인: 서비스 브랜드 + 주요 메뉴 + 시스템 상태 */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-400">
          <Link
            href="/"
            className="font-bold text-zinc-900 dark:text-zinc-200 hover:underline"
          >
            {SITE_NAME}
          </Link>
          <span>•</span>
          <span>Zero-Downtime Reliability Engine</span>
        </div>

        <nav
          aria-label="하단 메뉴"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-zinc-600 dark:text-zinc-400"
        >
          <Link href="/pricing" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            요금제 안내
          </Link>
          <Link
            href="/docs/agent-install"
            className="hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            에이전트 설치
          </Link>
          <Link
            href="/docs/kakao-alert-setup"
            className="hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            알림톡 연동
          </Link>
          <Link
            href="/alternatives/uptimerobot"
            className="hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            UptimeRobot 비교
          </Link>
          <Link href="/terms" className="hover:text-zinc-900 dark:hover:text-zinc-200">
            이용약관
          </Link>
          <Link
            href="/privacy"
            className="font-semibold text-zinc-900 dark:text-zinc-100 hover:underline"
          >
            개인정보처리방침
          </Link>
          <span className="hidden sm:inline text-zinc-400 dark:text-zinc-600">|</span>
          <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
            <span className="beacon-dot beacon-online" />
            All Systems Operational
          </span>
        </nav>
      </div>

      {/* 하단 라인: 사업자·통신판매업·개인정보보호책임자·문의 및 호스팅 정보 */}
      <div
        className="mt-4 pt-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
          {BUSINESS_INFO.companyName ? (
            <span>상호: {BUSINESS_INFO.companyName}</span>
          ) : (
            <span>서비스명: {SITE_NAME}</span>
          )}
          {BUSINESS_INFO.ceoName && <span>대표: {BUSINESS_INFO.ceoName}</span>}
          {BUSINESS_INFO.businessRegNo && (
            <span className="inline-flex items-center gap-1.5">
              <span>사업자등록번호: {BUSINESS_INFO.businessRegNo}</span>
              {ftcUrl && (
                <a
                  href={ftcUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-zinc-800 dark:hover:text-zinc-200"
                >
                  [사업자정보확인]
                </a>
              )}
            </span>
          )}
          {BUSINESS_INFO.ecommerceRegNo && (
            <span>통신판매업신고: {BUSINESS_INFO.ecommerceRegNo}</span>
          )}
          {BUSINESS_INFO.address && (
            <span>사업장 주소: {BUSINESS_INFO.address}</span>
          )}
          {BUSINESS_INFO.supportPhone && (
            <span>
              고객센터:{' '}
              <a
                href={`tel:${BUSINESS_INFO.supportPhone.replace(/[^+\d]/g, '')}`}
                className="hover:underline text-zinc-700 dark:text-zinc-300"
              >
                {BUSINESS_INFO.supportPhone}
              </a>
            </span>
          )}
          <span>
            고객문의:{' '}
            <a
              href={`mailto:${BUSINESS_INFO.supportEmail}`}
              className="hover:underline text-zinc-700 dark:text-zinc-300"
            >
              {BUSINESS_INFO.supportEmail}
            </a>
          </span>
          <span>
            개인정보보호책임자: {privacyOfficerLabel} (
            <a
              href={`mailto:${BUSINESS_INFO.privacyOfficerContact}`}
              className="hover:underline text-zinc-700 dark:text-zinc-300"
            >
              {BUSINESS_INFO.privacyOfficerContact}
            </a>
            )
          </span>
          <span>호스팅 서비스 제공자: {BUSINESS_INFO.hostingProvider}</span>
        </div>

        <div className="shrink-0 text-center sm:text-right text-zinc-500 dark:text-zinc-500">
          © 2026 {copyrightOwner}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

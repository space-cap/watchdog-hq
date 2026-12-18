import React from 'react';
import { LANDING_FAQS } from '@/data/faq';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site-config';

/**
 * Emits Schema.org JSON-LD structured data for AEO/GEO search engines.
 */
export function JsonLd() {
  const organizationSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: 'ko-KR',
  };

  const softwareSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE_NAME,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Linux, Windows, macOS, Web',
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: 'ko-KR',
    featureList: [
      '실시간 HTTP/REST API 헬스체크 (최소 30초 주기)',
      '카카오 알림톡 및 국내 SMS 장애 즉시 전파 (< 3.0s)',
      'Slack 및 Discord 웹훅 실시간 알림',
      '8.2MB Go 정적 바이너리 기반 서버 리소스 모니터링',
      '서울(ICN)·도쿄(NRT)·프랑크푸르트(FRA) 다중 리전 교차 검증',
      'Zero-DB 단방향 토큰 인증 보안 격리',
    ],
    offers: [
      {
        '@type': 'Offer',
        name: 'Developer (Free)',
        price: '0',
        priceCurrency: 'KRW',
        description: '감시 대상 2개, 5분 점검 주기, Slack & Discord 웹훅 무료',
      },
      {
        '@type': 'Offer',
        name: 'Starter Team',
        price: '6900',
        priceCurrency: 'KRW',
        description: '감시 대상 10개, 1분 고속 점검 주기, 카카오 알림톡/SMS 50건/월',
      },
      {
        '@type': 'Offer',
        name: 'Business',
        price: '27000',
        priceCurrency: 'KRW',
        description: '감시 대상 50개, 30초 실시간 점검, 카카오 알림톡/SMS 300건/월',
      },
    ],
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: LANDING_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  const payload = JSON.stringify([
    organizationSchema,
    websiteSchema,
    softwareSchema,
    faqSchema,
  ]).replace(/</g, '\\u003c');

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: payload }}
    />
  );
}

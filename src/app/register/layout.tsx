import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: '무료 회원가입',
  description:
    'watchdog 무료(Free) 플랜으로 1분 만에 웹사이트·API 헬스체크와 슬랙·디스코드 실시간 장애 알림을 시작하세요.',
  alternates: {
    canonical: '/register',
  },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}

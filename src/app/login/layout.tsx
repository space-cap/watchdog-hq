import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: '콘솔 로그인',
  description:
    'watchdog 가용성 관제 콘솔에 로그인하여 실시간 API 헬스체크와 서버 리소스 상태를 확인하세요.',
  alternates: {
    canonical: '/login',
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}

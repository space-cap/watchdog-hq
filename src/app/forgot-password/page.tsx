import React from 'react';
import type { Metadata } from 'next';
import { isPasswordResetEmailConfigured } from '@/lib/mailer';
import { ForgotPasswordClient } from '@/components/ForgotPasswordClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '비밀번호 찾기 — watchdog',
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  const emailConfigured =
    process.env.NODE_ENV !== 'production' || isPasswordResetEmailConfigured();
  return <ForgotPasswordClient emailConfigured={emailConfigured} />;
}

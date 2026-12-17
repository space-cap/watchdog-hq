import React from 'react';
import type { Metadata } from 'next';
import { ResetPasswordClient } from '@/components/ResetPasswordClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '새 비밀번호 설정 — watchdog',
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const resolved = await searchParams;
  const token = typeof resolved?.token === 'string' ? resolved.token.trim() : '';
  return <ResetPasswordClient token={token} />;
}

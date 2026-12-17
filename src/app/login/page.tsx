import React from 'react';
import { getConfiguredOAuthProviders } from '@/lib/auth';
import { LoginFormClient } from '@/components/LoginFormClient';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [providers, resolvedParams] = await Promise.all([
    Promise.resolve(getConfiguredOAuthProviders()),
    searchParams,
  ]);
  const initialError =
    resolvedParams?.error === 'SuspendedAccount'
      ? '이용이 정지된 계정입니다. 관리자에게 문의해 주세요.'
      : null;

  return (
    <LoginFormClient
      hasGoogle={providers.google}
      hasGithub={providers.github}
      initialError={initialError}
    />
  );
}

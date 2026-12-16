import React from 'react';
import { getConfiguredOAuthProviders } from '@/lib/auth';
import { LoginFormClient } from '@/components/LoginFormClient';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const providers = getConfiguredOAuthProviders();
  return <LoginFormClient hasGoogle={providers.google} hasGithub={providers.github} />;
}

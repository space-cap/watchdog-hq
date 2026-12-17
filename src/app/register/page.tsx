import React from 'react';
import { getConfiguredOAuthProviders } from '@/lib/auth';
import { RegisterFormClient } from '@/components/RegisterFormClient';

export const dynamic = 'force-dynamic';

export default function RegisterPage() {
  const providers = getConfiguredOAuthProviders();
  return <RegisterFormClient hasGoogle={providers.google} hasGithub={providers.github} />;
}

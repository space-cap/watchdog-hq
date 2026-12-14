import React from 'react';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DashboardClient } from '@/components/DashboardClient';
import { LandingHero } from '@/components/LandingHero';
import { JsonLd } from '@/components/JsonLd';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

export default async function HomePage() {
  const session = await getServerSession(authOptions);
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get('session_token')?.value;

  const initialHasSession = !!session?.user;
  const initialIsAdmin = sessionToken === AUTH_TOKEN;
  const initialPlanTier = (session?.user as any)?.planTier || 'Free';
  const initialUserName =
    session?.user?.name || session?.user?.email?.split('@')[0] || null;

  return (
    <>
      <JsonLd />
      <DashboardClient
        initialHasSession={initialHasSession}
        initialIsAdmin={initialIsAdmin}
        initialPlanTier={initialPlanTier}
        initialUserName={initialUserName}
        landingSlot={<LandingHero />}
      />
    </>
  );
}

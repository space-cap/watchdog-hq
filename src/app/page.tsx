import React from 'react';
import { cookies } from 'next/headers';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DashboardClient } from '@/components/DashboardClient';
import { LandingHero } from '@/components/LandingHero';
import { JsonLd } from '@/components/JsonLd';
import { queryDB } from '@/lib/db';
import { getAllPlanPolicies } from '@/lib/plan-policy-server';

export const dynamic = 'force-dynamic';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

export default async function HomePage() {
  const [session, cookieStore, planPolicies] = await Promise.all([
    getServerSession(authOptions),
    cookies(),
    getAllPlanPolicies(),
  ]);
  const sessionToken = cookieStore.get('session_token')?.value;

  const initialHasSession = !!session?.user;
  const initialIsAdmin = sessionToken === AUTH_TOKEN;
  let initialPlanTier = (session?.user as any)?.planTier || 'Free';

  const userId = (session?.user as any)?.id;
  if (userId) {
    try {
      const subs = await queryDB<{ plan_tier: string }>(
        'SELECT plan_tier FROM subscriptions WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      if (subs[0]?.plan_tier) initialPlanTier = subs[0].plan_tier;
    } catch {
      // Fallback to session planTier
    }
  }

  const initialUserName =
    session?.user?.name || session?.user?.email?.split('@')[0] || null;

  return (
    <>
      <JsonLd />
      <DashboardClient
        initialHasSession={initialHasSession}
        initialIsAdmin={initialIsAdmin}
        initialPlanTier={initialPlanTier}
        initialPlanPolicies={planPolicies}
        initialUserName={initialUserName}
        landingSlot={<LandingHero policies={planPolicies} />}
      />
    </>
  );
}

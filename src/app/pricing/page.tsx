import React from 'react';
import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { getPlanPolicy } from '@/lib/plan-policy';
import { getAllPlanPolicies, getUserSubscriptionState } from '@/lib/plan-policy-server';
import { PricingClient, PricingViewerContext } from '@/components/PricingClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '요금제 및 플랜 비교 — watchdog',
  description:
    'Free, Starter Team, Business 플랜별 감시 대상 개수, 점검 주기(30초/1분/5분) 및 카카오 알림톡 지원 내역을 비교하고 업그레이드하세요.',
  alternates: {
    canonical: '/pricing',
  },
};

export default async function PricingPage() {
  const [session, policies] = await Promise.all([
    getServerSession(authOptions),
    getAllPlanPolicies(),
  ]);
  const userId = (session?.user as any)?.id;

  const freePolicy = getPlanPolicy('Free', false, policies);
  let viewer: PricingViewerContext = {
    isLoggedIn: false,
    email: null,
    name: null,
    planTier: 'Free',
    targetCount: 0,
    maxTargets: freePolicy.maxTargets,
    minIntervalSeconds: freePolicy.minIntervalSeconds,
  };

  if (session?.user && userId) {
    let planTier = (session.user as any)?.planTier || 'Free';
    let targetCount = 0;

    try {
      const [subState, countVal] = await Promise.all([
        getUserSubscriptionState(String(userId)),
        DB_TYPE === 'postgres'
          ? pool
              .query<{ count: string }>(
                'SELECT COUNT(*)::text AS count FROM health_targets WHERE user_id = $1 AND is_active = true',
                [userId]
              )
              .then((r) => Number(r.rows[0]?.count || 0))
          : queryDB<{ count: number }>(
              'SELECT COUNT(*) as count FROM health_targets WHERE user_id = $1 AND is_active = $2',
              [userId, true]
            ).then((r) => Number(r[0]?.count || 0)),
      ]);
      planTier = subState.planTier;
      targetCount = countVal;
    } catch {
      // Fallback to session values
    }

    const policy = getPlanPolicy(planTier, false, policies);
    viewer = {
      isLoggedIn: true,
      email: session.user.email || null,
      name: session.user.name || null,
      planTier: policy.planName,
      targetCount,
      maxTargets: policy.maxTargets,
      minIntervalSeconds: policy.minIntervalSeconds,
    };
  }

  return <PricingClient viewer={viewer} policies={policies} />;
}

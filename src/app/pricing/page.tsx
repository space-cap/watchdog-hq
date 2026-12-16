import React from 'react';
import type { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { getPlanPolicy } from '@/lib/plan-policy';
import { getAllPlanPolicies } from '@/lib/plan-policy-server';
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
      if (DB_TYPE === 'postgres') {
        const [subRes, countRes] = await Promise.all([
          pool.query<{ plan_tier: string }>(
            'SELECT plan_tier FROM subscriptions WHERE user_id = $1 LIMIT 1',
            [userId]
          ),
          pool.query<{ count: string }>(
            'SELECT COUNT(*)::text AS count FROM health_targets WHERE user_id = $1 AND is_active = true',
            [userId]
          ),
        ]);
        if (subRes.rows[0]?.plan_tier) {
          planTier = subRes.rows[0].plan_tier;
        }
        targetCount = Number(countRes.rows[0]?.count || 0);
      } else {
        const subs = await queryDB<{ plan_tier: string }>(
          'SELECT plan_tier FROM subscriptions WHERE user_id = $1 LIMIT 1',
          [userId]
        );
        const counts = await queryDB<{ count: number }>(
          'SELECT COUNT(*) as count FROM health_targets WHERE user_id = $1 AND is_active = $2',
          [userId, true]
        );
        if (subs[0]?.plan_tier) planTier = subs[0].plan_tier;
        targetCount = Number(counts[0]?.count || 0);
      }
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

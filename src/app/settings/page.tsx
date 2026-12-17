import React from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { getLivePlanPolicy } from '@/lib/plan-policy-server';
import { AccountProfile, SettingsClient } from '@/components/SettingsClient';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!session?.user || !userId) {
    redirect('/login');
  }

  let profile: AccountProfile | null = null;

  if (DB_TYPE === 'postgres') {
    const [userRes, subRes, targetCountRes] = await Promise.all([
      pool.query<{
        id: string;
        email: string;
        name: string | null;
        password_hash: string | null;
        auth_provider: string | null;
        created_at: string;
      }>('SELECT id, email, name, password_hash, auth_provider, created_at FROM users WHERE id = $1', [
        userId,
      ]),
      pool.query<{ plan_tier: string }>('SELECT plan_tier FROM subscriptions WHERE user_id = $1 LIMIT 1', [
        userId,
      ]),
      pool.query<{ count: string }>(
        'SELECT COUNT(*)::text AS count FROM health_targets WHERE user_id = $1 AND is_active = true',
        [userId]
      ),
    ]);

    const user = userRes.rows[0];
    if (user) {
      const planTier = subRes.rows[0]?.plan_tier || 'Free';
      const policy = await getLivePlanPolicy(planTier, false);
      profile = {
        id: String(user.id),
        email: user.email,
        name: user.name || user.email.split('@')[0],
        hasPassword: Boolean(user.password_hash),
        authProvider: user.auth_provider || (user.password_hash ? 'credentials' : 'oauth'),
        planTier: policy.planName,
        targetCount: Number(targetCountRes.rows[0]?.count || 0),
        maxTargets: policy.maxTargets,
        minIntervalSeconds: policy.minIntervalSeconds,
        createdAt: new Date(user.created_at).toISOString(),
      };
    }
  } else {
    const users = await queryDB<any>(
      'SELECT id, email, name, password_hash, auth_provider, created_at FROM users WHERE id = $1',
      [userId]
    );
    const user = users[0];
    if (user) {
      const subs = await queryDB<any>('SELECT plan_tier FROM subscriptions WHERE user_id = $1 LIMIT 1', [
        userId,
      ]);
      const targets = await queryDB<{ count: number }>(
        'SELECT COUNT(*) as count FROM health_targets WHERE user_id = $1 AND is_active = $2',
        [userId, true]
      );
      const planTier = subs[0]?.plan_tier || 'Free';
      const policy = await getLivePlanPolicy(planTier, false);
      profile = {
        id: String(user.id),
        email: user.email,
        name: user.name || user.email.split('@')[0],
        hasPassword: Boolean(user.password_hash),
        authProvider: user.auth_provider || (user.password_hash ? 'credentials' : 'oauth'),
        planTier: policy.planName,
        targetCount: Number(targets[0]?.count || 0),
        maxTargets: policy.maxTargets,
        minIntervalSeconds: policy.minIntervalSeconds,
        createdAt: user.created_at ? new Date(user.created_at).toISOString() : new Date().toISOString(),
      };
    }
  }

  if (!profile) {
    redirect('/login');
  }

  return <SettingsClient initialProfile={profile} />;
}

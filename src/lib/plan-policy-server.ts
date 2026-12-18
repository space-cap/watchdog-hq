import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { ensureBillingSchema } from '@/lib/billing-schema';
import {
  DEFAULT_PLAN_POLICIES,
  getPlanPolicy,
  normalizePlanKey,
  PlanKey,
  PlanPolicy,
  PlanPolicyMap,
  PlanPolicyRecord,
} from '@/lib/plan-policy';

const CACHE_TTL_MS = 5000;
let cachedPolicies: { data: PlanPolicyMap; expiresAt: number } | null = null;

function cloneDefaults(): PlanPolicyMap {
  return {
    Free: { ...DEFAULT_PLAN_POLICIES.Free },
    Starter: { ...DEFAULT_PLAN_POLICIES.Starter },
    Business: { ...DEFAULT_PLAN_POLICIES.Business },
  };
}

function rowToRecord(row: Record<string, unknown>): PlanPolicyRecord | null {
  const key = row?.plan_key as PlanKey;
  if (key !== 'Free' && key !== 'Starter' && key !== 'Business') {
    return null;
  }
  const fallback = DEFAULT_PLAN_POLICIES[key];
  const minInterval = Math.max(5, Number(row.min_interval_seconds) || fallback.minIntervalSeconds);
  const allowKakao = Boolean(row.allow_kakao_alert);
  const rawPrice = row.monthly_price_krw;
  const monthlyPriceKrw =
    rawPrice === undefined || rawPrice === null
      ? fallback.monthlyPriceKrw
      : Math.max(0, Number(rawPrice) || 0);
  return {
    planKey: key,
    displayName: String(row.display_name || fallback.displayName),
    planName: key,
    maxTargets: Math.max(1, Number(row.max_targets) || fallback.maxTargets),
    minIntervalSeconds: minInterval,
    defaultIntervalSeconds: minInterval,
    maxAlertChannels: Math.max(1, Number(row.max_alert_channels) || fallback.maxAlertChannels),
    allowKakaoAlert: allowKakao,
    monthlyKakaoQuota: allowKakao ? Math.max(0, Number(row.monthly_kakao_quota ?? 0)) : 0,
    monthlyPriceKrw: key === 'Free' ? 0 : monthlyPriceKrw,
    updatedAt:
      row.updated_at instanceof Date ||
      typeof row.updated_at === 'string' ||
      typeof row.updated_at === 'number'
        ? new Date(row.updated_at).toISOString()
        : undefined,
  };
}

export function invalidatePlanPolicyCache(): void {
  cachedPolicies = null;
}

export async function getAllPlanPolicies(): Promise<PlanPolicyMap> {
  if (cachedPolicies && Date.now() < cachedPolicies.expiresAt) {
    return cachedPolicies.data;
  }

  const merged = cloneDefaults();

  try {
    await ensureBillingSchema();
    const rows =
      DB_TYPE === 'postgres'
        ? (
            await pool.query(
              `SELECT plan_key, display_name, max_targets, min_interval_seconds,
                      max_alert_channels, allow_kakao_alert, monthly_kakao_quota,
                      monthly_price_krw, updated_at
               FROM plan_policies`
            )
          ).rows
        : await queryDB<Record<string, unknown>>(
            `SELECT plan_key, display_name, max_targets, min_interval_seconds,
                    max_alert_channels, allow_kakao_alert, monthly_kakao_quota,
                    monthly_price_krw, updated_at
             FROM plan_policies`
          );

    for (const row of rows || []) {
      const parsed = rowToRecord(row);
      if (parsed) {
        merged[parsed.planKey] = parsed;
      }
    }

    cachedPolicies = { data: merged, expiresAt: Date.now() + CACHE_TTL_MS };
  } catch (err) {
    console.warn('[plan-policy-server] Failed to load DB policies, using defaults:', err);
  }

  return merged;
}

export async function getLivePlanPolicy(
  planTier?: string | null,
  isAdmin = false
): Promise<PlanPolicy> {
  if (isAdmin) {
    return getPlanPolicy(planTier, true);
  }
  const policies = await getAllPlanPolicies();
  return getPlanPolicy(planTier, false, policies);
}

export async function getUserSubscriptionState(userId?: string | null): Promise<{
  planTier: string;
  status: string;
  expiresAt: string | null;
  isExpired: boolean;
}> {
  if (!userId) {
    return { planTier: 'Free', status: 'active', expiresAt: null, isExpired: false };
  }
  try {
    const subs = await queryDB<{
      plan_tier: string;
      status: string;
      expires_at?: string | Date | null;
    }>('SELECT plan_tier, status, expires_at FROM subscriptions WHERE user_id = $1 LIMIT 1', [
      userId,
    ]);
    const row = subs[0];
    const rawTier = row?.plan_tier || 'Free';
    const status = row?.status || 'active';
    const expiresAtIso = row?.expires_at ? new Date(row.expires_at).toISOString() : null;
    const isPaidTier = normalizePlanKey(rawTier) !== 'Free';
    const isExpired =
      isPaidTier && expiresAtIso !== null && new Date(expiresAtIso).getTime() <= Date.now();

    return {
      planTier: isExpired ? 'Free' : rawTier,
      status,
      expiresAt: expiresAtIso,
      isExpired,
    };
  } catch {
    return { planTier: 'Free', status: 'active', expiresAt: null, isExpired: false };
  }
}

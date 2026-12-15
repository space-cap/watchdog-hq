export interface PlanPolicy {
  planName: string;
  maxTargets: number;
  minIntervalSeconds: number;
  defaultIntervalSeconds: number;
}

/**
 * Single source of truth for plan target count and minimum check interval policies.
 */
export function getPlanPolicy(planTier?: string | null, isAdmin = false): PlanPolicy {
  if (isAdmin) {
    return {
      planName: 'Admin',
      maxTargets: Number.MAX_SAFE_INTEGER,
      minIntervalSeconds: 5,
      defaultIntervalSeconds: 5,
    };
  }

  const normalized = (planTier || 'Free').toLowerCase();
  if (normalized.includes('pro') || normalized.includes('business')) {
    return {
      planName: planTier || 'Business',
      maxTargets: 50,
      minIntervalSeconds: 30,
      defaultIntervalSeconds: 30,
    };
  }
  if (normalized.includes('starter')) {
    return {
      planName: planTier || 'Starter',
      maxTargets: 10,
      minIntervalSeconds: 60,
      defaultIntervalSeconds: 60,
    };
  }
  return {
    planName: 'Free',
    maxTargets: 2,
    minIntervalSeconds: 300,
    defaultIntervalSeconds: 300,
  };
}

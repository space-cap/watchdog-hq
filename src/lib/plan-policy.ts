export interface PlanPolicy {
  planName: string;
  maxTargets: number;
  minIntervalSeconds: number;
  defaultIntervalSeconds: number;
  maxAlertChannels: number;
  allowKakaoAlert: boolean;
  monthlyKakaoQuota: number;
}

/**
 * Single source of truth for plan target count, check interval, and alert channel policies.
 */
export function getPlanPolicy(planTier?: string | null, isAdmin = false): PlanPolicy {
  if (isAdmin) {
    return {
      planName: 'Admin',
      maxTargets: Number.MAX_SAFE_INTEGER,
      minIntervalSeconds: 5,
      defaultIntervalSeconds: 5,
      maxAlertChannels: Number.MAX_SAFE_INTEGER,
      allowKakaoAlert: true,
      monthlyKakaoQuota: Number.MAX_SAFE_INTEGER,
    };
  }

  const normalized = (planTier || 'Free').toLowerCase();
  if (normalized.includes('pro') || normalized.includes('business')) {
    return {
      planName: planTier || 'Business',
      maxTargets: 50,
      minIntervalSeconds: 30,
      defaultIntervalSeconds: 30,
      maxAlertChannels: 30,
      allowKakaoAlert: true,
      monthlyKakaoQuota: 300,
    };
  }
  if (normalized.includes('starter')) {
    return {
      planName: planTier || 'Starter',
      maxTargets: 10,
      minIntervalSeconds: 60,
      defaultIntervalSeconds: 60,
      maxAlertChannels: 10,
      allowKakaoAlert: true,
      monthlyKakaoQuota: 50,
    };
  }
  return {
    planName: 'Free',
    maxTargets: 2,
    minIntervalSeconds: 300,
    defaultIntervalSeconds: 300,
    maxAlertChannels: 2,
    allowKakaoAlert: false,
    monthlyKakaoQuota: 0,
  };
}

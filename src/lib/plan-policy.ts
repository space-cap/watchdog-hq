export type PlanKey = 'Free' | 'Starter' | 'Business';

export interface PlanPolicy {
  planName: string;
  maxTargets: number;
  minIntervalSeconds: number;
  defaultIntervalSeconds: number;
  maxAlertChannels: number;
  allowKakaoAlert: boolean;
  monthlyKakaoQuota: number;
  monthlyPriceKrw: number;
}

export interface PlanPolicyRecord extends PlanPolicy {
  planKey: PlanKey;
  displayName: string;
  updatedAt?: string;
}

export type PlanPolicyMap = Record<PlanKey, PlanPolicyRecord>;

export const DEFAULT_PLAN_POLICIES: PlanPolicyMap = {
  Free: {
    planKey: 'Free',
    displayName: 'Free',
    planName: 'Free',
    maxTargets: 2,
    minIntervalSeconds: 300,
    defaultIntervalSeconds: 300,
    maxAlertChannels: 2,
    allowKakaoAlert: false,
    monthlyKakaoQuota: 0,
    monthlyPriceKrw: 0,
  },
  Starter: {
    planKey: 'Starter',
    displayName: 'Starter Team',
    planName: 'Starter',
    maxTargets: 10,
    minIntervalSeconds: 60,
    defaultIntervalSeconds: 60,
    maxAlertChannels: 10,
    allowKakaoAlert: true,
    monthlyKakaoQuota: 50,
    monthlyPriceKrw: 6900,
  },
  Business: {
    planKey: 'Business',
    displayName: 'Business',
    planName: 'Business',
    maxTargets: 50,
    minIntervalSeconds: 30,
    defaultIntervalSeconds: 30,
    maxAlertChannels: 30,
    allowKakaoAlert: true,
    monthlyKakaoQuota: 300,
    monthlyPriceKrw: 27000,
  },
};

/**
 * 이용 기간(1개월 / 12개월)에 따른 원화 결제 금액을 계산합니다.
 * 12개월 이용권은 10개월분 금액(2개월 무료 · 약 17% 할인)으로 책정합니다.
 */
export function calculateBillingAmountKrw(monthlyPriceKrw: number, months: 1 | 12): number {
  const unit = Math.max(0, Math.round(monthlyPriceKrw));
  return months === 12 ? unit * 10 : unit;
}

export function formatKrw(amount: number): string {
  return `${Math.max(0, Math.round(amount)).toLocaleString('ko-KR')}원`;
}

export function normalizePlanKey(planTier?: string | null): PlanKey {
  const normalized = (planTier || 'Free').toLowerCase();
  if (normalized.includes('pro') || normalized.includes('business')) {
    return 'Business';
  }
  if (normalized.includes('starter')) {
    return 'Starter';
  }
  return 'Free';
}

/**
 * Resolves effective plan policy from optional live DB policy map with safe built-in defaults.
 */
export function getPlanPolicy(
  planTier?: string | null,
  isAdmin = false,
  customPolicies?: Partial<PlanPolicyMap> | null
): PlanPolicy {
  if (isAdmin) {
    return {
      planName: 'Admin',
      maxTargets: Number.MAX_SAFE_INTEGER,
      minIntervalSeconds: 5,
      defaultIntervalSeconds: 5,
      maxAlertChannels: Number.MAX_SAFE_INTEGER,
      allowKakaoAlert: true,
      monthlyKakaoQuota: Number.MAX_SAFE_INTEGER,
      monthlyPriceKrw: 0,
    };
  }

  const key = normalizePlanKey(planTier);
  const record = customPolicies?.[key] || DEFAULT_PLAN_POLICIES[key];
  return {
    planName: planTier && key !== 'Free' ? planTier : record.planName || key,
    maxTargets: record.maxTargets,
    minIntervalSeconds: record.minIntervalSeconds,
    defaultIntervalSeconds: record.minIntervalSeconds,
    maxAlertChannels: record.maxAlertChannels,
    allowKakaoAlert: record.allowKakaoAlert,
    monthlyKakaoQuota: record.allowKakaoAlert ? record.monthlyKakaoQuota : 0,
    monthlyPriceKrw: Number.isFinite(record.monthlyPriceKrw)
      ? record.monthlyPriceKrw
      : DEFAULT_PLAN_POLICIES[key].monthlyPriceKrw,
  };
}

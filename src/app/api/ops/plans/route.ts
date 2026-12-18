import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { ensureBillingSchema } from '@/lib/billing-schema';
import { recordAdminAuditLog, requireOpsAdmin } from '@/lib/ops-auth';
import { PlanKey } from '@/lib/plan-policy';
import { getAllPlanPolicies, invalidatePlanPolicyCache } from '@/lib/plan-policy-server';

const ALLOWED_KEYS = new Set<PlanKey>(['Free', 'Starter', 'Business']);

export async function GET(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    const policies = await getAllPlanPolicies();
    return NextResponse.json({
      plans: [policies.Free, policies.Starter, policies.Business],
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    const body = await request.json();
    const planKey = body?.planKey as PlanKey;
    if (!ALLOWED_KEYS.has(planKey)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '유효하지 않은 플랜 키입니다. (Free, Starter, Business)' },
        { status: 400 }
      );
    }

    const maxTargets = Number(body?.maxTargets);
    const minIntervalSeconds = Number(body?.minIntervalSeconds);
    const maxAlertChannels = Number(body?.maxAlertChannels);
    const allowKakaoAlert = Boolean(body?.allowKakaoAlert);
    const rawMonthlyQuota = Number(body?.monthlyKakaoQuota ?? 0);
    const monthlyKakaoQuota = allowKakaoAlert ? rawMonthlyQuota : 0;
    const existingPolicies = await getAllPlanPolicies();
    const before = existingPolicies[planKey];
    const rawPriceKrw =
      body?.monthlyPriceKrw !== undefined ? Number(body.monthlyPriceKrw) : before.monthlyPriceKrw;
    const monthlyPriceKrw = planKey === 'Free' ? 0 : rawPriceKrw;

    if (
      !Number.isInteger(maxTargets) ||
      maxTargets < 1 ||
      maxTargets > 10000 ||
      !Number.isInteger(minIntervalSeconds) ||
      minIntervalSeconds < 5 ||
      minIntervalSeconds > 86400 ||
      !Number.isInteger(maxAlertChannels) ||
      maxAlertChannels < 1 ||
      maxAlertChannels > 500 ||
      !Number.isInteger(monthlyKakaoQuota) ||
      monthlyKakaoQuota < 0 ||
      monthlyKakaoQuota > 100000 ||
      !Number.isInteger(monthlyPriceKrw) ||
      monthlyPriceKrw < 0 ||
      monthlyPriceKrw > 10000000
    ) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message:
            '허용 범위를 확인해 주세요 (최대 타겟 1~10000, 최소 주기 5~86400초, 최대 수신처 1~500, 월 알림톡 한도 0~100000, 월 요금 0~10000000원).',
        },
        { status: 400 }
      );
    }

    await ensureBillingSchema();
    const displayName =
      typeof body?.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 64)
        : before.displayName;

    if (DB_TYPE === 'postgres') {
      await pool.query(
        `INSERT INTO plan_policies (
           plan_key, display_name, max_targets, min_interval_seconds,
           max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
         ON CONFLICT (plan_key) DO UPDATE SET
           display_name = EXCLUDED.display_name,
           max_targets = EXCLUDED.max_targets,
           min_interval_seconds = EXCLUDED.min_interval_seconds,
           max_alert_channels = EXCLUDED.max_alert_channels,
           allow_kakao_alert = EXCLUDED.allow_kakao_alert,
           monthly_kakao_quota = EXCLUDED.monthly_kakao_quota,
           monthly_price_krw = EXCLUDED.monthly_price_krw,
           updated_at = CURRENT_TIMESTAMP`,
        [
          planKey,
          displayName,
          maxTargets,
          minIntervalSeconds,
          maxAlertChannels,
          allowKakaoAlert,
          monthlyKakaoQuota,
          monthlyPriceKrw,
        ]
      );
    } else {
      await queryDB(
        `INSERT INTO plan_policies (
           plan_key, display_name, max_targets, min_interval_seconds,
           max_alert_channels, allow_kakao_alert, monthly_kakao_quota, monthly_price_krw, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
         ON CONFLICT(plan_key) DO UPDATE SET
           display_name = excluded.display_name,
           max_targets = excluded.max_targets,
           min_interval_seconds = excluded.min_interval_seconds,
           max_alert_channels = excluded.max_alert_channels,
           allow_kakao_alert = excluded.allow_kakao_alert,
           monthly_kakao_quota = excluded.monthly_kakao_quota,
           monthly_price_krw = excluded.monthly_price_krw,
           updated_at = CURRENT_TIMESTAMP`,
        [
          planKey,
          displayName,
          maxTargets,
          minIntervalSeconds,
          maxAlertChannels,
          allowKakaoAlert,
          monthlyKakaoQuota,
          monthlyPriceKrw,
        ]
      );
    }

    invalidatePlanPolicyCache();
    const updatedPolicies = await getAllPlanPolicies();
    const after = updatedPolicies[planKey];

    await recordAdminAuditLog({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'UPDATE_PLAN_POLICY',
      targetType: 'plan_policy',
      targetId: planKey,
      detail: {
        before: {
          maxTargets: before.maxTargets,
          minIntervalSeconds: before.minIntervalSeconds,
          maxAlertChannels: before.maxAlertChannels,
          allowKakaoAlert: before.allowKakaoAlert,
          monthlyKakaoQuota: before.monthlyKakaoQuota,
          monthlyPriceKrw: before.monthlyPriceKrw,
        },
        after: {
          maxTargets: after.maxTargets,
          minIntervalSeconds: after.minIntervalSeconds,
          maxAlertChannels: after.maxAlertChannels,
          allowKakaoAlert: after.allowKakaoAlert,
          monthlyKakaoQuota: after.monthlyKakaoQuota,
          monthlyPriceKrw: after.monthlyPriceKrw,
        },
      },
      ipAddress: admin.ipAddress,
    });

    return NextResponse.json({ status: 'updated', plan: after });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

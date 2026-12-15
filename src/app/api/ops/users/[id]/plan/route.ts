import { NextRequest, NextResponse } from 'next/server';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { recordAdminAuditLog, requireOpsAdmin } from '@/lib/ops-auth';

const ALLOWED_PLANS = new Set(['Free', 'Starter', 'Business', 'Professional']);
const ALLOWED_STATUS = new Set(['active', 'suspended']);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireOpsAdmin(request);
  if (!admin) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: 'Bad Request' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const planTier = typeof body?.plan_tier === 'string' ? body.plan_tier : '';
    const subStatus = typeof body?.status === 'string' ? body.status : 'active';

    if (!ALLOWED_PLANS.has(planTier) || !ALLOWED_STATUS.has(subStatus)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '유효하지 않은 요금제 또는 구독 상태입니다.' },
        { status: 400 }
      );
    }

    if (DB_TYPE === 'postgres') {
      const targetUser = await pool.query<{ email: string; prev_plan: string | null }>(
        `SELECT u.email, s.plan_tier AS prev_plan
         FROM users u
         LEFT JOIN subscriptions s ON s.user_id = u.id
         WHERE u.id = $1`,
        [id]
      );

      if (targetUser.rowCount === 0) {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
      }

      await pool.query(
        `INSERT INTO subscriptions (user_id, plan_tier, status, updated_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id) DO UPDATE SET
           plan_tier = EXCLUDED.plan_tier,
           status = EXCLUDED.status,
           updated_at = CURRENT_TIMESTAMP`,
        [id, planTier, subStatus]
      );

      await recordAdminAuditLog({
        adminUserId: admin.userId,
        adminEmail: admin.email,
        action: 'UPDATE_USER_PLAN',
        targetType: 'user',
        targetId: id,
        detail: {
          userEmail: targetUser.rows[0].email,
          fromPlan: targetUser.rows[0].prev_plan || 'Free',
          toPlan: planTier,
          status: subStatus,
        },
        ipAddress: admin.ipAddress,
      });

      return NextResponse.json({ status: 'updated', id, plan_tier: planTier, subscription_status: subStatus });
    }

    await queryDB('UPDATE users SET plan_tier = $1 WHERE id = $2', [planTier, id]);
    await queryDB('UPDATE subscriptions SET plan_tier = $1, status = $2 WHERE user_id = $3', [
      planTier,
      subStatus,
      id,
    ]);
    return NextResponse.json({ status: 'updated', id, plan_tier: planTier, subscription_status: subStatus });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

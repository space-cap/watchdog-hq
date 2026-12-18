import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { ensureBillingSchema } from '@/lib/billing-schema';
import { calculateBillingAmountKrw, PlanKey } from '@/lib/plan-policy';
import { getAllPlanPolicies, getUserSubscriptionState } from '@/lib/plan-policy-server';
import { getTossClientKey, isTossConfigured } from '@/lib/toss';

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;
  if (!session?.user || !sessionUserId) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '결제를 진행하려면 먼저 로그인해 주세요.' },
      { status: 401 }
    );
  }

  if (!isTossConfigured()) {
    return NextResponse.json(
      {
        error: 'Service Unavailable',
        message: '결제 연동 설정이 아직 완료되지 않았습니다.',
      },
      { status: 503 }
    );
  }

  const userId = String(sessionUserId);
  const subState = await getUserSubscriptionState(userId);
  if (subState.status === 'suspended') {
    return NextResponse.json(
      {
        error: 'Forbidden',
        message: '이용이 정지된 계정입니다. 고객센터로 문의해 주세요.',
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const planKey = body?.planKey as PlanKey;
    const rawMonths = Number(body?.months ?? 1);
    const months: 1 | 12 | null = rawMonths === 1 ? 1 : rawMonths === 12 ? 12 : null;

    if ((planKey !== 'Starter' && planKey !== 'Business') || !months) {
      return NextResponse.json(
        {
          error: 'Bad Request',
          message: '올바른 요금제(Starter/Business)와 이용 기간(1개월/12개월)을 선택해 주세요.',
        },
        { status: 400 }
      );
    }

    await ensureBillingSchema();
    const policies = await getAllPlanPolicies();
    const policy = policies[planKey];
    const amount = calculateBillingAmountKrw(policy.monthlyPriceKrw, months);

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Bad Request', message: '유효하지 않은 결제 금액입니다.' },
        { status: 400 }
      );
    }

    const orderId = `wd_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const orderName = `watchdog ${policy.displayName} (${months === 12 ? '12개월' : '1개월'} 이용권)`;

    if (DB_TYPE === 'postgres') {
      await pool.query(
        `INSERT INTO payment_orders (
           order_id, user_id, plan_key, duration_months, amount, order_name, status
         ) VALUES ($1, $2, $3, $4, $5, $6, 'READY')`,
        [orderId, userId, planKey, months, amount, orderName]
      );
    } else {
      await queryDB(
        `INSERT INTO payment_orders (
           order_id, user_id, plan_key, duration_months, amount, order_name, status
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [orderId, userId, planKey, months, amount, orderName, 'READY']
      );
    }

    const customerKey = `wd_${userId.replace(/[^a-zA-Z0-9_-]/g, '')}`.slice(0, 50);

    return NextResponse.json({
      orderId,
      orderName,
      amount,
      planKey,
      months,
      clientKey: getTossClientKey(),
      customerKey,
      customerEmail: session.user.email || undefined,
      customerName: session.user.name || session.user.email?.split('@')[0] || 'watchdog 고객',
    });
  } catch (error) {
    console.error('[Billing Checkout] Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error', message: '결제 주문 생성 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

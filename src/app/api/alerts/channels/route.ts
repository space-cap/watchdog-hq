import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { DB_TYPE, pool, queryDB } from '@/lib/db';
import { getLivePlanPolicy, getUserSubscriptionState } from '@/lib/plan-policy-server';
import { memoryStoreAlertChannels } from '@/lib/notifier';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';
const ALLOWED_CHANNELS = new Set(['slack', 'discord', 'kakao', 'sms']);

async function getAuthContext(request: NextRequest): Promise<{
  isAuthorized: boolean;
  isAdmin: boolean;
  userId: string | null;
  planTier: string;
  isSuspended: boolean;
}> {
  const session = await getServerSession(authOptions);
  if (session?.user && (session.user as any).id) {
    const userId = String((session.user as any).id);
    const subState = await getUserSubscriptionState(userId);
    return {
      isAuthorized: true,
      isAdmin: false,
      userId,
      planTier: subState.planTier,
      isSuspended: subState.status === 'suspended',
    };
  }

  const cookie = request.cookies.get('session_token');
  if (cookie && cookie.value === AUTH_TOKEN) {
    return { isAuthorized: true, isAdmin: true, userId: null, planTier: 'Admin', isSuspended: false };
  }

  const tokenParam = request.nextUrl.searchParams.get('token');
  if (tokenParam === AUTH_TOKEN) {
    return { isAuthorized: true, isAdmin: true, userId: null, planTier: 'Admin', isSuspended: false };
  }

  return { isAuthorized: false, isAdmin: false, userId: null, planTier: 'Free', isSuspended: false };
}

function isValidWebhookUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const auth = await getAuthContext(request);

  if (!auth.isAuthorized) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }

  try {
    if (!auth.isAdmin && auth.userId) {
      const rows = await queryDB<any>(
        'SELECT id, channel_type, destination, is_verified, created_at FROM alert_channels WHERE user_id = $1 ORDER BY created_at DESC',
        [auth.userId]
      );
      return NextResponse.json(rows || []);
    }

    const rows = await queryDB<any>(
      'SELECT id, channel_type, destination, is_verified, created_at FROM alert_channels ORDER BY created_at DESC'
    );
    return NextResponse.json(rows || []);
  } catch {
    return NextResponse.json(memoryStoreAlertChannels);
  }
}

export async function POST(request: NextRequest) {
  const auth = await getAuthContext(request);

  if (!auth.isAuthorized) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }
  if (auth.isSuspended) {
    return NextResponse.json(
      { error: 'Forbidden', message: '이용이 정지된 계정입니다. 관리자에게 문의해 주세요.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const channelType = typeof body?.channel_type === 'string' ? body.channel_type.trim().toLowerCase() : '';
    const destination = typeof body?.destination === 'string' ? body.destination.trim() : '';

    if (!ALLOWED_CHANNELS.has(channelType) || !destination) {
      return NextResponse.json(
        { error: 'Bad Request', message: '올바른 알림 채널 유형과 수신 주소를 입력해 주세요.' },
        { status: 400 }
      );
    }

    if ((channelType === 'slack' || channelType === 'discord') && !isValidWebhookUrl(destination)) {
      return NextResponse.json(
        { error: 'Bad Request', message: '올바른 HTTP/HTTPS 웹훅 URL을 입력해 주세요.' },
        { status: 400 }
      );
    }

    if ((channelType === 'kakao' || channelType === 'sms') && destination.replace(/[^0-9]/g, '').length < 9) {
      return NextResponse.json(
        { error: 'Bad Request', message: '올바른 수신 휴대폰 번호(숫자 9자리 이상)를 입력해 주세요.' },
        { status: 400 }
      );
    }

    const policy = await getLivePlanPolicy(auth.planTier, auth.isAdmin);

    // Paid channel guard (Kakao Alimtalk / SMS)
    if ((channelType === 'kakao' || channelType === 'sms') && !policy.allowKakaoAlert) {
      return NextResponse.json(
        {
          error: 'Forbidden',
          message: '카카오 알림톡/SMS는 Starter 이상 요금제에서 지원됩니다. 플랜을 업그레이드해 주세요.',
        },
        { status: 403 }
      );
    }

    // Channel count quota guard for regular users
    if (!auth.isAdmin && auth.userId) {
      const countRows =
        DB_TYPE === 'postgres'
          ? (
              await pool.query<{ count: string }>(
                'SELECT COUNT(*)::text AS count FROM alert_channels WHERE user_id = $1',
                [auth.userId]
              )
            ).rows
          : await queryDB<{ count: number }>(
              'SELECT COUNT(*) as count FROM alert_channels WHERE user_id = $1',
              [auth.userId]
            );
      const currentCount = Number(countRows[0]?.count || 0);

      if (currentCount >= policy.maxAlertChannels) {
        return NextResponse.json(
          {
            error: 'Forbidden',
            message: `${policy.planName} 플랜의 최대 알림 수신처 등록 한도(${policy.maxAlertChannels}개)를 초과했습니다. 플랜을 업그레이드해 주세요.`,
          },
          { status: 403 }
        );
      }
    }

    try {
      const dbUserId = auth.isAdmin ? null : auth.userId;
      const rows = await queryDB<any>(
        'INSERT INTO alert_channels (user_id, channel_type, destination, is_verified) VALUES ($1, $2, $3, $4) RETURNING id',
        [dbUserId, channelType, destination, true]
      );
      if (rows && rows[0]) {
        memoryStoreAlertChannels.push({ channel_type: channelType, destination });
        return NextResponse.json({ status: 'created', id: rows[0].id }, { status: 201 });
      }
    } catch {
      // Fallback
    }

    memoryStoreAlertChannels.push({ channel_type: channelType, destination });
    return NextResponse.json({ status: 'created', id: Date.now() }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await getAuthContext(request);

  if (!auth.isAuthorized) {
    return NextResponse.json(
      { error: 'Unauthorized', message: '로그인이 필요합니다.' },
      { status: 401 }
    );
  }

  const idStr = request.nextUrl.searchParams.get('id');
  if (!idStr) {
    return NextResponse.json(
      { error: 'Bad Request', message: 'id 쿼리 인자가 필요합니다.' },
      { status: 400 }
    );
  }

  const id = parseInt(idStr, 10);

  try {
    if (!auth.isAdmin && auth.userId) {
      await queryDB('DELETE FROM alert_channels WHERE id = $1 AND user_id = $2', [id, auth.userId]);
    } else {
      await queryDB('DELETE FROM alert_channels WHERE id = $1', [id]);
    }
    return NextResponse.json({ status: 'deleted', id });
  } catch {
    return NextResponse.json({ status: 'deleted', id });
  }
}

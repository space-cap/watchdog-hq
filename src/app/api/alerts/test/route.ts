import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getLivePlanPolicy, getUserSubscriptionState } from '@/lib/plan-policy-server';
import {
  sendSlackNotification,
  sendDiscordNotification,
  sendSolapiWithResult,
} from '@/lib/notifier';

const AUTH_TOKEN = process.env.AUTH_TOKEN || 'watchdog-secret-token';

async function getAuthContext(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const sessionUserId = (session?.user as { id?: string } | undefined)?.id;
  if (session?.user && sessionUserId) {
    const userId = String(sessionUserId);
    const subState = await getUserSubscriptionState(userId);
    return {
      isAuthorized: true,
      isAdmin: false,
      planTier: subState.planTier,
      isSuspended: subState.status === 'suspended',
    };
  }

  const cookie = request.cookies.get('session_token');
  if (cookie && cookie.value === AUTH_TOKEN) {
    return { isAuthorized: true, isAdmin: true, planTier: 'Admin', isSuspended: false };
  }
  const tokenParam = request.nextUrl.searchParams.get('token');
  if (tokenParam === AUTH_TOKEN) {
    return { isAuthorized: true, isAdmin: true, planTier: 'Admin', isSuspended: false };
  }

  return { isAuthorized: false, isAdmin: false, planTier: 'Free', isSuspended: false };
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
    const { channel_type, destination } = body;

    if (!channel_type || !destination) {
      return NextResponse.json(
        { error: 'Bad Request', message: 'channel_type 및 destination 정보가 필요합니다.' },
        { status: 400 }
      );
    }

    const policy = await getLivePlanPolicy(auth.planTier, auth.isAdmin);
    if ((channel_type === 'kakao' || channel_type === 'sms') && !policy.allowKakaoAlert) {
      return NextResponse.json(
        {
          error: 'Forbidden',
          message: '카카오 알림톡/SMS 테스트 발송은 Starter 이상 요금제에서 지원됩니다.',
        },
        { status: 403 }
      );
    }

    let success = false;
    let detailError = '';
    const testTargetName = '테스트 서비스 (watchdog)';
    const testTargetUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://watchdog.pl3.kr';

    if (channel_type === 'slack') {
      success = await sendSlackNotification(
        destination,
        testTargetName,
        testTargetUrl,
        true,
        200,
        15,
        '🎉 테스트 알림 발송 성공! watchdog 실시간 장애 알림 연동이 완료되었습니다.'
      );
    } else if (channel_type === 'discord') {
      success = await sendDiscordNotification(
        destination,
        testTargetName,
        testTargetUrl,
        true,
        200,
        15,
        '🎉 테스트 알림 발송 성공! watchdog 실시간 장애 알림 연동이 완료되었습니다.'
      );
    } else if (channel_type === 'kakao' || channel_type === 'sms') {
      const result = await sendSolapiWithResult(
        destination,
        testTargetName,
        true,
        200,
        undefined,
        { isTest: true }
      );
      success = result.ok;
      detailError = result.errorMessage;
    }

    if (success) {
      return NextResponse.json({
        status: 'success',
        message: '테스트 알림 메시지가 성공적으로 발송되었습니다!',
      });
    } else {
      return NextResponse.json(
        {
          error: 'Dispatch Failed',
          message: detailError
            ? `알림 발송에 실패했습니다: ${detailError}`
            : '알림 발송에 실패했습니다. 수신 주소 또는 API 키 설정을 다시 확인해 주세요.',
        },
        { status: 500 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal Server Error', message: (error as Error).message },
      { status: 500 }
    );
  }
}

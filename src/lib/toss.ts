import { normalizePlanKey, PlanKey } from '@/lib/plan-policy';

export interface TossConfirmSuccessResponse {
  paymentKey: string;
  orderId: string;
  orderName?: string;
  status: string;
  method?: string;
  totalAmount?: number;
  approvedAt?: string;
  receipt?: {
    url?: string;
  };
  easyPay?: {
    provider?: string;
  };
  card?: {
    company?: string;
    number?: string;
  };
}

export interface TossApiErrorResponse {
  code?: string;
  message?: string;
}

export function getTossClientKey(): string {
  return process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim() || '';
}

export function getTossSecretKey(): string {
  return process.env.TOSS_SECRET_KEY?.trim() || '';
}

export function isTossConfigured(): boolean {
  const ck = getTossClientKey();
  const sk = getTossSecretKey();
  return Boolean(ck && sk && !ck.startsWith('your-') && !sk.startsWith('your-'));
}

function getBasicAuthHeader(secretKey: string): string {
  return `Basic ${Buffer.from(`${secretKey}:`).toString('base64')}`;
}

/**
 * 토스페이먼츠 결제 승인 API (/v1/payments/confirm) 호출
 */
export async function confirmTossPayment(params: {
  paymentKey: string;
  orderId: string;
  amount: number;
}): Promise<
  | { ok: true; data: TossConfirmSuccessResponse }
  | { ok: false; status: number; code: string; message: string; raw: unknown }
> {
  const secretKey = getTossSecretKey();
  if (!secretKey) {
    return {
      ok: false,
      status: 503,
      code: 'TOSS_NOT_CONFIGURED',
      message: '결제 시크릿 키가 설정되지 않았습니다.',
      raw: null,
    };
  }

  const res = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
    method: 'POST',
    headers: {
      Authorization: getBasicAuthHeader(secretKey),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      paymentKey: params.paymentKey,
      orderId: params.orderId,
      amount: params.amount,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as TossConfirmSuccessResponse &
    TossApiErrorResponse;

  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      code: data.code || 'CONFIRM_FAILED',
      message: data.message || `토스페이먼츠 승인 실패 (HTTP ${res.status})`,
      raw: data,
    };
  }

  return { ok: true, data };
}

/**
 * 토스페이먼츠 결제수단 표시 문자열을 생성합니다.
 */
export function formatTossPaymentMethod(data: TossConfirmSuccessResponse): string {
  if (data.easyPay?.provider) {
    return `${data.method || '간편결제'} (${data.easyPay.provider})`;
  }
  if (data.card?.number) {
    return `${data.method || '카드'} (${data.card.number})`;
  }
  return data.method || '카드/간편결제';
}

/**
 * 기존 구독 만료일과 대상 플랜에 따라 새로운 expires_at 시각을 계산합니다.
 * - 동일 유료 플랜이고 잔여 기간이 남아있으면 기존 만료일에서 누적 연장
 * - Free에서 업그레이드하거나 상위 플랜으로 전환 또는 만료 후 결제면 현재 시각 기준 연장
 */
export function computeNextExpiresAt(params: {
  currentPlanTier?: string | null;
  currentExpiresAt?: string | Date | null;
  targetPlanKey: PlanKey;
  durationMonths: 1 | 12;
}): Date {
  const days = params.durationMonths === 12 ? 365 : 30;
  const durationMs = days * 24 * 60 * 60 * 1000;
  const nowMs = Date.now();

  const currentKey = normalizePlanKey(params.currentPlanTier);
  const currentExpMs = params.currentExpiresAt
    ? new Date(params.currentExpiresAt).getTime()
    : 0;

  const baseMs =
    currentKey === params.targetPlanKey && currentExpMs > nowMs ? currentExpMs : nowMs;

  return new Date(baseMs + durationMs);
}

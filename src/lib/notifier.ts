import crypto from 'crypto';
import { DB_TYPE, pool, queryDB } from './db';
import { getLivePlanPolicy } from './plan-policy-server';

function getSolapiConfig() {
  const rawPfid = process.env.SOLAPI_ALIMTALK_PFID?.trim() || '';
  return {
    apiKey: process.env.SOLAPI_API_KEY?.trim() || '',
    apiSecret: process.env.SOLAPI_API_SECRET?.trim() || '',
    senderPhone: process.env.SOLAPI_SENDER_PHONE?.trim() || '',
    alimtalkPfid: rawPfid.startsWith('your-') ? '' : rawPfid,
    apiUrl: process.env.SOLAPI_API_URL?.trim() || 'https://api.solapi.com/messages/v4/send',
    relaySecret: process.env.SOLAPI_RELAY_SECRET?.trim() || '',
  };
}

interface SendResult {
  ok: boolean;
  errorMessage: string;
}

export interface AlertLogEntry {
  id: number;
  target_id: number;
  target_name?: string;
  user_id?: string | null;
  channel_type: string;
  destination: string;
  event_type: 'DOWN' | 'RECOVERED' | string;
  is_success: boolean;
  error_message: string;
  sent_at: string;
}

export const memoryStoreAlertLogs: AlertLogEntry[] = [];

async function sendSlackWithResult(
  webhookUrl: string,
  targetName: string,
  targetUrl: string,
  isOnline: boolean,
  statusCode: number,
  latencyMs: number,
  errorMsg?: string
): Promise<SendResult> {
  try {
    const title = isOnline
      ? `✅ [watchdog] 서비스 정상 복구: ${targetName}`
      : `🚨 [watchdog] 서비스 장애 발생: ${targetName}`;

    const color = isOnline ? '#10B981' : '#FF2E93';

    const payload = {
      attachments: [
        {
          color,
          title,
          title_link: targetUrl !== 'Hidden (Admin Only)' ? targetUrl : undefined,
          fields: [
            { title: '대상 URL', value: targetUrl, short: true },
            { title: '상태', value: isOnline ? 'ONLINE (정상)' : 'OFFLINE (장애)', short: true },
            { title: '응답 코드', value: statusCode > 0 ? String(statusCode) : '연결 실패', short: true },
            { title: '응답 속도', value: `${latencyMs}ms`, short: true },
          ],
          text: errorMsg ? `*원인:* \`${errorMsg}\`` : undefined,
          footer: 'watchdog 실시간 가용성 관제 센터',
          ts: Math.floor(Date.now() / 1000),
        },
      ],
    };

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      return { ok: false, errorMessage: `HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 120)}` : ''}` };
    }
    return { ok: true, errorMessage: '' };
  } catch (err) {
    console.error('Slack webhook dispatch failed:', err);
    return { ok: false, errorMessage: (err as Error).message || 'Slack webhook error' };
  }
}

/**
 * Send Slack Incoming Webhook Notification
 */
export async function sendSlackNotification(
  webhookUrl: string,
  targetName: string,
  targetUrl: string,
  isOnline: boolean,
  statusCode: number,
  latencyMs: number,
  errorMsg?: string
): Promise<boolean> {
  const result = await sendSlackWithResult(
    webhookUrl,
    targetName,
    targetUrl,
    isOnline,
    statusCode,
    latencyMs,
    errorMsg
  );
  return result.ok;
}

async function sendDiscordWithResult(
  webhookUrl: string,
  targetName: string,
  targetUrl: string,
  isOnline: boolean,
  statusCode: number,
  latencyMs: number,
  errorMsg?: string
): Promise<SendResult> {
  try {
    const color = isOnline ? 0x10b981 : 0xff2e93;
    const title = isOnline
      ? `✅ [watchdog] 복구: ${targetName}`
      : `🚨 [watchdog] 장애: ${targetName}`;

    const payload = {
      embeds: [
        {
          title,
          color,
          fields: [
            { name: '대상 URL', value: targetUrl, inline: true },
            { name: '상태', value: isOnline ? 'ONLINE' : 'OFFLINE', inline: true },
            { name: '응답 속도', value: `${latencyMs}ms`, inline: true },
            { name: '응답 코드', value: statusCode > 0 ? String(statusCode) : 'Err', inline: true },
            ...(errorMsg ? [{ name: '오류 상세', value: errorMsg }] : []),
          ],
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      return { ok: false, errorMessage: `HTTP ${res.status}${bodyText ? `: ${bodyText.slice(0, 120)}` : ''}` };
    }
    return { ok: true, errorMessage: '' };
  } catch (err) {
    console.error('Discord webhook dispatch failed:', err);
    return { ok: false, errorMessage: (err as Error).message || 'Discord webhook error' };
  }
}

/**
 * Send Discord Incoming Webhook Notification
 */
export async function sendDiscordNotification(
  webhookUrl: string,
  targetName: string,
  targetUrl: string,
  isOnline: boolean,
  statusCode: number,
  latencyMs: number,
  errorMsg?: string
): Promise<boolean> {
  const result = await sendDiscordWithResult(
    webhookUrl,
    targetName,
    targetUrl,
    isOnline,
    statusCode,
    latencyMs,
    errorMsg
  );
  return result.ok;
}

/**
 * Helper to generate Solapi HMAC-SHA256 Authorization Header
 */
function getSolapiAuthHeader(apiKey: string, apiSecret: string): string | null {
  if (!apiKey || !apiSecret) return null;

  const date = new Date().toISOString();
  const salt = crypto.randomBytes(16).toString('hex');
  const signature = crypto
    .createHmac('sha256', apiSecret)
    .update(date + salt)
    .digest('hex');

  return `HMAC-SHA256 apiKey=${apiKey}, date=${date}, salt=${salt}, signature=${signature}`;
}

/**
 * EUC-KR 기준 문자(SMS) 바이트 길이를 계산합니다. (ASCII 1바이트, 한글/기타 2바이트)
 */
export function getEucKrByteLength(text: string): number {
  let bytes = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    bytes += code <= 0x7f ? 1 : 2;
  }
  return bytes;
}

/**
 * 90바이트 SMS 단문 한도를 넘지 않도록 문자열을 안전하게 축약합니다.
 */
function truncateToEucKrBytes(text: string, maxBytes: number): string {
  if (getEucKrByteLength(text) <= maxBytes) return text;

  const ellipsis = '..';
  const budget = Math.max(0, maxBytes - ellipsis.length);
  let used = 0;
  let out = '';

  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    // 이모지 등 4바이트 문자는 국내 SMS 게이트웨이 호환을 위해 제외
    if (code > 0xffff) continue;
    const chBytes = code <= 0x7f ? 1 : 2;
    if (used + chBytes > budget) break;
    out += ch;
    used += chBytes;
  }

  return `${out}${ellipsis}`;
}

function formatKstTime(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/**
 * 90바이트 이하 SMS 단문 규격의 장애/복구/테스트 메시지를 생성합니다.
 */
export function buildCompactSmsText(
  targetName: string,
  isOnline: boolean,
  statusCode: number,
  options?: { isTest?: boolean }
): string {
  const kstTime = formatKstTime();
  if (options?.isTest) {
    return `[watchdog] 테스트 알림 정상 수신 (${kstTime})`;
  }

  const prefix = '[watchdog] ';
  const actionLabel = isOnline ? '복구' : '장애';
  const codeLabel = statusCode > 0 ? String(statusCode) : '연결실패';
  const suffix = ` ${actionLabel}(${codeLabel}) ${kstTime}`;
  const maxNameBytes = Math.max(8, 90 - getEucKrByteLength(prefix) - getEucKrByteLength(suffix));
  const cleanName = targetName.replace(/[\r\n]+/g, ' ').trim() || '서비스';
  const shortName = truncateToEucKrBytes(cleanName, maxNameBytes);

  return `${prefix}${shortName}${suffix}`;
}

export async function sendSolapiWithResult(
  toPhone: string,
  targetName: string,
  isOnline: boolean,
  statusCode: number,
  errorMsg?: string,
  options?: { isTest?: boolean }
): Promise<SendResult> {
  const cfg = getSolapiConfig();
  const authHeader = getSolapiAuthHeader(cfg.apiKey, cfg.apiSecret);
  if (!authHeader || !cfg.senderPhone) {
    console.log(`[Notifier] Solapi API credentials not configured. Skipping SMS/Kakao to ${toPhone}`);
    return { ok: false, errorMessage: 'Solapi API credentials not configured' };
  }

  const cleanPhone = toPhone.replace(/[^0-9]/g, '');
  const cleanSender = cfg.senderPhone.replace(/[^0-9]/g, '');
  const isKakaoMode = Boolean(cfg.alimtalkPfid);

  const text = isKakaoMode
    ? `[watchdog 알림]\n\n등록하신 '${targetName}' 서비스의 상태가 [${
        isOnline ? '정상 복구' : '접속 장애 발생'
      }]되었습니다.\n\n- 상태코드: ${statusCode}\n- 발생시각: ${formatKstTime()} KST\n${
        errorMsg ? `- 원인: ${errorMsg}` : ''
      }`
    : buildCompactSmsText(targetName, isOnline, statusCode, options);

  try {
    const message: Record<string, unknown> = {
      to: cleanPhone,
      from: cleanSender,
      text,
    };

    if (isKakaoMode) {
      message.kakaoOptions = {
        pfId: cfg.alimtalkPfid,
      };
    } else {
      // 90바이트 이하 단문 SMS로 명시하여 의도치 않은 LMS 과금 방지
      message.type = 'SMS';
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: authHeader,
    };
    if (cfg.relaySecret) {
      headers['X-Relay-Secret'] = cfg.relaySecret;
    }

    const res = await fetch(cfg.apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ message }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        errorMessage: data?.errorMessage || data?.message || `HTTP ${res.status}`,
      };
    }
    return { ok: true, errorMessage: '' };
  } catch (err) {
    console.error('Solapi notification failed:', err);
    return { ok: false, errorMessage: (err as Error).message || 'Solapi request error' };
  }
}

/**
 * Send Kakao Alimtalk & SMS via Solapi API
 */
export async function sendSolapiNotification(
  toPhone: string,
  targetName: string,
  isOnline: boolean,
  statusCode: number,
  errorMsg?: string
): Promise<boolean> {
  const result = await sendSolapiWithResult(toPhone, targetName, isOnline, statusCode, errorMsg);
  return result.ok;
}

async function checkUserKakaoQuota(userId?: string): Promise<{ allowed: boolean; reason: string }> {
  if (!userId) {
    return { allowed: true, reason: '' };
  }

  try {
    const subs = await queryDB<{ plan_tier: string }>(
      'SELECT plan_tier FROM subscriptions WHERE user_id = $1 LIMIT 1',
      [userId]
    );
    const planTier = subs[0]?.plan_tier || 'Free';
    const policy = await getLivePlanPolicy(planTier, false);

    if (!policy.allowKakaoAlert) {
      return {
        allowed: false,
        reason: `${policy.planName} 플랜에서는 카카오 알림톡/SMS가 지원되지 않습니다.`,
      };
    }

    const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
    let sentThisMonth = 0;

    if (DB_TYPE === 'postgres') {
      const res = await pool.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt
         FROM alert_logs
         WHERE user_id = $1
           AND channel_type IN ('kakao', 'sms')
           AND is_success = true
           AND sent_at >= $2`,
        [userId, monthStart]
      );
      sentThisMonth = Number(res.rows[0]?.cnt || 0);
    } else {
      const rows = await queryDB<{ cnt: number }>(
        `SELECT COUNT(*) as cnt
         FROM alert_logs
         WHERE user_id = $1
           AND channel_type IN ('kakao', 'sms')
           AND is_success = $2
           AND sent_at >= $3`,
        [userId, true, monthStart.toISOString()]
      );
      sentThisMonth = Number(rows[0]?.cnt || 0);
    }

    if (sentThisMonth >= policy.monthlyKakaoQuota) {
      return {
        allowed: false,
        reason: `${policy.planName} 플랜 월간 알림톡/SMS 한도(${policy.monthlyKakaoQuota}건)를 초과했습니다.`,
      };
    }

    return { allowed: true, reason: '' };
  } catch {
    return { allowed: true, reason: '' };
  }
}

async function recordAlertLog(entry: {
  targetId: number;
  targetName: string;
  userId?: string;
  channelType: string;
  destination: string;
  eventType: 'DOWN' | 'RECOVERED';
  isSuccess: boolean;
  errorMessage: string;
}): Promise<void> {
  const sentAt = new Date().toISOString();
  memoryStoreAlertLogs.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    target_id: entry.targetId,
    target_name: entry.targetName,
    user_id: entry.userId || null,
    channel_type: entry.channelType,
    destination: entry.destination,
    event_type: entry.eventType,
    is_success: entry.isSuccess,
    error_message: entry.errorMessage,
    sent_at: sentAt,
  });
  if (memoryStoreAlertLogs.length > 100) {
    memoryStoreAlertLogs.length = 100;
  }

  try {
    await queryDB(
      `INSERT INTO alert_logs (target_id, user_id, channel_type, destination, event_type, is_success, error_message, sent_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        entry.targetId,
        entry.userId || null,
        entry.channelType,
        entry.destination,
        entry.eventType,
        entry.isSuccess,
        entry.errorMessage || '',
        new Date(sentAt),
      ]
    );
  } catch (err) {
    console.error('Failed to record alert log:', err);
  }
}

/**
 * Central Alert Dispatcher: Queries channels for the user/target and sends notifications
 */
export async function dispatchAlerts(
  targetId: number,
  targetName: string,
  targetUrl: string,
  isOnline: boolean,
  statusCode: number,
  latencyMs: number,
  errorMsg?: string,
  userId?: string
) {
  console.log(
    `[Alert Dispatcher] Triggering alert for target ID ${targetId} (${targetName}): ${
      isOnline ? 'ONLINE (RECOVERED)' : 'OFFLINE (DOWN)'
    }`
  );

  let channels: Array<{ channel_type: string; destination: string }> = [];

  // Query channels from DB (boolean param works on both PostgreSQL and SQLite)
  try {
    if (userId) {
      channels = await queryDB<{ channel_type: string; destination: string }>(
        'SELECT channel_type, destination FROM alert_channels WHERE user_id = $1 AND is_verified = $2',
        [userId, true]
      );
    } else {
      channels = await queryDB<{ channel_type: string; destination: string }>(
        'SELECT channel_type, destination FROM alert_channels WHERE is_verified = $1',
        [true]
      );
    }

    // If DB returned nothing, fall back to in-memory channels
    if (!channels || channels.length === 0) {
      channels = [...memoryStoreAlertChannels];
    }
  } catch {
    // Memory store fallback channel check on DB error
    channels = [...memoryStoreAlertChannels];
  }

  const tasks: Promise<unknown>[] = [];
  const eventType: 'DOWN' | 'RECOVERED' = isOnline ? 'RECOVERED' : 'DOWN';

  for (const ch of channels) {
    const { channel_type, destination } = ch;
    if (!destination) continue;

    tasks.push(
      (async () => {
        let result: SendResult = { ok: false, errorMessage: `Unsupported channel: ${channel_type}` };
        if (channel_type === 'slack') {
          result = await sendSlackWithResult(
            destination,
            targetName,
            targetUrl,
            isOnline,
            statusCode,
            latencyMs,
            errorMsg
          );
        } else if (channel_type === 'discord') {
          result = await sendDiscordWithResult(
            destination,
            targetName,
            targetUrl,
            isOnline,
            statusCode,
            latencyMs,
            errorMsg
          );
        } else if (channel_type === 'kakao' || channel_type === 'sms') {
          const quota = await checkUserKakaoQuota(userId);
          if (!quota.allowed) {
            result = { ok: false, errorMessage: quota.reason };
          } else {
            result = await sendSolapiWithResult(
              destination,
              targetName,
              isOnline,
              statusCode,
              errorMsg
            );
          }
        }

        await recordAlertLog({
          targetId,
          targetName,
          userId,
          channelType: channel_type,
          destination,
          eventType,
          isSuccess: result.ok,
          errorMessage: result.ok ? '' : result.errorMessage || errorMsg || '',
        });
      })()
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

// In-memory alert channels fallback for development
export const memoryStoreAlertChannels: Array<{ channel_type: string; destination: string }> = [];

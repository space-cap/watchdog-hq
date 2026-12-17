import nodemailer from 'nodemailer';
import { SITE_NAME, SUPPORT_EMAIL } from '@/lib/site-config';

function isConfiguredSecret(val?: string): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return (
    !trimmed.startsWith('your-') &&
    !trimmed.startsWith('dummy-') &&
    !trimmed.startsWith('replace-')
  );
}

export function isResendConfigured(): boolean {
  return isConfiguredSecret(process.env.RESEND_API_KEY);
}

export function isSmtpConfigured(): boolean {
  return (
    isConfiguredSecret(process.env.SMTP_HOST) &&
    isConfiguredSecret(process.env.SMTP_USER) &&
    isConfiguredSecret(process.env.SMTP_PASS)
  );
}

export function isPasswordResetEmailConfigured(): boolean {
  return isResendConfigured() || isSmtpConfigured();
}

export async function sendPasswordResetEmail(params: {
  toEmail: string;
  userName?: string | null;
  resetUrl: string;
}): Promise<{ ok: boolean; error?: string }> {
  const { toEmail, userName, resetUrl } = params;
  const displayName = userName || toEmail.split('@')[0];
  const fromAddress =
    process.env.MAIL_FROM ||
    process.env.SMTP_FROM ||
    (isSmtpConfigured() ? process.env.SMTP_USER : undefined) ||
    `${SITE_NAME} <${SUPPORT_EMAIL}>`;

  const subject = `[${SITE_NAME}] 비밀번호 재설정 안내`;
  const textBody = [
    `${displayName}님, 안녕하세요.`,
    '',
    `${SITE_NAME} 계정의 비밀번호 재설정 요청이 접수되었습니다.`,
    `아래 링크를 클릭하여 30분 이내에 새 비밀번호를 설정해 주세요.`,
    '',
    resetUrl,
    '',
    `본인이 요청하지 않으셨다면 이 메일을 무시하셔도 됩니다. 기존 비밀번호는 변경되지 않습니다.`,
  ].join('\n');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #18181b; border: 1px solid #e4e4e7; border-radius: 12px;">
      <div style="font-size: 12px; font-weight: 700; color: #059669; letter-spacing: 0.08em; text-transform: uppercase;">${SITE_NAME} SECURITY</div>
      <h2 style="font-size: 20px; margin: 8px 0 16px;">비밀번호 재설정 안내</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #3f3f46;">
        ${displayName}님, 안녕하세요.<br/>
        계정의 비밀번호 재설정 요청이 접수되었습니다. 아래 버튼을 눌러 <strong>30분 이내</strong>에 새 비밀번호를 설정해 주세요.
      </p>
      <div style="margin: 24px 0;">
        <a href="${resetUrl}" style="display: inline-block; background: #18181b; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 12px 20px; border-radius: 8px;">
          새 비밀번호 설정하기
        </a>
      </div>
      <p style="font-size: 12px; line-height: 1.5; color: #71717a; word-break: break-all;">
        버튼이 동작하지 않으면 아래 URL을 브라우저에 복사해 붙여넣으세요:<br/>
        ${resetUrl}
      </p>
      <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 20px 0;" />
      <p style="font-size: 11px; color: #71717a;">
        본인이 요청하지 않으셨다면 이 메일을 무시하세요. 기존 비밀번호는 변경되지 않습니다.
      </p>
    </div>
  `;

  // 1. Resend HTTP API
  if (isResendConfigured()) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [toEmail],
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        return {
          ok: false,
          error: errData?.message || `Resend HTTP ${res.status}`,
        };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  // 2. Nodemailer SMTP
  if (isSmtpConfigured()) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const secure = process.env.SMTP_SECURE === 'true' || port === 465;
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: fromAddress,
        to: toEmail,
        subject,
        text: textBody,
        html: htmlBody,
      });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
  }

  // 3. Development console fallback
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[Dev Mailer] Password reset link for ${toEmail}: ${resetUrl}`);
    return { ok: true };
  }

  return { ok: false, error: '이메일 발송 설정이 구성되어 있지 않습니다.' };
}

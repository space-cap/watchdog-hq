export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://watchdog.co.kr'
).replace(/\/$/, '');

export const SITE_NAME = 'watchdog';
export const SITE_TITLE = 'watchdog — Developer-First 가용성 & Uptime 관제 플랫폼';
export const SITE_DESCRIPTION =
  '전 세계 분산 Go 노드(8.2MB 정적 바이너리)로 API·웹사이트 가용성을 밀리초 단위로 감시하고, 장애 발생 3초 이내에 카카오톡 알림톡과 슬랙·디스코드로 경보를 전송하는 한국형 SaaS 모니터링 플랫폼입니다.';
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@pl3.kr';

export const BUSINESS_INFO = {
  companyName: process.env.NEXT_PUBLIC_COMPANY_NAME?.trim() || '',
  ceoName: process.env.NEXT_PUBLIC_CEO_NAME?.trim() || '',
  businessRegNo: process.env.NEXT_PUBLIC_BUSINESS_REG_NO?.trim() || '',
  ecommerceRegNo: process.env.NEXT_PUBLIC_ECOMMERCE_REG_NO?.trim() || '',
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS?.trim() || '',
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE?.trim() || '',
  supportEmail: SUPPORT_EMAIL,
  privacyOfficerName: process.env.NEXT_PUBLIC_PRIVACY_OFFICER_NAME?.trim() || '',
  privacyOfficerContact:
    process.env.NEXT_PUBLIC_PRIVACY_OFFICER_CONTACT?.trim() || SUPPORT_EMAIL,
  hostingProvider:
    process.env.NEXT_PUBLIC_HOSTING_PROVIDER?.trim() || 'Vercel Inc.',
} as const;

/**
 * 10자리 사업자등록번호가 설정된 경우 공정거래위원회 통신판매사업자 정보 확인 팝업 URL을 반환합니다.
 */
export function getFtcBusinessInfoUrl(businessRegNo: string): string | null {
  const digits = businessRegNo.replace(/\D/g, '');
  if (digits.length !== 10) return null;
  return `https://www.ftc.go.kr/bizCommPop.do?wrkr_no=${digits}`;
}

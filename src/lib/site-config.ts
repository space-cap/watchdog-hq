export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://watchdog.co.kr'
).replace(/\/$/, '');

export const SITE_NAME = 'watchdog';
export const SITE_TITLE = 'watchdog — Developer-First 가용성 & Uptime 관제 플랫폼';
export const SITE_DESCRIPTION =
  '전 세계 분산 Go 노드(8.2MB 정적 바이너리)로 API·웹사이트 가용성을 밀리초 단위로 감시하고, 장애 발생 3초 이내에 카카오톡 알림톡과 슬랙·디스코드로 경보를 전송하는 한국형 SaaS 모니터링 플랫폼입니다.';
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@watchdog.co.kr';

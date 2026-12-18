export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Single source of truth for both the visible FAQ section and FAQPage JSON-LD schema.
 */
export const LANDING_FAQS: FaqItem[] = [
  {
    question: 'watchdog은 어떤 서비스인가요?',
    answer:
      'watchdog은 Go 기반 초경량 에이전트와 다중 리전 프로브를 통해 웹사이트·REST API·서버 리소스를 밀리초 단위로 감시하고, 장애 발생 3초 이내에 카카오톡 알림톡·슬랙·디스코드로 경보를 전달하는 한국형 SaaS 가용성 모니터링 플랫폼입니다.',
  },
  {
    question: '서버 장애 발생 시 카카오톡으로 바로 알림을 받을 수 있나요?',
    answer:
      '네. Starter(월 6,900원, 월 50건) 및 Business(월 27,000원, 월 300건) 플랜에서 국내 카카오 알림톡과 SMS 발송을 기본 지원합니다. 장애 감지 후 평균 3초 이내에 HTTP 상태 코드, 응답 지연시간, 원인 로그를 담당자 스마트폰으로 전송합니다.',
  },
  {
    question: '무료(Free) 플랜으로 어디까지 사용할 수 있나요?',
    answer:
      'Developer(Free) 플랜은 신용카드 등록 없이 월 0원으로 평생 무료 제공되며, 감시 대상 최대 2개, 5분 점검 주기, Slack 및 Discord 실시간 웹훅 알림을 무제한으로 이용할 수 있습니다.',
  },
  {
    question: '에이전트 설치 시 운영 중인 서버 성능에 부담을 주지 않나요?',
    answer:
      'watchdog 에이전트는 런타임 의존성이 없는 CGO-Free Go 정적 컴파일 싱글 바이너리로, 실행 파일 크기 8.2MB, 메모리 점유율 약 12.4MB, 시작 시간 14ms 수준으로 서버 부하 없이 백그라운드에서 동작합니다.',
  },
  {
    question: '일시적인 네트워크 장애로 오탐(False Positive) 알림이 오지는 않나요?',
    answer:
      '서울(ICN), 도쿄(NRT), 프랑크푸르트(FRA)에 배치된 다중 리전 프로브 노드가 교차 검증을 수행한 뒤 장애를 확정하므로, 단일 IDC나 특정 회선의 순간적인 패킷 손실로 인한 오탐 알림을 방지합니다.',
  },
  {
    question: 'UptimeRobot이나 BetterStack과 비교해 어떤 점이 다른가요?',
    answer:
      '해외 서비스와 달리 100% 한국어 콘솔과 국내 실무에 필수적인 카카오 알림톡·국내 SMS 알림을 기본 제공하며, HTTP 엔드포인트 헬스체크뿐만 아니라 Go 에이전트 기반 CPU·메모리·디스크 리소스 모니터링까지 하나의 콘솔에서 통합 관제할 수 있습니다.',
  },
  {
    question: '원격 모니터링 노드에 데이터베이스 접속 정보를 저장해야 하나요?',
    answer:
      '아니요. watchdog은 Zero-DB 보안 격리 아키텍처를 채택하여 원격 에이전트나 프로브 노드에 데이터베이스 비밀번호를 저장하지 않으며, SHA-256 Bearer 토큰 인증 API를 통해서만 단방향으로 메트릭을 전송합니다.',
  },
];

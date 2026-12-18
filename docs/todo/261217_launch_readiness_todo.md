# [할일 체크리스트] watchdog 정식 서비스 런칭 · 운영 점검 체크리스트

- **최초 작성일:** 2026-12-17 (최근 갱신: 2026-12-18)
- **대상:** `watchdog-hq` (`https://watchdog.pl3.kr`), `go-watchdog` (`140.245.64.172`), Oracle PostgreSQL (`134.185.117.166`)
- **목적:** 정식 공개·유료 SaaS 런칭 전후로 완료된 항목과 남은 보안·결제·SEO·운영 점검 항목 및 오픈 이후 고도화 백로그를 통합 관리한다.

---

## 진행 현황 요약

| 번호 | 항목 | 우선순위 | 상태 | 비고 |
| :---: | :--- | :---: | :---: | :--- |
| **1** | 일반 유저 `서버 리소스` 탭 비노출 및 API 접근 제한 | P0 | **완료** | 2026-12-17 반영 (`e76eac4`) |
| **2** | `/pricing` 업그레이드 문의 창구 추가 | P0 | **완료** | 2026-12-17 반영 (`support@pl3.kr` Cloudflare 라우팅) |
| **3** | 솔라피(Solapi) SMS 실연동 및 고정 IP 중계 | P1 | **완료** | 2026-12-17 반영 (`sms-relay.pl3.kr` 경유 SMS `2000` 정상 접수 확인; 알림톡 PFID는 추후 선택) |
| **4** | 실전 장애 → 알림 수신(Slack·SMS) → 복구 End-to-End 모의 테스트 | P0 | **대기** | Slack 웹훅 · 솔라피 SMS 실수신 및 `alert_logs` 확인 |
| **5** | 이용약관(`/terms`) · 개인정보처리방침(`/privacy`) 및 가입 동의 | P1 | **완료** | 2026-12-17 반영 (`e76eac4`) |
| **6** | 비밀번호 찾기(`/forgot-password`) 및 회원가입 봇 방어 | P1 | **완료** | 2026-12-17 반영 (`mail.pl3.kr` Resend 실발송 검증) |
| **7** | `suspended`(계정 정지) 로그인 · API · Go Checker 차단 | P1 | **완료** | 2026-12-17 반영 (`e76eac4`) |
| **8** | Google / GitHub OAuth 운영 도메인 콜백 · 검수 상태 확인 | P0 | **완료** | 2026-12-17 확인 (Google 프로덕션 단계 · DB 실가입 확인) |
| **9** | 상용 런칭 사업자 정보(푸터 · 약관 · PG 심사) 실값 반영 | P1 | **진행중** | `SiteFooter` · `BUSINESS_INFO` 구조 반영 완료, Vercel 실값 입력 대기 |
| **10** | 토스페이먼츠 기간제 단건 결제 및 원화(KRW) 전환 | P1 | **진행중** | SDK v2 · 결제 API · Oracle DB · 테스트 키 반영 완료, 테스트 결제 1회 및 라이브 키 전환 대기 |
| **11** | 구 Neon DB 콘솔 정리(프로젝트 삭제 또는 비밀번호 폐기) | P1 | **대기** | 코드·스크립트 제거 완료(`570b60b`), 콘솔 정리 권장 |
| **12** | 관리자 포털(`/ops/...`) 최종 보안 동작 검증 | P1 | **대기** | 404 격리, 2차 PIN 차단, 감사 로그, `noindex` 실확인 |
| **13** | 검색엔진(SEO/GEO) 등록 및 크롤링 실측 | P2 | **대기** | Google Search Console · 네이버 서치어드바이저 `sitemap.xml` 제출 |

---

## 세부 할일 체크리스트

### 1. 일반 유저 `서버 리소스` 탭 비노출 및 API 보호 *(완료)*
- [x] `src/components/DashboardClient.tsx`, `src/components/MobileMenu.tsx`에서 마스터 토큰(`AUTH_TOKEN`) 관리자 외 일반 로그인 사용자에게 `서버 리소스` 탭 숨김 처리 (`e76eac4`)
- [x] `src/app/api/agents/status/route.ts`에서 마스터 토큰 또는 DB `role = 'admin'` 계정만 접근 가능하도록 제한 (`e76eac4`)

### 2. `/pricing` 업그레이드 신청 문의 창구 보완 *(완료)*
- [x] `src/lib/site-config.ts`에 `SUPPORT_EMAIL`(`NEXT_PUBLIC_SUPPORT_EMAIL`) 추가 및 `src/components/PricingClient.tsx` 모달에 문의 이메일 · `이메일 문의(mailto:)` 버튼 추가 (`e76eac4`)
- [x] **운영 설정:** Cloudflare Email Routing(`support@pl3.kr`) 구성 및 `.env`/`.env.local` · Vercel `watchdog-hq` Production(`NEXT_PUBLIC_SUPPORT_EMAIL="support@pl3.kr"`) · `site-config.ts` 기본값 반영 및 실발송 테스트 완료 (HTTP 200)

### 3. 솔라피(Solapi) SMS 실연동 및 고정 IP 중계 *(완료)*
- [x] 솔라피 콘솔에서 고정 IP(`140.245.64.172`) 등록 후 API Key / Secret 발급 및 발신번호(`SOLAPI_SENDER_PHONE`) 사전등록 완료
- [x] Oracle VM(`140.245.64.172`) Nginx 리버스 프록시(`sms-relay.pl3.kr`, `X-Relay-Secret` 검증) 구성 및 `403`/`404` 보안 검증 완료
- [x] `src/lib/notifier.ts` 고정 IP 중계(`SOLAPI_API_URL`, `SOLAPI_RELAY_SECRET`), EUC-KR 90바이트 이하 SMS 단문 포맷 및 `/api/alerts/test` 상세 오류 반환 반영
- [x] Vercel Production & `.env.local` 환경변수 동기화 및 `sms-relay.pl3.kr` 경유 실발송 테스트 완료 (HTTP 200, Solapi `statusCode: 2000`)
- [ ] *(선택 확장)* 추후 카카오 알림톡 병행 필요 시 비즈니스 채널(PFID) 연동 및 `templateId` 매핑 추가

### 4. 실전 장애 → 알림 수신(Slack·SMS) → 복구 End-to-End 모의 테스트
- [ ] 테스트용 헬스체크 대상 등록 (또는 임시 테스트 서버 중단)
- [ ] `fail_threshold` 횟수만큼 연속 실패 후 대시보드 `OFFLINE` 표시 및 Slack 웹훅 · 솔라피 SMS 실제 장애 경보 수신 확인
- [ ] 테스트 대상 복구 후 `ONLINE` 복귀 및 Slack · SMS 복구(`RECOVERED`) 알림 수신 확인
- [ ] 대시보드 `알림 이력` 모달 및 DB `alert_logs`에 성공 로그 적재 확인

### 5. 이용약관(`/terms`) · 개인정보처리방침(`/privacy`) 및 가입 동의 *(완료)*
- [x] `src/app/terms/page.tsx` (`/terms`) 및 `src/app/privacy/page.tsx` (`/privacy`) 작성 및 푸터·`sitemap.xml` 연결 (`e76eac4`)
- [x] `src/app/register/page.tsx` 필수 동의 체크박스 및 `src/app/api/auth/register/route.ts` 서버 검증 추가 (`e76eac4`)
- [ ] **최종 검토:** 실제 운영 주체(상호·이메일 등) 정보 반영 필요 시 약관 문구 최종 검수

### 6. 비밀번호 찾기/재설정 및 회원가입 봇 방어 *(완료)*
- [x] `password_reset_tokens`, `auth_rate_limits` 테이블(만료 시각 30분·일회용 SHA-256 해시 토큰·DB 원자적 Rate Limit) 설계 및 생성
- [x] `src/lib/mailer.ts` 이메일 발송기 구현 (`RESEND_API_KEY` HTTP API 및 `nodemailer` SMTP 이중 지원)
- [x] `/forgot-password`, `/reset-password` UI + `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` API 구현 및 `src/components/LoginFormClient.tsx` 연결
- [x] `src/app/api/auth/register/route.ts` 및 `src/app/register/page.tsx`에 DB 기반 IP Rate Limit(15분 5회) 및 허니팟 봇 방어 적용
- [x] **운영 설정:** Vercel `watchdog-hq` Production 환경변수에 `RESEND_API_KEY` + `MAIL_FROM="watchdog <noreply@mail.pl3.kr>"` 등록 및 실발송 테스트 완료 (HTTP 200)

### 7. `suspended`(계정 정지) 실효성 적용 *(완료)*
- [x] `src/lib/auth.ts`에서 일반 로그인 및 Google/GitHub OAuth 로그인 시 `subscriptions.status === 'suspended'` 차단 (`e76eac4`)
- [x] `src/app/page.tsx`, `DashboardClient.tsx`, `/api/health/targets`, `/api/alerts/channels`, `/api/alerts/test`에서 정지 계정 접근/수정 차단 (`e76eac4`)
- [x] `src/app/api/checker/targets/route.ts`에서 `suspended` 계정의 감시 대상은 Go Checker 동기화 목록에서 자동 제외 (`e76eac4`)

### 8. Google / GitHub OAuth 운영 도메인 콜백 · 검수 상태 확인 *(완료)*
- [x] **GitHub OAuth App:** 실가입 확인 완료 (`hong.git@yahoo.com`) *(대표 도메인 `https://watchdog.pl3.kr/api/auth/callback/github` 기준)*
- [x] **Google OAuth 콜백 · 실가입:** 실가입 확인 완료 (`mobilenjoy@gmail.com`) *(리디렉션 URI `https://watchdog.pl3.kr/api/auth/callback/google`)*
- [x] **Google Cloud Console 최종 확인:** 앱 도메인(`https://watchdog.pl3.kr`, `/privacy`, `/terms`), 승인된 도메인(`pl3.kr`) 반영 및 **프로덕션 게시(In production)** 확인 완료 (2026-12-17)

### 9. 상용 런칭 사업자 정보(푸터 · 약관 · PG 심사) 실값 반영 *(진행중)*
- [x] `src/lib/site-config.ts`(`BUSINESS_INFO`, `getFtcBusinessInfoUrl`) 및 공통 푸터 `src/components/SiteFooter.tsx` 구축, `DashboardClient.tsx`·`PublicPageShell.tsx` 통합 (`개인정보처리방침` 강조, 고객문의·책임자·호스팅사 `Vercel Inc.` 기본 표기)
- [x] `/privacy` · `/terms` 페이지에 운영 주체 및 개인정보보호책임자 연동
- [ ] **운영 설정:** 사업자등록 및 통신판매업 신고 완료 후 Vercel `watchdog-hq` Production 환경변수(`NEXT_PUBLIC_COMPANY_NAME`, `NEXT_PUBLIC_CEO_NAME`, `NEXT_PUBLIC_BUSINESS_REG_NO`, `NEXT_PUBLIC_ECOMMERCE_REG_NO`, `NEXT_PUBLIC_BUSINESS_ADDRESS`, `NEXT_PUBLIC_SUPPORT_PHONE`, `NEXT_PUBLIC_PRIVACY_OFFICER_NAME`, `NEXT_PUBLIC_PRIVACY_OFFICER_CONTACT`) 등록 및 재배포

### 10. 토스페이먼츠 기간제 단건 결제 및 원화(KRW) 요금제 전환 *(진행중)*
- [x] DB 스키마(`payment_orders`, `plan_policies.monthly_price_krw`: Starter `6,900원`, Business `27,000원`) 및 `getUserSubscriptionState` 만료 검증 적용
- [x] `@tosspayments/tosspayments-sdk` v2 연동, `/api/billing/checkout` · `/api/billing/confirm` · `/api/billing/history` 및 `/billing/success` · `/billing/fail` 구현
- [x] `/pricing` (1개월/12개월 토스 결제), `/settings` (만료일·결제 내역·영수증), `/terms` (환불·청약철회 조항), 랜딩·비교표·FAQ·`JsonLd`(`KRW`)·`llms*.txt` 원화 통일
- [x] `.env.local` 및 Vercel `watchdog-hq` Production에 토스 테스트 키(`NEXT_PUBLIC_TOSS_CLIENT_KEY`, `TOSS_SECRET_KEY`, `TOSS_SECURITY_KEY`) 등록 및 `confirm` API 인증 확인
- [ ] **브라우저 테스트 결제 1회 확인:** `/pricing`에서 테스트 카드로 결제 완료 → `/billing/success` → DB `subscriptions` 등급/만료일 갱신 및 `/settings` 영수증 확인
- [ ] **상용 전환 시:** PG 심사 완료 후 토스페이먼츠 라이브 키(`live_ck_...` / `live_sk_...`)로 교체 및 재배포

### 11. 구 Neon DB 콘솔 정리 *(코드 제거 완료 · 콘솔 작업 대기)*
- [x] `src/lib/db.ts`, `scripts/*.mjs` 4종, `.env.example`·`.env.local` 내 하드코딩된 Neon DB 접속 정보 제거 (`570b60b`)
- [ ] **콘솔 작업:** 과거 Git 커밋 이력에 구 접속 문자열이 남아 있으므로 Neon 콘솔에서 구 프로젝트 삭제 또는 비밀번호 폐기

### 12. 관리자 포털(`/ops/...`) 최종 보안 동작 검증
- [ ] 잘못된 슬러그(`/admin`, `/ops/wrong-key`) 접속 시 `404 Not Found` 반환 확인
- [ ] 비로그인 또는 일반 유저(`role = 'user'`)가 정확한 `ADMIN_PORTAL_KEY`로 접근해도 `404 Not Found` 반환 확인
- [ ] 관리자 계정이라도 2차 PIN 인증 전 `/api/ops/*` 호출 차단(`401`/`404`) 확인
- [ ] 요금제 변경·타겟 비활성화·파티션 동기화 실행 시 `admin_audit_logs` 적재 및 `noindex, nofollow` 확인

### 13. 검색엔진(SEO/GEO) 등록 및 크롤링 실측
- [ ] `https://watchdog.pl3.kr` 기준 Google Search Console 및 네이버 서치어드바이저 소유 확인 후 `sitemap.xml` 제출
- [ ] `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/opengraph-image` 응답 및 Google Rich Results (`SoftwareApplication`, `FAQPage` KRW 기준) 검증

---

## 정식 오픈 이후 고도화 백로그 (Phase 4 / 선택)

- [ ] **관리자(`/ops`) 결제 내역 · 원클릭 환불 탭:** 전체 `payment_orders` 매출 조회 및 토스페이먼츠 취소 API 연동
- [ ] **카카오 알림톡 병행 연동:** 카카오 비즈니스 채널(PFID) 및 장애·복구 템플릿 검수 후 `SOLAPI_ALIMTALK_PFID` · `templateId` 매핑
- [ ] **고객용 공개 상태 페이지 (`/status/[slug]`):** 외부 공유용 가동률 페이지 및 `Powered by watchdog` 바이럴 링크 제공
- [ ] **서버 리소스 탭(`AgentMonitorTab`) 멀티테넌트 분리:** 고객별 에이전트 키 발급 및 CPU·RAM·Disk 모니터링 개방
- [ ] **월 자동 정기결제(빌링키):** 단건 결제 운영 안정화 및 PG 정기과금 심사 후 선택 확장

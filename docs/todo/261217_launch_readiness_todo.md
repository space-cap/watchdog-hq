# [할일 체크리스트] watchdog 정식 서비스 오픈 전 8가지 보완 사항

- **작성일:** 2026-12-17
- **대상:** `watchdog-hq` (`https://watchdog-hq.vercel.app`), `go-watchdog` (`140.245.64.172`), Oracle PostgreSQL (`134.185.117.166`)
- **목적:** 베타 오픈 이후 불특정 다수 대상 정식 공개·유료 SaaS 런칭 전에 누락되거나 확인이 필요한 8가지 항목을 체크리스트로 관리한다.

---

## 진행 현황 요약

| 번호 | 항목 | 우선순위 | 상태 | 비고 |
| :---: | :--- | :---: | :---: | :--- |
| **1** | 일반 유저 `서버 리소스` 탭 비노출 및 API 접근 제한 | P0 | **완료** | 2026-12-17 반영 (`e76eac4`) |
| **2** | `/pricing` 업그레이드 문의 창구 추가 | P0 | **완료** | 2026-12-17 반영 (`support@pl3.kr` Cloudflare 라우팅) |
| **3** | 카카오 알림톡/SMS 실연동(`Solapi`) 및 `templateId` 보완 | P1 | **대기** | 키·채널·템플릿 승인 후 코드 매핑 |
| **4** | 실전 장애 → 알림 수신 → 복구 End-to-End 모의 테스트 | P0 | **대기** | Slack 웹훅 실제 수신 및 `alert_logs` 확인 |
| **5** | 이용약관(`/terms`) · 개인정보처리방침(`/privacy`) 및 가입 동의 | P1 | **완료** | 2026-12-17 반영 (`e76eac4`) |
| **6** | 비밀번호 찾기(`/forgot-password`) 및 회원가입 봇 방어 | P1 | **완료** | 2026-12-17 반영 (`mail.pl3.kr` Resend 실발송 검증) |
| **7** | `suspended`(계정 정지) 로그인 · API · Go Checker 차단 | P1 | **완료** | 2026-12-17 반영 (`e76eac4`) |
| **8** | Google / GitHub OAuth 운영 도메인 콜백 · 검수 상태 확인 | P0 | **진행 중** | DB 가입·콜백 확인 완료 · Google 콘솔 프로덕션 게시 확인만 남음 |

---

## 세부 할일 체크리스트

### 1. 일반 유저 `서버 리소스` 탭 비노출 및 API 보호 *(완료)*
- [x] `src/components/DashboardClient.tsx`, `src/components/MobileMenu.tsx`에서 마스터 토큰(`AUTH_TOKEN`) 관리자 외 일반 로그인 사용자에게 `서버 리소스` 탭 숨김 처리 (`e76eac4`)
- [x] `src/app/api/agents/status/route.ts`에서 마스터 토큰 또는 DB `role = 'admin'` 계정만 접근 가능하도록 제한 (`e76eac4`)

### 2. `/pricing` 업그레이드 신청 문의 창구 보완 *(완료)*
- [x] `src/lib/site-config.ts`에 `SUPPORT_EMAIL`(`NEXT_PUBLIC_SUPPORT_EMAIL`) 추가 및 `src/components/PricingClient.tsx` 모달에 문의 이메일 · `이메일 문의(mailto:)` 버튼 추가 (`e76eac4`)
- [x] **운영 설정:** Cloudflare Email Routing(`support@pl3.kr`) 구성 및 `.env`/`.env.local` · Vercel `watchdog-hq` Production(`NEXT_PUBLIC_SUPPORT_EMAIL="support@pl3.kr"`) · `site-config.ts` 기본값 반영 및 실발송 테스트 완료 (HTTP 200)

### 3. 카카오 알림톡 / SMS 실연동 (`Solapi`) 및 `templateId` 보완
- [ ] 솔라피(Solapi) 콘솔에서 API Key / Secret 발급, 발신번호 등록 및 카카오 비즈니스 채널(PFID) 연동
- [ ] 카카오 알림톡 템플릿(장애 발생 / 정상 복구) 검수 승인 및 `SOLAPI_ALIMTALK_TEMPLATE_ID` 확보
- [ ] `src/lib/notifier.ts` `sendSolapiWithResult`의 `kakaoOptions`에 `templateId` 및 `variables` 매핑 보완 (필요 시 환경변수 미설정 상태 UI 사전 안내)
- [ ] Vercel Production 환경변수(`SOLAPI_API_KEY`, `SOLAPI_API_SECRET`, `SOLAPI_SENDER_PHONE`, `SOLAPI_ALIMTALK_PFID` 등) 실키 교체 및 1건 실발송 테스트

### 4. 실전 장애 → 알림 수신 → 복구 End-to-End 모의 테스트
- [ ] 테스트용 헬스체크 대상 등록 (또는 임시 테스트 서버 중단)
- [ ] `fail_threshold` 횟수만큼 연속 실패 후 대시보드 `OFFLINE` 표시 및 Slack 웹훅 실제 장애 경보 수신 확인
- [ ] 테스트 대상 복구 후 `ONLINE` 복귀 및 Slack 복구(`RECOVERED`) 알림 수신 확인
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

### 8. Google / GitHub OAuth 운영 도메인 콜백 · 검수 상태 확인 *(실가입·콜백 확인 완료 · Google 게시상태 확인만 남음)*
- [x] **GitHub OAuth App:** `https://watchdog-hq.vercel.app/api/auth/callback/github` 등록 및 DB(`users`, `subscriptions`) 실가입 확인 완료 (`hong.git@yahoo.com`, `2026-12-15 07:38 UTC`, `has_password: false`)
- [x] **Google OAuth 콜백 · 실가입:** `https://watchdog-hq.vercel.app/api/auth/callback/google` 연동 및 DB(`users`, `subscriptions`) 실가입 확인 완료 (`mobilenjoy@gmail.com`, `2026-12-15 07:50 UTC`, `has_password: false`)
- [ ] **Google Cloud Console 최종 확인:** OAuth 동의 화면이 *테스트 모드(Testing)* 가 아닌 **프로덕션 게시(In production)** 상태인지 확인 *(홈페이지 `https://watchdog-hq.vercel.app`, 개인정보처리방침 `/privacy`, 이용약관 `/terms` 링크 등록)*

# [작업계획서] watchdog 상용 런칭 마무리 · 안정화 · 고도화 계획

- **작성일:** 2026-12-15
- **대상 프로젝트:** `watchdog-hq` (Next.js / Vercel / PostgreSQL), `go-watchdog` (`watchdog-checker`)
- **목적:** 인프라(Vercel + 오라클 DB + 오라클 Go Checker) 연동 이후 정식 상용 서비스를 안정적으로 오픈하기 위한 **버그 수정, 핵심 기능 보완, 보안/백업 자동화** 로드맵을 정의한다.

---

## 1. 전체 로드맵 요약

| 우선순위 | 단계 | 핵심 목표 | 주요 대상 |
| :---: | :--- | :--- | :--- |
| **P0 (즉시)** | **Phase 1: 안정화 & 환경 정렬** *(완료)* | 알림 유실 방지, OAuth 에러 차단, 배포·환경변수 동기화 | `report/route.ts`, `notifier.ts`, `login`, Vercel, Checker |
| **P1 (핵심)** | **Phase 2: 제품 완성도 강화** *(완료)* | 상세 통계 모달, 연속 실패 임계치·알림 이력, 마이페이지 | `TargetStatsModal`, `alert_logs`, `/settings` |
| **P1 (운영)** | **Phase 3: 인프라 · 보안 · 백업** *(완료)* | DB 일일 백업, 파티션 크론 무인화, 운영 시크릿 교체 | OCI VM cron, `pg_dump`, 환경변수 |
| **P2 (확장)** | **Phase 4: SaaS 수익화 & 바이럴** | 공개 상태 페이지, 토스페이먼츠 결제, 에이전트 멀티테넌트 | `/status/[slug]`, 결제 웹훅, `AgentMonitorTab` |

---

## 2. Phase 1 — 즉시 수정 및 운영 환경 정렬 (P0) *(완료)*

### 2.1 Vercel 서버리스 알림 발송 유실 방지 (`await` 보강) *(완료)*
* **현황:** `src/app/api/checker/report/route.ts`에서 `triggerTransitionAlert(item)`을, `src/lib/notifier.ts`에서 `sendSlackNotification` / `sendDiscordNotification` / `sendSolapiNotification`을 `await` 없이 호출하고 있습니다.
* **위험:** Vercel 서버리스 함수는 `NextResponse.json(...)` 반환 직후 실행 컨텍스트가 종료될 수 있어, 실제 장애 발생 시 외부 웹훅/알림톡 발송이 완료되기 전에 중단될 수 있습니다.
* **개선:**
  * `dispatchAlerts(...)`가 모든 채널 Promise를 모아 `await Promise.allSettled(...)`로 대기하도록 변경합니다.
  * `POST /api/checker/report`에서도 상태 전이 알림 Promise 배열을 `await Promise.allSettled(...)`로 완료 후 응답(또는 `next/server`의 `after()` 활용)합니다.
  * `src/lib/notifier.ts` 142행의 `[watchdog-hq 알림]` 문구를 `[watchdog 알림]`으로 통일합니다.

### 2.2 타겟 등록 한도 계산 정확도 & 수정(PATCH) 기능 *(완료)*
* `src/app/api/health/targets/route.ts`에서 플랜별 개수 제한 시 `AND is_active = true` 기준으로 활성 타겟만 집계하고, `PATCH /api/health/targets` · `APICard` 수정 버튼 · `RegisterModal` 수정 모드를 추가해 기존 이력(`ON DELETE CASCADE`) 유실 없이 이름/URL/주기/타임아웃을 변경할 수 있도록 구현합니다.

### 2.3 미설정 소셜 OAuth 버튼 노출 방어 *(완료)*
* **현황:** `GOOGLE_CLIENT_ID` / `GITHUB_CLIENT_ID`가 플레이스홀더(`your-...`)인 상태에서도 `/login`에 소셜 로그인 버튼이 그대로 노출되어 클릭 시 OAuth 오류가 발생합니다.
* **개선:** 서버에서 실제 유효한 OAuth 키가 설정된 프로바이더 여부만 클라이언트로 전달해, 미설정 프로바이더 버튼은 숨기거나 *"준비 중"* 안내로 대체합니다.

### 2.4 배포 · 환경변수 최종 동기화 체크 *(완료)*
* **Go Checker 배치 버전 반영:** `h:\lee\go-watchdog`에서 `.\deploy_checker.bat` 실행해 `140.245.64.172`에 Phase 2 배치 전송 바이너리(`3초/50건`) 배포.
* **Vercel Environment Variables 동기화:**
  * `ADMIN_PORTAL_KEY`, `ADMIN_EMAILS`, `ADMIN_PIN` 등록 후 Redeploy (`https://watchdog-hq.vercel.app/ops/...` 활성화).
  * `NEXT_PUBLIC_SITE_URL="https://watchdog-hq.vercel.app"` (또는 연결할 커스텀 도메인) 지정해 `sitemap.xml` / `canonical` URL 일치.

---

## 3. Phase 2 — 핵심 제품 기능 고도화 (P1) *(완료)*

### 3.1 타겟 상세 통계 모달 (`GET /api/health/stats` 시각화) *(완료)*
* **배경:** Phase 4에서 `health_hourly_stats` 테이블과 `/api/health/stats` API는 이미 구현 완료되었으나, 프론트엔드 UI 연결이 아직 없습니다.
* **구현:**
  * `APICard` 클릭(또는 `통계 보기` 버튼) 시 `TargetStatsModal` 열기
  * 기간 전환 탭 (`24시간` / `7일` / `30일`)
  * 상단 KPI: 전체 가동률(`99.98%`), 총 점검 횟수, 평균/최대 응답속도(`ms`)
  * 시간별 가동률/지연시간 바 차트 렌더링

### 3.2 연속 실패 임계치(Retries) & 알림 발송 이력 (`alert_logs`) *(완료)*
* **오탐 방지 (`fail_threshold`):**
  * `health_targets`에 `fail_threshold INTEGER DEFAULT 2` 컬럼 추가 (1~5회 선택 가능).
  * 순간적인 네트워크 지연으로 1회 실패 시 바로 알리지 않고, N회 연속 실패 확정 시에만 `OFFLINE` 경보를 발송합니다.
* **알림 발송 이력 (`alert_logs` 테이블 신설):**
  * 컬럼: `id`, `target_id`, `user_id`, `channel_type`, `destination`, `event_type` (`DOWN` / `RECOVERED`), `is_success`, `error_message`, `sent_at`
  * `notifier.ts`에서 실제 발송 결과를 기록하고, 콘솔 내 `알림 이력` 모달/탭에서 발송 성공·실패 내역 조회 제공.

### 3.3 사용자 마이페이지 (`/settings`) *(완료)*
* **기능:**
  * 닉네임 수정 및 비밀번호 변경 (`Credentials` 가입 사용자)
  * 현재 요금제(`Free` / `Starter` / `Business`), 등록 타겟 사용량(`현재/최대`), 최소 점검 주기 확인
  * 회원 탈퇴 처리 (본인 데이터 정리 및 로그아웃)

---

## 4. Phase 3 — 인프라 · 보안 · 백업 자동화 (P1) *(완료)*

### 4.1 오라클 DB (`134.185.117.166`) 일일 자동 백업 *(완료)*
* DB 서버(`134.185.117.166`)와 분리된 `140.245.64.172` VM(`/home/ubuntu/db-backups/dumps/`)에 교차 저장 방식으로 PostgreSQL 17(`postgres:17-alpine`) 기반 일일 `pg_dump -Fc` 스크립트(`/home/ubuntu/db-backups/backup_postgres.sh`) 배포 및 `crontab` 등록 (`0 18 * * *` = 매일 새벽 03:00 KST, 최근 14일분 보관 로테이션).
* 복구 리허설(`pg_restore`) 1회 검증 완료 (`watchdogdb_20261216_173137.dump` → 임시 PostgreSQL 17 컨테이너 복원 및 테이블 행 수 일치 확인).

### 4.2 월별 파티션 관리 크론 자동화 *(완료)*
* `140.245.64.172` `crontab`에 매월 1일 `POST /api/cron/partitions` 실행 스크립트(`/home/ubuntu/db-backups/sync_partitions.sh`, `CRON_SECRET` 분리 보관) 등록 완료 (`0 1 1 * *`).

### 4.3 정식 오픈 전 운영 보안 시크릿 로테이션 *(완료)*
* 32바이트(64자 hex) 랜덤 시크릿으로 일괄 교체 및 동기화 완료:
  * `CHECKER_TOKEN` (Vercel Production ↔ `.env`/`.env.local` ↔ `140.245.64.172` `/home/ubuntu/watchdog-checker/config.json`)
  * `AUTH_TOKEN`, `NEXTAUTH_SECRET`, `CRON_SECRET` (Vercel Production · 로컬 환경파일 · 파티션 크론 동기화)

---

## 5. Phase 4 — SaaS 확장 & 바이럴 기능 (P2)

### 5.1 고객용 공개 상태 페이지 (`/status/[slug]`)
* 각 고객(또는 Business 플랜)이 자신의 감시 대상 가동률을 외부 방문자에게 공유할 수 있는 공개 페이지 제공.
* 민감한 내부 엔드포인트 URL은 비공개 옵션으로 가릴 수 있으며, 페이지 하단에 `Powered by watchdog` 링크를 배치해 자연 바이럴 유입 확보.

### 5.2 결제 시스템 연동 (토스페이먼츠 / 포트원)
* 요금제 업그레이드 버튼 → 결제창 연동 → 결제 성공 웹훅 검증 → `subscriptions` 테이블 자동 갱신 (`Free → Starter / Business`) + `admin_audit_logs` 또는 결제 이력 테이블 기록.

### 5.3 서버 리소스 탭(`AgentMonitorTab`) 멀티테넌트 분리
* 현재 `GET /api/agents/status`는 단일 `GO_SERVER_URL` 전체 목록을 중계합니다.
* SaaS 다중 사용자 환경에 맞게 일반 회원에게는 안내 배너/비노출 처리하거나, 사용자별 에이전트 키 발급 및 테넌트별 필터링 구조로 분리합니다.

---

## 6. 최종 런칭 체크리스트

- [x] **Phase 1 완료:** 알림 `await` 적용, OAuth 미설정 방어, Checker 배치 버전 배포, Vercel 환경변수(`ADMIN_*`, `NEXT_PUBLIC_SITE_URL`) 적용 *(2026-12-16 완료)*
- [x] **Phase 2 완료:** `TargetStatsModal` 그래프, `alert_logs` 이력, `fail_threshold`, `/settings` 마이페이지 구현 *(2026-12-16 완료)*
- [x] **Phase 3 완료:** 오라클 DB 일일 `pg_dump` 백업, 월별 파티션 크론 등록, 운영 시크릿 로테이션 완료 *(2026-12-16 완료)*
- [ ] **실전 장애 모의 테스트:** 테스트 API 중단 시 3초~10초 내 대시보드 `OFFLINE` 전환 + Slack/카카오 알림톡 실제 수신 + 복구 알림까지 End-to-End 1회 검증

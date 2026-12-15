# [설계 계획서] 보안 강화 운영자 콘솔(Hidden Ops Portal) 구축 계획

- **작성일:** 2026-12-15
- **대상 프로젝트:** `watchdog-hq` (Next.js / PostgreSQL)
- **목적:** 상용 서비스 운영에 필요한 회원·요금제·전체 타겟·DB 파티션 관리 기능을 제공하되, 추측 가능한 `/admin` 경로를 배제하고 다층 보안(Defense in Depth)이 적용된 비공개 운영자 콘솔을 설계한다.

---

## 1. 왜 `/admin` 경로를 쓰지 않는가? (보안 원칙)

* **자동화 봇 표적 회피:** `/admin`, `/administrator`, `/wp-admin` 같은 표준 경로는 취약점 스캐너와 무차별 대입(Brute-force) 봇의 1차 공격 대상입니다.
* **은닉(Obscurity) + 실체적 방어(Defense in Depth) 결합:**
  1. **비공개 URL 경로:** 환경변수로 관리되는 예측 불가능한 슬러그 경로 사용 (`/ops/<ADMIN_PORTAL_SLUG>` 또는 `/<SECRET_PORTAL_PATH>`)
  2. **존재 자체 은닉 (`404` 응답):** 비인증자·일반 회원·잘못된 슬러그 접근 시 `401`/`403` 대신 **`404 Not Found`**(`notFound()`)를 반환해 관리자 페이지의 존재 여부 자체를 노출하지 않음
  3. **이중 권한 교차 검증:** DB `users.role = 'admin'` **AND** 서버 환경변수 `ADMIN_EMAILS` 화이트리스트 동시 충족 시에만 허용
  4. **감사 로그 및 Rate Limit:** 모든 관리자 변경 작업(요금제 변경, 타겟 삭제, 파티션 조작)을 DB `admin_audit_logs`에 영구 기록

---

## 2. 비공개 URL 라우팅 및 검색 차단 설계

### 2.1 동적 비공개 경로 구조
* **라우트 위치:** `src/app/ops/[portalKey]/page.tsx`
* **환경변수:** `ADMIN_PORTAL_KEY` (예: 최소 16자 이상의 랜덤 슬러그, 미설정 시 해당 라우트 비활성화하여 무조건 `404` 반환)
* **검증 흐름:**
  1. URL 파라미터 `portalKey`가 `process.env.ADMIN_PORTAL_KEY`와 **타이밍 공격 방지 비교(`crypto.timingSafeEqual`)**로 일치하지 않으면 즉시 `notFound()`
  2. NextAuth 세션이 없거나, `ADMIN_EMAILS` + DB `role === 'admin'` 검증 실패 시에도 `403`이 아닌 **`notFound()` (404)** 반환
  3. 헤더/랜딩/네비게이션바 등 일반 유저 화면 어디에도 이 링크를 노출하지 않음 (운영자 북마크 전용)

### 2.2 크롤링 및 인덱싱 차단
* `src/app/robots.ts`: `disallow: ['/api/', '/ops/']` 추가
* `src/app/ops/[portalKey]/layout.tsx`: `robots: { index: false, follow: false, nocache: true }` 메타데이터 적용
* `src/app/sitemap.ts`: 운영자 경로 제외 유지

---

## 3. 다층 인증 및 보안 제어 (Defense in Depth)

```text
[운영자 접속: GET /ops/<ADMIN_PORTAL_KEY>]
       │
       ├── 1단계: portalKey === process.env.ADMIN_PORTAL_KEY ?  ──(No)──▶ 404 Not Found
       │
       ├── 2단계: NextAuth 로그인 세션 유효한가 ?                 ──(No)──▶ 404 Not Found
       │
       ├── 3단계: email ∈ ADMIN_EMAILS && DB role == 'admin' ?   ──(No)──▶ 404 Not Found
       │
       ├── 4단계: 2차 관리자 패스프레이즈(ADMIN_PIN) 검증 통과 ?   ──(No)──▶ 2차 인증 폼 표시
       │          (HttpOnly, Secure, SameSite=Strict, TTL 2시간 쿠키 발급)
       │
       └── 통과 ──▶ 운영자 콘솔 렌더링 및 /api/ops/* 사용 허용
```

### 3.1 API 공통 보안 가드 (`src/lib/ops-auth.ts`)
* 모든 `/api/ops/*` 엔드포인트는 진입 시 공통 `requireOpsAdmin(request)` 함수를 호출합니다.
* 검증 항목:
  1. NextAuth JWT 세션 검증
  2. `email`이 `process.env.ADMIN_EMAILS`(쉼표 구분)에 포함되어 있는지 확인
  3. DB `users` 테이블에서 실시간으로 `role = 'admin'` 재확인 *(권한 박탈 즉시 반영)*
  4. 2차 인증 쿠키(`ops_session`, HMAC 서명 + 만료 2시간) 검증
  5. CSRF 방어: `Origin`/`Referer` 검증 및 `SameSite=Strict`

### 3.2 로그인/2차 인증 Brute-Force 방어
* 동일 IP 또는 동일 계정에서 `ADMIN_PIN` 5회 연속 실패 시 15분간 차단(인메모리 또는 DB/Redis 카운터) 및 경고 로그 기록.

---

## 4. DB 스키마 확장 (`scripts/init.sql` & 마이그레이션)

### 4.1 `users` 테이블 컬럼 추가
```sql
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user';
```
* 일반 회원가입(`POST /api/auth/register`) 시에는 항상 `'user'`로 고정되며, 요청 본문에 `role`이 들어와도 무시합니다.
* 운영자 계정 승격은 DB 직접 쿼리 또는 전용 CLI 스크립트(`scripts/grant_admin.mjs <email>`)를 통해서만 수행합니다.

### 4.2 운영자 감사 로그 테이블 (`admin_audit_logs`)
```sql
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    admin_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_email VARCHAR(255) NOT NULL,
    action VARCHAR(100) NOT NULL,         -- 예: 'UPDATE_USER_PLAN', 'DISABLE_TARGET', 'SYNC_PARTITIONS'
    target_type VARCHAR(50) NOT NULL,     -- 예: 'user', 'health_target', 'partition'
    target_id VARCHAR(100),
    detail JSONB,                         -- 변경 전/후 값 (예: {"from":"Free","to":"Starter"})
    ip_address VARCHAR(64),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created ON admin_audit_logs(created_at DESC);
```

---

## 5. 운영자 콘솔 기능 명세 (UI & API)

### 5.1 탭 1: 전체 현황 (Overview & Telemetry)
* **API:** `GET /api/ops/overview`
* **표시 지표:**
  * 총 가입자 수 및 플랜별 분포(`Free` / `Starter` / `Business`)
  * 전체 활성 감시 타겟 수 (`ONLINE` / `OFFLINE` / `PENDING`)
  * 최근 1시간·24시간 누적 체크 건수 및 전체 평균 응답속도 (`health_hourly_stats` 활용)
  * **Go Checker 생존 상태:** `health_logs`의 가장 최근 `timestamp`를 기준으로 Checker 노드가 정상 보고 중인지(`마지막 보고 N초 전`) 표시

### 5.2 탭 2: 회원 및 요금제 관리 (Users & Plans)
* **API:**
  * `GET /api/ops/users?q=&plan=` (이메일/이름 검색, 플랜 필터, 등록 타겟 수 함께 집계)
  * `PATCH /api/ops/users/[id]/plan` (`plan_tier`: `Free` | `Starter` | `Business`, `status`: `active` | `suspended`)
* **기능:**
  * 무통장 입금 또는 B2B 계약 고객의 요금제를 즉시 승격(`Free → Starter/Business`)
  * 변경 시 `subscriptions` 테이블 갱신 + `admin_audit_logs` 기록

### 5.3 탭 3: 전체 감시 타겟 관제 (Global Targets)
* **API:**
  * `GET /api/ops/targets?status=&q=`
  * `PATCH /api/ops/targets/[id]` (`is_active` 토글 — 악성/오남용 URL 즉시 중지)
  * `DELETE /api/ops/targets/[id]`
* **표시 항목:** 타겟 명칭, 실제 URL, 소유자 이메일, 플랜, 점검 주기, 현재 상태, 최근 지연시간, `is_active` 스위치

### 5.4 탭 4: 시스템 · DB 파티션 · 감사 로그 (System & Audit)
* **API:**
  * `GET /api/ops/partitions` (`pg_inherits` 기반 파티션 목록 및 각 파티션 행 수/용량 `pg_total_relation_size` 조회)
  * `POST /api/ops/partitions/sync` (`syncHealthLogPartitions(6, 3)` 실행 및 감사 로그 기록)
  * `GET /api/ops/audit-logs` (최근 관리자 작업 이력 조회)

---

## 6. 환경변수 추가 목록 (`.env` / `.env.local` / Vercel)

```env
# 비공개 운영자 콘솔 URL 키 (16자 이상 랜덤 문자열 권장, 미설정 시 콘솔 비활성)
ADMIN_PORTAL_KEY="ops-9f4k2m8x7p3q1w6z"

# 관리자 허용 이메일 목록 (쉼표 구분)
ADMIN_EMAILS="owner@example.com"

# 관리자 콘솔 진입용 2차 인증 패스프레이즈
ADMIN_PIN="your-strong-admin-passphrase"
```

---

## 7. 구현 단계별 로드맵

| 단계 | 작업 내용 | 주요 파일 |
| :---: | :--- | :--- |
| **Phase 1** | DB 스키마(`users.role`, `admin_audit_logs`), `grant_admin.mjs`, `ops-auth.ts` 다층 인증 가드 + `robots.ts` `/ops/` 차단 | `scripts/init.sql`, `scripts/grant_admin.mjs`, `src/lib/ops-auth.ts`, `src/app/robots.ts` |
| **Phase 2** | `/api/ops/*` API 구현 (`auth`, `overview`, `users`, `targets`, `partitions`, `audit-logs`) | `src/app/api/ops/**` |
| **Phase 3** | `/ops/[portalKey]` 비공개 운영자 콘솔 UI 및 2차 인증 화면 구현 | `src/app/ops/[portalKey]/*`, `src/components/ops/*` |
| **Phase 4** | 보안 검증 (오답 `portalKey`·일반 유저 접근 시 `404` 반환, 2차 PIN 실패 제한, 감사 로그 기록 확인) | 통합 테스트 & 빌드 검증 |

---

## 8. 구현 후 보안 검증 체크리스트
- [ ] 잘못된 슬러그(`/ops/admin`, `/admin`, `/ops/wrong-key`) 접속 시 **404 Not Found**가 반환되는지 확인
- [ ] 로그인하지 않은 상태 또는 일반 유저(`role = 'user'`)가 정확한 `ADMIN_PORTAL_KEY`로 접근해도 **404 Not Found**가 반환되는지 확인
- [ ] 관리자 계정이라도 2차 PIN 인증 전에는 `/api/ops/*` 호출이 모두 거부(`401`/`404`)되는지 확인
- [ ] 요금제 변경·타겟 비활성화·파티션 동기화 실행 시 `admin_audit_logs`에 IP·시각·상세 변경 내역이 남는지 확인
- [ ] `robots.txt` 및 페이지 `<meta name="robots">`에 `noindex, nofollow`가 적용되었는지 확인

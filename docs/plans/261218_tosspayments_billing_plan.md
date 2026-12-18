# [작업계획서] 토스페이먼츠 기간제 단건 결제 및 원화(KRW) 요금제 전환

- **작성일:** 2026-12-18
- **대상 프로젝트:** `watchdog-hq` (`https://watchdog.pl3.kr` / Next.js 16 + PostgreSQL & SQLite 이중 엔진)
- **목적:**
  - 기존 수동 이메일 업그레이드 신청 방식을 **토스페이먼츠 SDK v2 기반 기간제 단건 결제(1개월 / 12개월 이용권)** 로 자동화한다.
  - 기존 달러(`$5` / `$20`) 표기 요금제를 **2026-12-18 기준 원/달러 환율**에 맞춘 원화(`KRW`) 요금제로 전환하고, 결제 금액 위변조 방어·만료 자동 복귀·마이페이지 영수증 조회·약관 환불 조항까지 상용 PG 심사 기준에 맞게 완비한다.

---

## 1. 환율 기반 원화(KRW) 요금 책정 기준 (2026-12-18)

- **참고 환율 (2026-12-18 매매기준율):** 약 **1,342원 ~ 1,343원 / USD**
- **기존 달러 요금제 환산 및 권장 소비자가 (VAT 포함 기준):**

| 플랜 (`plan_key`) | 기존 표기 | 환산 참고가 (`× 1,342원`) | 1개월 이용권 권장가 (`KRW`) | 12개월 이용권 권장가 (연간 약 17% 할인 · 2개월 무료) |
| :--- | :---: | :---: | :---: | :---: |
| **Free** | `$0` | `0원` | **`0원`** | — |
| **Starter (`Starter Team`)** | `$5 / month` | `6,710원` | **`6,900원`** | **`69,000원`** *(월 5,750원 상당)* |
| **Business** | `$20 / month` | `26,840원` | **`27,000원`** *(또는 `29,000원`)* | **`270,000원`** *(월 22,500원 상당)* |

> **설계 원칙:**
> - 가격은 코드에 고정 하드코딩하지 않고 `plan_policies` 테이블(`monthly_price_krw`)에서 관리하며, 관리자 콘솔(`/ops`)에서 추후 환율 변동이나 프로모션에 맞춰 코드 배포 없이 수정할 수 있게 한다.
> - 결제 요청 생성 및 PG 승인 시 **클라이언트에서 전달한 금액이 아니라 서버 DB(`plan_policies`)에서 계산한 공식 금액과 대조 검증**한다.

---

## 2. 전체 결제 흐름 (토스페이먼츠 SDK v2 + 기간제 단건 결제)

```text
[1] 사용자 (/pricing)
     └─ 플랜(Starter / Business) 및 이용 기간(1개월 / 12개월) 선택 후 "결제하기" 클릭
          │
          ▼ POST /api/billing/checkout
[2] 서버 주문 생성
     ├─ 세션 로그인 여부 및 정지(suspended) 계정 차단 확인
     ├─ DB plan_policies에서 monthly_price_krw 조회 → 결제 금액 계산 (서버 결정)
     └─ payment_orders 테이블에 status = 'READY', 고유 order_id 저장 후 반환
          │
          ▼ 토스페이먼츠 SDK v2 (requestPayment)
[3] 토스페이먼츠 결제창 (카드 / 토스페이 / 카카오페이 등)
     └─ 인증 완료 후 successUrl (/billing/success?paymentKey=...&orderId=...&amount=...) 리다이렉트
          │
          ▼ POST /api/billing/confirm
[4] 서버 검증 및 승인 확정
     ├─ 주문 소유자(user_id) 확인 & payment_orders.amount === amount 위변조 검증
     ├─ 이미 DONE 상태인 주문은 중복 승인 없이 멱등 응답 반환
     ├─ Toss API POST https://api.tosspayments.com/v1/payments/confirm 호출 (Basic 인증)
     └─ DB 트랜잭션으로 payment_orders = 'DONE' + subscriptions (plan_tier, expires_at) 갱신
          │
          ▼
[5] 완료 화면 및 마이페이지 (/settings)
     └─ 갱신된 플랜·만료일·결제 이력·매출전표(receipt_url) 즉시 확인 가능
```

### 이용 기간(`expires_at`) 계산 규칙
1. **신규 업그레이드 (`Free` → `Starter` / `Business`):** `NOW() + (30일 × 개월수)` (또는 `1개월 = 30일`, `12개월 = 365일`)
2. **동일 플랜 기간 연장 (만료 전 재결제):** `GREATEST(기존 expires_at, NOW()) + 기간`으로 잔여 일수 손실 없이 누적 연장
3. **상위 플랜 업그레이드 (`Starter` → `Business`):** 즉시 `Business` 권한 적용 및 `NOW() + 기간` 설정 *(추후 필요 시 잔여일 일할 보정 추가 가능)*
4. **만료 시 자동 복귀:** `getUserSubscriptionState(userId)`에서 `expires_at <= NOW()`인 유료 구독은 유효 플랜을 `'Free'`로 판정(필요 시 DB 상태 동기화)하여 한도 초과 악용을 방지

---

## 3. 단계별 상세 구현 계획

### Phase 1. DB 스키마 & 구독 만료/가격 정책 확장
1. **`plan_policies` 테이블 확장 (`src/lib/plan-policy.ts`, `src/lib/plan-policy-server.ts`, `src/lib/db.ts`)**
   - `monthly_price_krw INTEGER` 컬럼 추가 (`Free: 0`, `Starter: 6900`, `Business: 27000` 기본값, PostgreSQL/SQLite 자동 마이그레이션 포함)
   - `/api/ops/plans` 및 `OpsConsoleClient.tsx`에서 관리자 가격 수정 지원
2. **`payment_orders` 결제 주문 테이블 신설 (`src/lib/db.ts`, `scripts/init.sql`, 마이그레이션 스크립트)**
   - 주요 컬럼:
     - `id` (PK), `order_id` (`VARCHAR(64) UNIQUE`), `user_id` (`UUID / INTEGER`), `plan_key`, `duration_months` (`1` 또는 `12`), `amount` (`INTEGER`), `order_name`
     - `status` (`'READY' | 'DONE' | 'CANCELED' | 'FAILED'`)
     - `payment_key` (`VARCHAR(200)`), `method` (`카드`, `간편결제` 등), `receipt_url` (`TEXT`), `fail_reason` (`TEXT`)
     - `approved_at`, `canceled_at`, `created_at`, `updated_at`, `raw_response` (`JSONB / TEXT`)
3. **`getUserSubscriptionState()` 만료 검증 통합 (`src/lib/plan-policy-server.ts`)**
   - `subscriptions` 조회 시 `expires_at` 함께 조회하여, 유료 플랜(`Free` 외)인데 `expires_at`이 지났다면 유효 `planTier`를 `'Free'`로 반환하고 만료 여부(`isExpired`, `expiresAt`)도 제공
   - `HomePage`, `PricingPage`, `SettingsPage`, `/api/health/targets`, `/api/alerts/channels`, `/api/alerts/test`, `/api/checker/targets`가 모두 동일한 만료 판정 로직을 따르도록 정렬

---

### Phase 2. 토스페이먼츠 SDK v2 & 서버 결제 API 구현
1. **패키지 설치 및 환경변수 정의 (`.env.example`, `.env.local`)**
   - `npm install @tosspayments/tosspayments-sdk`
   - 환경변수:
     - `NEXT_PUBLIC_TOSS_CLIENT_KEY` (프론트 SDK 초기화용 공개 클라이언트 키, `test_ck_...` / `live_ck_...`)
     - `TOSS_SECRET_KEY` (서버 전용 시크릿 키, `test_sk_...` / `live_sk_...`)
2. **서버 API 구현 (`src/lib/toss.ts` & `src/app/api/billing/...`)**
   - `POST /api/billing/checkout`:
     - 로그인 세션 확인 및 `suspended` 계정 차단
     - `planKey` (`Starter` | `Business`), `months` (`1` | `12`) 검증
     - DB `plan_policies.monthly_price_krw` 기준으로 금액 산정(12개월 시 연간 할인율 서버 계산), `orderId` 생성, `payment_orders`에 `READY` 삽입 후 클라이언트 키·주문 정보 반환
   - `POST /api/billing/confirm`:
     - `{ paymentKey, orderId, amount }` 수신 및 본인 주문·금액 일치·상태(`READY` 또는 `DONE` 멱등성) 검증
     - 토스 승인 API (`POST https://api.tosspayments.com/v1/payments/confirm`) 호출 (`Authorization: Basic <base64(TOSS_SECRET_KEY + ':')>`)
     - 승인 성공 시 DB 트랜잭션(`BEGIN`~`COMMIT`)으로 `payment_orders` (`DONE`, `payment_key`, `method`, `receipt_url`, `approved_at`) + `subscriptions` (`plan_tier`, `expires_at`) 동시 갱신
     - 실패 시 `payment_orders`에 `FAILED` 및 `fail_reason` 기록 후 사용자 친화적 오류 메시지 반환
   - `GET /api/billing/history`: 본인 결제 내역 및 영수증 URL 목록 조회 (마이페이지 연동)
   - *(운영용 보조)* `POST /api/ops/payments/[orderId]/cancel` 또는 환불 처리 엔드포인트 설계 (`admin_audit_logs` 기록 포함)
3. **결제 결과 페이지 구현**
   - `src/app/billing/success/page.tsx`: URL 쿼리(`paymentKey`, `orderId`, `amount`)를 받아 `/api/billing/confirm` 호출, 처리 스피너 → 승인 완료 카드(갱신된 플랜·만료일·영수증 링크·대시보드 이동) 또는 오류 안내 표시
   - `src/app/billing/fail/page.tsx`: 토스 결제 실패 코드/메시지 표시 및 `/pricing` 재시도 버튼 제공

---

### Phase 3. UI · 마이페이지 · 약관 · 원화(KRW) 일괄 반영
1. **요금제 페이지 개편 (`src/components/PricingClient.tsx`)**
   - 상단에 **`1개월 이용권` / `12개월 이용권 (연간 할인)`** 토글 추가
   - 원화(`KRW`) 가격 및 VAT 포함 안내 표시
   - 로그인 사용자가 업그레이드/연장 버튼 클릭 시:
     - `NEXT_PUBLIC_TOSS_CLIENT_KEY`가 설정되어 있으면 바로 결제 확인 모달(결제 금액·이용 기간·약관 동의 확인) 후 토스페이먼츠 결제창 호출
     - 키 미설정 시에만 기존 문의 안내 Fallback 유지
2. **마이페이지 결제 정보 추가 (`src/app/settings/page.tsx`, `src/components/SettingsClient.tsx`)**
   - 현재 구독 카드에 **이용 만료일(`expires_at`)** 및 **기간 연장 / 플랜 업그레이드** 링크 표시
   - **결제 내역 섹션** 추가 (주문번호, 상품명, 결제금액, 결제수단, 상태, 승인시각, 영수증 보기 링크)
3. **이용약관 환불·청약철회 조항 보강 (`src/app/terms/page.tsx`)**
   - PG 심사 기준에 맞춰 유료 이용권 결제, 자동 연장 미적용(기간제 단건 안내), 청약철회 및 환불 기준 조항 추가
4. **원화(KRW) 표기 일괄 통일 (SEO/GEO/AEO 정합성)**
   - `src/components/LandingHero.tsx`, `src/components/LandingCompare.tsx`, `src/data/faq.ts`, `src/components/JsonLd.tsx` (`priceCurrency: 'KRW'`), `public/llms.txt`, `public/llms-full.txt`의 `$5`/`$20` 문구를 새 원화 요금제와 일치시킴

---

### Phase 4. 테스트 키 실결제 검증 & 문서 동기화
1. **토스페이먼츠 테스트 키 등록** (`.env.local` 및 Vercel `watchdog-hq` 환경변수)
2. **검증 항목:**
   - `npx tsc --noEmit`, `npx eslint`, `npm run build` 통과
   - 로컬/스테이징 테스트 결제로 `READY` → 토스 테스트 카드 결제 → `/billing/success` → `confirm` API → DB `subscriptions` (`Starter` / `Business`, `expires_at`) 갱신 및 `payment_orders` 적재 확인
   - 금액 변조(`amount` 수정 전송) 시 서버가 `400`으로 차단하는지 확인
   - 동일 `orderId` 재요청 시 멱등성 방어 확인
   - `expires_at` 만료 시 `Free` 한도 복귀 동작 확인
3. **문서 업데이트:** [261217_launch_readiness_todo.md](file:///h:/lee/watchdog-hq/docs/todo/261217_launch_readiness_todo.md)에 결제 연동 체크리스트 추가 및 완료 내역 반영

---

## 5. 구현 및 검증 현황 (2026-12-18)

- [x] **Phase 1 완료:** `plan_policies.monthly_price_krw` (Starter `6,900원` / Business `27,000원`), `payment_orders` 테이블, `getUserSubscriptionState` 만료 검증 통합 및 `/ops` 플랜 요금 편집 UI 반영 (Oracle PostgreSQL 스키마 적용 확인)
- [x] **Phase 2 완료:** `@tosspayments/tosspayments-sdk` v2 설치, `src/lib/toss.ts`, `POST /api/billing/checkout`, `POST /api/billing/confirm` (금액 위변조·멱등성·트랜잭션), `GET /api/billing/history`, `/billing/success` · `/billing/fail` 구현
- [x] **Phase 3 완료:** `/pricing` 1개월·12개월 이용권 및 토스 결제창 연동, `/settings` 만료일·결제/영수증 내역, `/terms` 환불/청약철회 규정, 랜딩·비교표·FAQ·`JsonLd`(`KRW`)·`llms*.txt` 원화 통일
- [x] **Phase 4 부분 완료:** `.env.local` 및 Vercel Production 토스 테스트 키 등록, `TOSS_SECRET_KEY` 인증(`api.tosspayments.com/v1/payments/confirm`), ESLint · `tsc --noEmit` · `next build` (37개 라우트) 통과
- [ ] **남은 실확인:** 배포 후 브라우저에서 `/pricing` 테스트 카드 결제 1회 완주 확인 및 상용 PG 심사 완료 후 라이브 키(`live_ck_...` / `live_sk_...`) 교체

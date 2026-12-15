# [작업계획서] 대규모 타겟(100개+) 대응을 위한 DB 파티션 · Checker 배치 · 쿼리 최적화 계획

- **작성일:** 2026-12-15
- **대상 프로젝트:** `watchdog-hq` (Next.js / PostgreSQL), `go-watchdog` (`watchdog-checker`)
- **목적:** 감시 대상 URL이 100개 이상으로 증가할 때 발생하는 DB 용량 폭증, 월 경계 파티션 누락 장애, Vercel 서버리스 함수 호출 과다, 대시보드 N+1 쿼리 병목을 사전에 제거하여 안정적인 상용 운영 기반을 확보한다.

---

## 1. 현황 분석 및 부하 추정 (AS-IS)

### 1.1 타겟 100개 기준 예상 `health_logs` 누적량
| 점검 주기 | 분당 INSERT | 일간(24h) | 월간(30일) | 비고 |
| :--- | :---: | :---: | :---: | :--- |
| **5초** *(현재 테스트)* | 1,200건 (20 req/s) | 약 173만 건 | **약 5,184만 건** | 인덱스 포함 수 GB~수십 GB 증가 |
| **30초** *(Business)* | 200건 | 약 28.8만 건 | 약 864만 건 | 실운영 고빈도 기준 |
| **1분** *(Starter)* | 100건 | 약 14.4만 건 | 약 432만 건 | 일반 운영 기준 |
| **5분** *(Free)* | 20건 | 약 2.9만 건 | 약 86만 건 | 경량 감시 기준 |

### 1.2 현재 코드베이스에서 확인된 4가지 병목·위험 요소
1. **월별 파티션 자동 생성 부재 (`scripts/migrate.mjs`):**
   * `scripts/init.sql`의 `health_logs`는 `PARTITION BY RANGE (timestamp)` 구조이지만, `migrate.mjs` 실행 시점의 당월 파티션(`health_logs_2026_12`) 1개만 생성합니다.
   * **위험:** 다음 달 1일(UTC 00:00)에 해당 월 파티션이 없으면 모든 로그 `INSERT`가 즉시 실패(`no partition of relation "health_logs" found for row`)합니다.
2. **Go Checker 단건 보고 (`go-watchdog/checker/runner.go` 240행):**
   * 타겟 1개를 측정할 때마다 `sendReport([]ReportPayload{payload})`를 호출해 1건씩 HTTP `POST /api/checker/report`를 전송합니다.
   * 100개 × 5초 주기 기준 월 **5,184만 회의 서버리스 함수 호출**이 발생합니다.
3. **API 단건 루프 INSERT 및 상태 캐시 한계 (`src/app/api/checker/report/route.ts`):**
   * `reports` 배열을 `for` 루프로 돌며 매 건 별도 `queryDB` 호출(커넥션·라운드트립 증가).
   * 상태 전이 감지에 사용하는 `targetStatusCache`가 인메모리 `Map`이라 Vercel 서버리스 Cold Start 시 직전 상태를 알지 못합니다.
4. **대시보드 N+1 쿼리 (`src/app/api/health/status/route.ts`):**
   * 활성 타겟 N개 조회 후 루프 안에서 타겟마다 `SELECT ... FROM health_logs WHERE target_id = $1 LIMIT 10`을 반복 호출합니다.
   * 타겟 100개일 때 5초 폴링 1회당 **DB 쿼리 101회**가 실행됩니다.

---

## 2. 단계별 구현 계획

### Phase 1. 월별 파티션 자동 관리 및 보존(Retention) 정책 *(최우선)*

#### 1-1. 사전 파티션 생성 및 만료 파티션 `DROP` 스크립트
* **신규 스크립트 (`watchdog-hq/scripts/manage_partitions.mjs`):**
  * 실행 시점 기준으로 **현재 월 포함 향후 6개월 치 파티션**(`health_logs_YYYY_MM`)을 `CREATE TABLE IF NOT EXISTS ... PARTITION OF health_logs`로 미리 생성합니다.
  * 보존 기한(예: 90일, 3개월 초과)이 지난 오래된 월 파티션은 `DELETE` 대신 **`DROP TABLE IF EXISTS health_logs_YYYY_MM`** 로 즉시 제거하여 PostgreSQL Vacuum 부하와 디스크 단편화를 방지합니다.
* **자동 실행 연동:**
  * 오라클 클라우드 VM(`134.185.117.166` 또는 `140.245.64.172`)의 `crontab` 또는 Vercel Cron Job(`/api/cron/partitions`)으로 매주/매월 1회 자동 실행되도록 구성합니다.
  * 추가 안전장치로 `POST /api/checker/report`에서 파티션 누락 에러(`23514` / `no partition`) 발생 시 당월·익월 파티션을 즉석 생성 후 재시도하는 방어 로직을 검토합니다.

---

### Phase 2. Go Checker 배치(Bulk) 전송 최적화 (`go-watchdog/checker`)

#### 2-1. 버퍼 채널 기반 배치 수집 (`checker/runner.go`)
* `checkAndReport()`가 즉시 HTTP POST를 날리는 대신, `CheckerRunner` 내부에 `reportCh chan ReportPayload` 버퍼 채널을 둡니다.
* **전송 트리거 (Batch Flusher Goroutine):**
  * `batch_flush_seconds` (기본 `3초`~`5초`) 타이머 경과 **또는** `batch_max_size` (기본 `50건`) 도달 시 모인 `[]ReportPayload`를 한 번에 `POST /api/checker/report`로 전송합니다.
* **종료 안정성 (`Stop()`):**
  * `SIGTERM`/`SIGINT` 수신 시 남은 `reportCh` 버퍼를 마지막으로 flush한 뒤 종료합니다.
* **기대 효과:** 타겟 100개 × 5초 주기 기준 HTTP 요청 및 Vercel 함수 호출 **100건 → 1~2건으로 약 98% 절감**.

#### 2-2. 설정 확장 (`checker/config.json`)
* 기존 필드 호환성을 유지하면서 선택 옵션 추가:
  ```json
  {
    "portal_url": "https://watchdog-hq.vercel.app",
    "checker_token": "watchdog-secret-token",
    "sync_interval_seconds": 30,
    "batch_flush_seconds": 3,
    "batch_max_size": 50
  }
  ```

---

### Phase 3. 백엔드 벌크 INSERT & 대시보드 N+1 쿼리 제거 (`watchdog-hq`)

#### 3-1. 다중 행 벌크 INSERT (`src/app/api/checker/report/route.ts`)
* `for` 루프 단건 `INSERT`를 제거하고, PostgreSQL 모드에서는 단일 SQL로 일괄 저장합니다:
  ```sql
  INSERT INTO health_logs (target_id, status_code, latency_ms, is_success, error_message, timestamp)
  SELECT * FROM UNNEST(
    $1::bigint[], $2::int[], $3::int[], $4::boolean[], $5::text[], $6::timestamptz[]
  );
  ```
* **Cold Start 상태 전이 보완:**
  * `targetStatusCache`에 해당 `target_id`가 없는 경우, `INSERT` 직전에 해당 타겟들의 직전 상태 1건을 DB(`DISTINCT ON (target_id)`)로 일괄 조회해 초기 기준 상태를 정확히 맞춥니다.

#### 3-2. `GET /api/health/status` 단일 쿼리화 (`src/app/api/health/status/route.ts`)
* 타겟 수(N)만큼 반복하던 `SELECT ... LIMIT 10` 루프를 제거하고, PostgreSQL `LEFT JOIN LATERAL` 또는 윈도우 함수(`ROW_NUMBER() OVER (PARTITION BY target_id ORDER BY timestamp DESC)`)로 **타겟 목록 + 최신 10개 이력을 1회 쿼리**로 조회합니다.
* **기대 효과:** 타겟 100개 기준 대시보드 조회 1회당 DB 왕복 **101회 → 1회**로 단축.

---

### Phase 4. 다운샘플링(집계) 및 점검 주기 거버넌스

#### 4-1. 시간별 집계 테이블 도입 (`health_hourly_stats`)
* 장기 통계(7일·30일·90일 가동률 및 평균 응답속도)용 요약 테이블을 추가합니다:
  * 컬럼 예시: `target_id`, `bucket_hour` (`timestamptz`), `total_checks`, `success_checks`, `avg_latency_ms`, `max_latency_ms`, `PRIMARY KEY (target_id, bucket_hour)`
* 상세 원시 테이블(`health_logs`)은 최근 **7일~30일**만 유지 후 월 파티션 단위로 `DROP`하고, 장기 추이는 `health_hourly_stats`에서 조회하여 DB 전체 용량을 수십 MB 수준으로 통제합니다.

#### 4-2. 플랜별 최소 점검 주기 서버 검증 (`src/app/api/health/targets/route.ts`)
* 현재 등록 API는 개수 제한(`2 / 10 / 50개`)만 검사하고 `interval_seconds`는 최소값 제한이 없습니다.
* 요금제별 최소 주기 정책(예: `Free ≥ 300초`, `Starter ≥ 60초`, `Business ≥ 30초`, `Admin 예외`)을 서버 측에서도 검증해 무분별한 5초 주기 대량 등록을 방지합니다.

---

## 3. 실행 로드맵 및 우선순위

| 우선순위 | 단계 | 주요 대상 파일 | 기대 효과 |
| :---: | :--- | :--- | :--- |
| **P0 (즉시)** | Phase 1: 향후 6개월 파티션 사전 생성 | `scripts/manage_partitions.mjs`, 크론 | **월 변경 시 INSERT 장애 100% 예방** |
| **P1** | Phase 2 + 3-1: Checker 배치 전송 & 벌크 INSERT | `checker/runner.go`, `api/checker/report/route.ts` | Vercel 호출·DB 쓰기 부하 **~98% 감소** |
| **P1** | Phase 3-2: `health/status` N+1 제거 | `api/health/status/route.ts` | 대시보드 조회 쿼리 **101회 → 1회** |
| **P2** | Phase 4: 시간별 집계 & 주기 제한 | `scripts/init.sql`, `api/health/targets/route.ts` | 장기 디스크 용량 상한 고정 |

---

## 4. 검증 계획

1. **파티션 경계 테스트:**
   * `manage_partitions.mjs` 실행 후 `\d+ health_logs`로 향후 6개월 파티션(`2026_12` ~ `2027_05`) 생성 및 익월 타임스탬프 `INSERT` 성공 확인.
2. **100개 타겟 부하 시뮬레이션:**
   * 로컬/스테이징 DB에 테스트 타겟 100개 등록 후 `watchdog-checker` 배치 전송 시 `/api/checker/report` 호출 빈도(3~5초당 1~2회)와 응답 지연(< 50ms) 측정.
3. **대시보드 N+1 해소 검증:**
   * 타겟 100개 + 타겟당 10건 이상 로그 상태에서 `GET /api/health/status` 응답 시간 및 PostgreSQL 쿼리 로그(1회 실행) 검증.
4. **장애 전이 알림 정합성 검증:**
   * 배치 전송 및 Cold Start 조건에서도 `ONLINE → OFFLINE` 전환 시 알림이 누락·중복 없이 1회만 발송되는지 확인.

# [작업계획서] 솔라피(Solapi) SMS 고정 IP 중계 및 단문 발송 연동

- **작성일:** 2026-12-17
- **대상:**
  - `watchdog-hq` (`https://watchdog.pl3.kr` / Vercel Serverless)
  - Oracle VM (`140.245.64.172` / Nginx 리버스 프록시)
  - Cloudflare DNS (`pl3.kr`)
- **배경 및 목적:**
  - 국내 관제 서비스 실무상 카카오 알림톡보다 확인 속도와 도달률이 높은 **SMS 문자 경보**를 우선 개통한다.
  - 솔라피(Solapi) 정책상 **문자 발송 권한이 있는 API Key는 고정 공인 IP 화이트리스트 등록이 필수**이므로, 유동 아웃바운드 IP를 사용하는 Vercel에서 직접 `api.solapi.com`을 호출하지 않고 이미 고정 IP(`140.245.64.172`)와 Nginx가 가동 중인 Oracle VM을 경유하는 경량 보안 중계 구조를 구축한다.
  - 기존 메시지 문구(90바이트 초과 → LMS 장문 과금)를 **90바이트 이하 SMS 단문 규격**으로 최적화하여 발송 단가를 절감한다.

---

## 1. 사전 완료 사항 및 현재 인프라 현황

- [x] **솔라피 API Key 발급 완료:** `IP 직접 입력`에 고정 IP(`140.245.64.172`) 등록 후 `SOLAPI_API_KEY`, `SOLAPI_API_SECRET` 확보 *(실제 키 값은 `.env.local` 및 Vercel 환경변수에만 보관, Git 저장소에 기록 금지)*
- [x] **발신번호 사전등록 완료:** `SOLAPI_SENDER_PHONE` 등록 완료
- [x] **Oracle VM(`140.245.64.172`) 사전 점검 결과:**
  - `/usr/sbin/nginx`가 `0.0.0.0:80`으로 이미 실행 중이며 `/etc/nginx/sites-enabled/`에 `iel.pl3.kr`, `inven.pl3.kr` 서비스 운영 중
  - 따라서 별도 Go 데몬이나 추가 서버 비용 없이 **기존 Nginx 리버스 프록시 + Cloudflare DNS** 조합으로 즉시 중계 가능

---

## 2. 전체 아키텍처

```text
[Vercel (watchdog.pl3.kr)]
  └─ src/lib/notifier.ts (HMAC-SHA256 서명 + X-Relay-Secret 헤더)
        │  HTTPS POST https://sms-relay.pl3.kr/messages/v4/send
        ▼
[Cloudflare Edge (pl3.kr)]
        │  기존 운영 도메인(iel.pl3.kr)과 동일한 Nginx 프록시
        ▼
[Oracle VM (140.245.64.172:80) — Nginx]
  1) POST /messages/v4/send 외 경로 차단 (404)
  2) X-Relay-Secret 헤더 불일치 시 차단 (403)
  3) 고정 IP(140.245.64.172)에서 외부 직접 송신
        │  HTTPS POST https://api.solapi.com/messages/v4/send
        ▼
[Solapi API 서버] ──(고정 IP 140.245.64.172 검증 통과)──▶ [수신자 휴대폰 SMS]
```

> **보안 포인트:**
> - Vercel → Oracle VM 구간은 Cloudflare HTTPS + 전용 공유 시크릿(`SOLAPI_RELAY_SECRET`, 32바이트 랜덤 hex)으로 보호하여 외부 무차별 호출을 차단한다.
> - Oracle VM Nginx는 `/messages/v4/send` 단일 엔드포인트의 `POST` 메서드만 `api.solapi.com`으로 전달하며, 다른 경로는 모두 거부한다.
> - *(선택 고도화)* 필요 시 Oracle Cloud Security List `443` 포트 개방 + Cloudflare Origin 인증서 적용으로 Cloudflare ↔ Oracle 구간까지 End-to-End TLS로 전환할 수 있다.

---

## 3. 단계별 작업 계획

### Phase 1. Oracle VM(`140.245.64.172`) & Cloudflare DNS 중계 구성
1. **Cloudflare DNS 레코드 추가 (`pl3.kr`)** *(사용자 콘솔 작업 또는 확인)*
   - Type: `A`
   - Name: `sms-relay` (`sms-relay.pl3.kr`)
   - IPv4 address: `140.245.64.172`
   - Proxy status: Proxied (주황 구름 ON — `iel.pl3.kr`과 동일하게 Cloudflare HTTPS 종단 활용; outbound는 Nginx가 `api.solapi.com`으로 직접 발신하므로 솔라피에는 `140.245.64.172`로 도달함)
2. **Oracle VM Nginx 설정 추가**
   - 파일: `/etc/nginx/sites-available/sms-relay.pl3.kr` (심볼릭 링크 `/etc/nginx/sites-enabled/sms-relay.pl3.kr`)
   - 핵심 규칙:
     - `server_name sms-relay.pl3.kr;`
     - `location = /messages/v4/send`: `POST` 메서드만 허용, `$http_x_relay_secret != "<SOLAPI_RELAY_SECRET>"` 이면 `403` 반환
     - `proxy_pass https://api.solapi.com/messages/v4/send;`
     - `proxy_ssl_server_name on;` 및 `proxy_set_header Host api.solapi.com;` 지정 (SNI 정상 전달 필수)
     - 그 외 모든 `location /` 요청은 `404` 반환
   - `sudo nginx -t && sudo systemctl reload nginx` 적용

---

### Phase 2. `watchdog-hq` SMS 단문 포맷 & 중계 클라이언트 구현
1. **환경변수 확장 (`src/lib/notifier.ts`)**
   - `SOLAPI_API_URL`: `process.env.SOLAPI_API_URL?.trim() || 'https://api.solapi.com/messages/v4/send'`
   - `SOLAPI_RELAY_SECRET`: `process.env.SOLAPI_RELAY_SECRET?.trim() || ''`
   - `SOLAPI_RELAY_SECRET`가 설정된 경우 요청 헤더에 `'X-Relay-Secret': SOLAPI_RELAY_SECRET` 추가
   - `SOLAPI_ALIMTALK_PFID`가 비어 있으면 `kakaoOptions`를 붙이지 않고 **순수 SMS 단문 모드**로 전송
2. **90바이트 이하 SMS 단문 압축 포맷 구현 (`src/lib/notifier.ts`)**
   - EUC-KR 기준 바이트 계산 헬퍼 `getEucKrByteLength(text)` 및 안전 절단 헬퍼 `truncateToEucKrBytes(text, maxBytes)` 추가 (ASCII 1바이트, 한글/비ASCII 2바이트 기준)
   - 기존 110~180바이트(LMS 전환) 장문 문구 대신 **90바이트 이하 SMS 단문** 생성:
     - 장애(`DOWN`): `[watchdog] {서비스명} 장애({상태코드}) {HH:mm}`
     - 복구(`RECOVERED`): `[watchdog] {서비스명} 복구({상태코드}) {HH:mm}`
     - 테스트 발송: `[watchdog] 테스트 알림 정상 수신 확인 ({HH:mm})`
   - 서비스명이 길어 90바이트를 초과할 경우 서비스명만 `..`으로 자동 축약하여 **항상 90바이트 이하(`type: 'SMS'`)** 보장
3. **테스트 발송 에러 가시성 보강 (`src/app/api/alerts/test/route.ts`, `src/lib/notifier.ts`)**
   - `sendSolapiWithResult`를 `export`하여 `/api/alerts/test`가 실패 시 단순 `boolean` 대신 솔라피 응답 오류 메시지(`errorMessage`)를 사용자 모달에 그대로 반환하도록 개선
4. **UI 문구 정합성 점검 (`src/components/AlertSettingsModal.tsx`)**
   - 기존 `카카오 알림톡/SMS` 탭(저장값 `kakao` 또는 `sms`)에서 SMS 수신 번호 등록·테스트 발송 시 현재 SMS 발송 정책 안내가 자연스럽게 표시되도록 점검

---

### Phase 3. 환경변수 반영 & 검증 테스트
1. **환경변수 등록 (`.env.local` & Vercel Production)**
   - `.env.local` (로컬) 및 Vercel `watchdog-hq` Production에 아래 변수 등록:
     - `SOLAPI_API_KEY`
     - `SOLAPI_API_SECRET`
     - `SOLAPI_SENDER_PHONE`
     - `SOLAPI_API_URL="https://sms-relay.pl3.kr/messages/v4/send"`
     - `SOLAPI_RELAY_SECRET="<32바이트 랜덤 hex>"`
   - *(주의: Vercel Production 반영 후 반드시 Redeploy 실행)*
2. **단계별 실동작 검증**
   - **단위/빌드 검증:** `npx tsc --noEmit`, `npm run build` 통과 및 90바이트 절단 로직 검증
   - **중계 보안 검증:** `X-Relay-Secret` 없이 `https://sms-relay.pl3.kr/messages/v4/send` 호출 시 `403`, 다른 경로 호출 시 `404` 반환 확인
   - **테스트 SMS 실발송 검증:** `watchdog` 대시보드 → `알림 설정` → `SMS/알림톡` 번호 등록 → `🧪 테스트 발송` 클릭 시 실제 휴대폰으로 단문 SMS 도착 확인
   - **End-to-End 장애/복구 테스트 (`할일 #4` 연계):** 테스트 감시 대상 중단 시 `fail_threshold` 경과 후 장애 SMS 수신, 복구 시 복구 SMS 수신 및 `알림 발송 이력` / `alert_logs` 적재 확인
3. **할일 문서 업데이트**
   - [261217_launch_readiness_todo.md](file:///h:/lee/watchdog-hq/docs/todo/261217_launch_readiness_todo.md) `#3`(솔라피 SMS 실연동) 및 `#4`(End-to-End 장애·복구 테스트) 상태 갱신

---

## 5. 실행 및 검증 결과 (2026-12-17)

- [x] **Phase 1 완료:** Cloudflare DNS(`sms-relay.pl3.kr` → `140.245.64.172`) 및 Oracle VM Nginx 리버스 프록시(`/etc/nginx/sites-available/sms-relay.pl3.kr`) 적용 완료 (`GET /` → `404`, 시크릿 미포함 `POST` → `403`, 시크릿 포함 `POST` → Solapi 전달 확인)
- [x] **Phase 2 완료:** `src/lib/notifier.ts` (`SOLAPI_API_URL`, `SOLAPI_RELAY_SECRET`, EUC-KR 90바이트 이하 `type: 'SMS'` 단문 포맷, KST 시각 표기) 및 `src/app/api/alerts/test/route.ts` 상세 오류 반환 구현
- [x] **Phase 3 완료:** `.env.local` 및 Vercel `watchdog-hq` Production 환경변수 6종 동기화, `eslint`/`tsc --noEmit`/`next build` 통과, `https://sms-relay.pl3.kr/messages/v4/send` 경유 SMS 실발송 성공 (HTTP 200, Solapi `statusCode: 2000`)

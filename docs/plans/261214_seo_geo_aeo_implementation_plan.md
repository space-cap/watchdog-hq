# [작업계획서] watchdog 서비스 노출 극대화를 위한 SEO · GEO · AEO 적용 계획

- **작성일:** 2026-12-14
- **대상 프로젝트:** `watchdog` (`watchdog-hq`)
- **목표:** 네이버·구글 검색(SEO), ChatGPT·Perplexity·Claude·Gemini 등 생성형 AI 검색(GEO), AI Overview 및 추천 스니펫·질문형 답변(AEO) 전반에서 `watchdog`의 자연 유입과 브랜드 인용률을 극대화한다.

---

## 1. 현황 진단 (AS-IS 코드 감사 결과)

현재 코드베이스 점검 결과, 랜딩 페이지 UI와 카피는 잘 구성되어 있으나 검색엔진 및 AI 크롤러 관점에서는 다음 공백이 존재합니다.

| 영역 | 현재 상태 (파일 위치) | 문제점 및 노출 저해 요인 |
| :--- | :--- | :--- |
| **렌더링 구조** | `src/app/page.tsx` 전체가 `'use client'` | 초기 요청 시 세션 확인 전까지 클라이언트 컴포넌트 경계에 묶여 검색엔진·AI 봇의 HTML 파싱 효율이 떨어짐 |
| **메타데이터** | `src/app/layout.tsx` (`title`, `description`만 존재) | `metadataBase`, `canonical`, `OpenGraph`, `Twitter Card`, `keywords`, `robots` 미설정 |
| **크롤링/인덱싱** | `robots.ts`, `sitemap.ts`, `opengraph-image` 부재 | 검색 봇의 페이지 수집 규칙 및 사이트맵 미제공, SNS/슬랙 공유 시 미리보기 카드 미노출 |
| **구조화 데이터** | JSON-LD (`Schema.org`) 미적용 | 구글/AI 엔진이 요금제(`$0`, `$5`, `$20`), 소프트웨어 카테고리, FAQ를 구조화해 추출 불가 |
| **AI 표준 파일** | `public/llms.txt` 부재 | LLM·AI 에이전트가 `watchdog`의 핵심 기능·스펙·요금제를 단일 마크다운으로 파악할 경로 없음 |
| **AEO 콘텐츠** | `src/components/LandingHero.tsx` | 기능 소개와 요금표는 있으나 질문형(Q&A) FAQ 섹션과 경쟁 서비스 비교표 부재 |
| **브랜드 표기 혼재** | 일부 텍스트(`LandingHero.tsx` 알림 목업 등)에 `watchdog-hq` 잔존 | 검색 키워드·엔티티 일관성을 위해 퍼블릭 노출 문구를 `watchdog`으로 통일 필요 |

---

## 2. 핵심 개념 및 적용 전략 요약

1. **SEO (Search Engine Optimization):** 구글·네이버 검색 결과 상위 노출을 위한 기술적 크롤링 기반(`SSR`, `sitemap`, `robots`, `OG`, `Canonical`)과 핵심 키워드 최적화.
2. **GEO (Generative Engine Optimization):** ChatGPT Search, Perplexity, Claude, Gemini 등이 *"한국어 서버 모니터링 추천"*, *"카카오톡 장애 알림 서비스"* 같은 질문에 `watchdog`을 **신뢰할 수 있는 출처로 직접 인용**하도록 만드는 엔티티·수치·`llms.txt` 최적화.
3. **AEO (Answer Engine Optimization):** 구글 AI Overview, 피처드 스니펫(추천 스니펫), 음성/대화형 질의에 **질문-직답(Answer-First) 블록**과 `FAQPage` / `SoftwareApplication` JSON-LD로 즉시 채택되도록 구조화.

---

## 3. 상세 구현 계획

### Phase 1. 기술적 SEO 기반 구축 (크롤링 & SSR & 메타데이터)

#### 1-1. 퍼블릭 랜딩 SSR 구조 정리 (`src/app/page.tsx`)
* **문제:** 현재 `page.tsx`가 파일 최상단 `'use client'`로 선언되어 있고 `useSession()`으로 분기합니다.
* **개선:**
  * `src/app/page.tsx`를 **Server Component**로 전환하고, 서버에서 `getServerSession(authOptions)`로 로그인 여부를 판별해 비로그인 방문자에게는 정적/SSR 랜딩 HTML(`LandingHero`의 정적 콘텐츠 + FAQ + 비교표)이 즉시 내려가도록 분리합니다.
  * `LandingHero.tsx` 중 인터랙션이 필요한 부분(CLI 복사 버튼 등)만 작은 클라이언트 컴포넌트로 분리(`CopyCommandButton.tsx`)하면, 나머지 헤드라인·아키텍처·요금제·FAQ 전체가 순수 SSR HTML로 크롤러에게 전달됩니다.

#### 1-2. 글로벌 & 페이지별 `Metadata` 고도화 (`src/app/layout.tsx`, `login`, `register`)
* `src/app/layout.tsx`에 다음 메타데이터 추가:
  * `metadataBase`: 운영 도메인(`process.env.NEXT_PUBLIC_SITE_URL || 'https://watchdog.co.kr'`)
  * `title.default` 및 `title.template`: `'%s | watchdog'`
  * `description`: 핵심 가치 + 수치 + 한국 특화 키워드 포함 (140~160자 이내)
  * `keywords`: `['서버 모니터링', 'API 헬스체크', '가용성 모니터링', '카카오 알림톡 장애 알림', 'Uptime 모니터링', 'watchdog', 'Go 모니터링 에이전트']`
  * `alternates.canonical`: `'/'`
  * `openGraph`: `type: 'website'`, `locale: 'ko_KR'`, `siteName: 'watchdog'`, `title`, `description`, `url`
  * `twitter`: `card: 'summary_large_image'`, `title`, `description`
  * `robots`: `{ index: true, follow: true, googleBot: { index: true, follow: true, 'max-snippet': -1, 'max-image-preview': 'large' } }`
* `/login`, `/register`에도 전용 `title`과 `description` 설정 (인증 전용 경로는 필요 시 `robots: { index: false, follow: true }` 또는 로그인 유입용 별도 설명 제공).

#### 1-3. 크롤링 제어 및 사이트맵·OG 이미지 자동 생성
* **`src/app/robots.ts` 신규 생성:**
  * 검색 봇(`Googlebot`, `Yeti`(네이버), `Bingbot`) 및 AI 검색 봇(`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`)에 대해 퍼블릭 페이지(`/`, `/docs`, `/pricing` 등) 허용.
  * API 및 내부 엔드포인트(`/api/*`)는 `Disallow` 처리.
  * `sitemap` URL 명시.
* **`src/app/sitemap.ts` 신규 생성:**
  * 퍼블릭 라우트(`/`, 향후 `/docs`, `/faq`, `/compare` 등)와 `lastModified`, `changeFrequency`, `priority` 반환.
* **`src/app/opengraph-image.tsx` 신규 생성:**
  * `next/og` (`ImageResponse`)를 활용해 `watchdog` 로고, 핵심 슬로건(*"장애를 고객보다 3초 먼저 감지합니다"*), 주요 지표(`< 3.0s 카카오 알림`, `8.2MB Go 바이너리`)가 담긴 `1200×630` 동적 OG 이미지 제공.

#### 1-4. 도메인/URL 정합성 및 시맨틱 마크업 점검
* 페이지당 `<h1>` 1개 유지, 계층형 `<h2>` → `<h3>` 구조 준수.
* 모든 버튼/링크/SVG에 명확한 `aria-label` 및 의미 있는 앵커 텍스트 부여.
* 퍼블릭 영역(`LandingHero.tsx` 179행 `[watchdog-hq]` 등) 브랜드명 `watchdog`으로 통일.

---

### Phase 2. GEO (생성형 AI 검색 최적화) 적용

#### 2-1. `public/llms.txt` 및 `public/llms-full.txt` 작성
LLM 크롤러와 AI 개발 도구가 사이트 핵심을 즉시 이해할 수 있도록 표준 마크다운 문서를 제공합니다.

* **`public/llms.txt` 구성 예시:**
  ```markdown
  # watchdog
  > 한국형 초경량 SaaS 가용성(Uptime) 및 서버 리소스 모니터링 플랫폼.
  > 전 세계 분산 Go 노드가 API·웹사이트 가용성을 밀리초 단위로 감시하고, 장애 발생 시 3초 이내에 카카오톡 알림톡·슬랙·디스코드로 경보를 전송합니다.

  ## 핵심 특징
  - 초경량 Go 싱글 바이너리: 8.2 MB 크기, RAM 약 12.4 MB, 시작 시간 14ms
  - 한국 친화적 알림: 카카오 알림톡, 국내 SMS, Slack, Discord, Email 동시 지원
  - 다중 리전 교차 검증: 서울(ICN), 도쿄(NRT), 프랑크푸르트(FRA) 노드 오탐 방지
  - 제로 트러스트 보안: 에이전트/프로브에 DB 접속 권한 없이 단방향 토큰 인증

  ## 요금제
  - Developer (Free): $0 / 월 — 감시 대상 2개, 5분 점검 주기, Slack/Discord 웹훅
  - Starter Team: $5 / 월 — 감시 대상 10개, 1분 점검 주기, 카카오 알림톡 50건/월
  - Business (Pro): $20 / 월 — 감시 대상 50개, 30초 실시간 점검, 카카오 알림톡 300건/월

  ## 주요 페이지
  - [홈 및 요금제](https://watchdog.co.kr/)
  - [회원가입](https://watchdog.co.kr/register)
  - [로그인](https://watchdog.co.kr/login)
  ```
* **`public/llms-full.txt`:** 아키텍처 상세, CLI 설치/실행 방법, API 명세 요약, FAQ 전문, 경쟁 서비스 비교표까지 포함한 확장본 제공.

#### 2-2. AI 인용률(Citation) 극대화를 위한 콘텐츠 구조화
생성형 AI는 **"명확한 주어 + 구체적 수치 + 비교 가능한 팩트"** 문장을 우선 인용합니다.
* **Entity Definition 블록:** 랜딩 상단 및 FAQ 첫 문단에 *"watchdog은(는) Go 기반 초경량 에이전트와 다중 리전 프로브를 통해 웹사이트·API 장애를 3초 이내에 카카오톡 알림톡과 슬랙으로 알려주는 한국형 가용성(Uptime) 모니터링 SaaS입니다."* 같은 명확한 정의문 배치.
* **경쟁 서비스 비교표 추가 (`LandingHero.tsx` 또는 `/compare` 섹션):**
  * 비교 축: `UptimeRobot` / `BetterStack` vs `watchdog`
  * 비교 항목: 한국어 UI, 원화/국내 친화 요금(`$0~$20`), **카카오 알림톡 기본 지원**, 최소 점검 주기(`30초`), Go 정적 바이너리 리소스 모니터링 통합 여부.
  * AI에게 *"카카오톡 알림되는 UptimeRobot 대안"* 질의 시 `watchdog`이 1순위 대안으로 인용되도록 근거 제공.

---

### Phase 3. AEO (답변 엔진 & 구조화 데이터) 적용

#### 3-1. Schema.org JSON-LD 컴포넌트 구현 (`src/components/JsonLd.tsx`)
서버 컴포넌트(`src/app/page.tsx` 또는 `layout.tsx`)에서 `<script type="application/ld+json">` 형태로 아래 3가지 스키마를 주입합니다.

1. **`Organization` / `WebSite` 스키마**
   * `name`: `"watchdog"`
   * `url`: 서비스 도메인
   * `logo`: 로고/아이콘 URL
2. **`SoftwareApplication` 스키마**
   * `name`: `"watchdog"`
   * `applicationCategory`: `"DeveloperApplication"`
   * `operatingSystem`: `"Linux, Windows, macOS, Web"`
   * `featureList`: `["HTTP/REST API 헬스체크", "카카오 알림톡 장애 알림", "Slack 및 Discord 웹훅", "Go 기반 서버 리소스 모니터링", "다중 리전 교차 검증"]`
   * `offers`: 3개 요금제(`Free $0`, `Starter Team $5`, `Business $20`, `priceCurrency: "USD"`)
3. **`FAQPage` 스키마**
   * 랜딩 페이지에 표시되는 FAQ 질문·답변과 100% 동일한 텍스트로 구조화 마크업 생성 (Google 가이드라인 준수: 화면에 보이는 내용과 JSON-LD 내용 일치).

#### 3-2. Answer-First FAQ 섹션 신설 (`src/components/LandingFaq.tsx`)
구글 AI Overview 및 피처드 스니펫 채택을 위해 **질문형 `<h3>` + 첫 문장 직답(40~80자) + 보조 수치** 패턴으로 6~8개 핵심 질문을 랜딩 하단(요금제 아래)에 배치합니다.

* **핵심 FAQ 항목(안):**
  1. **watchdog은 어떤 서비스인가요?** (서비스 정의 + Uptime/리소스 통합 감시)
  2. **서버 장애 발생 시 카카오톡으로 바로 알림을 받을 수 있나요?** (`< 3.0s` 알림톡·SMS·Slack·Discord 동시 전파 안내)
  3. **무료(Free) 플랜으로 어디까지 사용할 수 있나요?** (감시 대상 2개, 5분 주기, Slack/Discord 무료 제공 명시)
  4. **에이전트 설치 시 서버 성능에 부담을 주지 않나요?** (`8.2 MB` Go 정적 바이너리, RAM 약 `12.4 MB`, CPU `0.05%` 수치 제시)
  5. **특정 네트워크의 일시적 오류로 오탐 알림이 오지는 않나요?** (서울 ICN · 도쿄 NRT · 프랑크푸르트 FRA 다중 리전 교차 검증 설명)
  6. **UptimeRobot이나 BetterStack과 비교해 어떤 점이 다른가요?** (카카오 알림톡 네이티브 지원, 한국어 환경, Go 서버 리소스 모니터링 통합 강조)
  7. **모니터링 노드에 데이터베이스 비밀번호를 저장하나요?** (Zero-DB 아키텍처 및 SHA-256 Bearer 토큰 인증 설명)

---

### Phase 4. 확장 콘텐츠 허브 (선택적 2차 고도화)

단일 랜딩 페이지(1 URL)만으로는 롱테일 키워드 유입에 한계가 있으므로, 후속으로 아래 정적 SEO 페이지를 확장합니다.
* `/docs/agent-install`: Linux/Windows `go-watchdog` 에이전트 1분 설치 가이드 (기술 검색 유입)
* `/docs/kakao-alert-setup`: 카카오 알림톡 & 슬랙 웹훅 연동 가이드 (실무자 검색 유입)
* `/alternatives/uptimerobot`: UptimeRobot 한국형 대안 비교 페이지 (전환율 높은 비교 키워드 타겟)

---

## 4. 구현 우선순위 및 작업 일정 (제안)

| 단계 | 작업 항목 | 주요 수정/생성 파일 | 기대 효과 |
| :--- | :--- | :--- | :--- |
| **1단계 (필수 기반)** | `page.tsx` SSR 분리 + `layout.tsx` 메타데이터 + `robots.ts` + `sitemap.ts` + `opengraph-image.tsx` | `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/opengraph-image.tsx` | 검색엔진 인덱싱 정상화, 공유 썸네일 확보 |
| **2단계 (AEO/GEO 핵심)** | `JsonLd.tsx` (`SoftwareApplication`, `FAQPage`) + `LandingFaq.tsx` + 비교표 + `public/llms.txt` | `src/components/JsonLd.tsx`, `src/components/LandingFaq.tsx`, `src/components/LandingHero.tsx`, `public/llms.txt`, `public/llms-full.txt` | 구글 리치 스니펫/AI Overview 및 ChatGPT·Perplexity 인용 근거 확보 |
| **3단계 (콘텐츠 확장)** | 설치/알림톡 가이드 및 대안 비교 페이지 구축 | `src/app/docs/*`, `src/app/alternatives/*` | 개발자·운영자 롱테일 검색 트래픽 유입 |

---

## 5. 적용 후 검증 체크리스트

* [ ] **SSR HTML 검증:** 비로그인 상태로 `GET /` 응답 HTML 소스(`curl` 또는 페이지 소스 보기)에 `<h1>`, 요금제, FAQ 본문, `<script type="application/ld+json">`이 JS 실행 없이 그대로 포함되는지 확인
* [ ] **크롤링 파일 확인:** `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/opengraph-image` HTTP `200` 응답 및 포맷 검증
* [ ] **구조화 데이터 검증:** Google Rich Results Test 및 Schema Markup Validator에서 `SoftwareApplication`, `FAQPage` 오류 0건 확인
* [ ] **검색엔진 등록:** Google Search Console 및 네이버 서치어드바이저(Naver Search Advisor)에 도메인 소유 확인 후 `sitemap.xml` 제출
* [ ] **성능/접근성 검증:** Lighthouse SEO 점수 100점 및 Core Web Vitals(LCP/CLS) 점검
* [ ] **GEO 인용 테스트:** 배포 후 ChatGPT Search, Perplexity, Gemini에 *"한국어 서버 모니터링 추천"*, *"카카오톡 장애 알림 무료 서비스"* 질의 시 `watchdog` 노출/인용 여부 주기적 추적

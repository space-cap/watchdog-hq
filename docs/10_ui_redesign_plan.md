# UI 리디자인 작업계획서 — watchdog-hq

> 작성일: 2026-08-19
> 대상 범위: 전체 프론트엔드 (랜딩·대시보드·로그인·공통 시스템)

---

## 1. 현황 진단 — "AI가 만든 것 같다"는 느낌의 원인

코드를 분석한 결과 아래 패턴들이 복합적으로 작용하고 있다.

### 1-1. 레이아웃 구조 문제

| 증상 | 위치 | 원인 |
|---|---|---|
| 헤더가 너무 작고 밋밋함 | `page.tsx` L79–L147 | 단순 flex 나열, 높이·리듬감 없음 |
| 탭 네비게이션이 박스 안에 갇혀 있음 | `page.tsx` L156–L177 | 세그먼트 컨트롤 스타일 → 실제 탭처럼 보이지 않음 |
| 푸터가 너무 얇고 정보가 빈약 | `page.tsx` L262–L269 | 콘텐츠 없이 2줄만 존재 |

### 1-2. 색상·스타일 일관성 문제

| 증상 | 위치 | 원인 |
|---|---|---|
| Light 모드에서 카드와 배경이 구별 불가 | `page.tsx`, `login/page.tsx` | 카드와 배경이 동일한 흰색 |
| 버튼이 전부 `rounded-full` 또는 `rounded-xl`로 통일 | 전체 | 형태 언어가 단조로움, 템플릿 느낌 |
| `theme-text-*` CSS 변수를 `!important`로 강제 | `globals.css` L54–L63 | Tailwind utility와 우선순위 전쟁 |
| 이모지를 아이콘 대용으로 남발 | 전체 | OS마다 렌더링이 달라 비전문적 |

### 1-3. 반응형(Responsive) 문제점

| 화면 크기 | 현재 문제 |
|---|---|
| **모바일(~640px)** | 헤더 우측 버튼 영역이 `flex-wrap`으로 아무데나 떨어짐 |
| **태블릿(641~1024px)** | 랜딩 가격표가 `md:grid-cols-3` + 가운데 카드 `scale-105` → 카드 잘림 |
| **대시보드 카드 그리드** | 카드 높이가 콘텐츠에 따라 들쭉날쭉해 격자 정렬 무너짐 |
| **로그인 페이지** | 배경 aurora 효과 있으나 레이아웃이 단순한 `flex center` 뿐 |

### 1-4. 인터랙션 문제

- `theme-card:hover`의 `translateY(-3px)`이 모든 카드에 적용 → 삭제 버튼 클릭 시에도 카드가 들뜸
- `animate-bounce`를 랜딩 배지에 사용 → 영구 반복으로 시각 피로도 높음
- `animate-ping`을 여러 곳에 중복 사용 → "너무 많이 깜빡인다"는 인상

---

## 2. 리디자인 방향 — 핵심 원칙 3가지

```
1. 사람이 직접 결정한 것처럼 보여야 한다
   이모지 → SVG 아이콘, 색상 palette 단순화, 여백 리듬 정비

2. 반응형이 "찌그러지지 않고" 작동해야 한다
   헤더 모바일 레이아웃 전면 재구성, 가격표 overflow 수정

3. 애니메이션은 "필요한 것만, 절제되게"
   animate-bounce 제거, animate-ping 대폭 축소, 호버 효과 정비
```

---

## 3. 작업 항목 (우선순위 순)

### Phase 1 — 기반 정비 (globals.css + layout.tsx) 🔴 최우선

#### 3-1. `globals.css` 리팩터링

- [ ] `!important` 제거 → Tailwind `@layer utilities`로 이전
- [ ] `theme-card` hover에 `will-change: transform` 추가 (GPU 가속)
- [ ] `--card-bg` light 모드 값을 `#ffffff` → `#f8fafc`로 변경해 배경과 구별
- [ ] `animate-bounce` keyframe을 자체 `@keyframes float-badge`로 교체 (진폭·속도 제어)
- [ ] 새 CSS 변수 추가: `--header-height: 64px`

#### 3-2. `layout.tsx` 개선

- [ ] aurora-blob 애니메이션 추가 (`@keyframes aurora-drift` — 아주 천천히 이동)
- [ ] dark 모드 기본값 지정 (`data-theme` 초기값 처리 스크립트를 layout에 inline)

---

### Phase 2 — 헤더 & 내비게이션 완전 재구성 (`page.tsx`) 🔴 최우선

**목표:** 모바일에서도 무너지지 않는 2-row 헤더

```
[데스크탑]
┌─────────────────────────────────────────────────────────┐
│  [W] watchdog-hq  v1.0        [테마] [유저정보] [LIVE]  │
│  탭: [헬스체크] [서버모니터]          [알림] [+ 등록]  │
└─────────────────────────────────────────────────────────┘

[모바일]
┌──────────────────────┐
│  [W] watchdog-hq  [≡] │  ← 햄버거 메뉴
└──────────────────────┘
       ↓ 펼치면
│  [테마] [로그인] [가입]  │
│  탭: [헬스] [서버]       │
```

- [ ] 헤더를 sticky top-0으로 변경, `backdrop-blur` 적용
- [ ] 모바일 햄버거 메뉴 (`MobileMenu.tsx` 컴포넌트 신규 생성)
- [ ] 탭을 세그먼트 박스에서 **언더라인 탭** 스타일로 변경
- [ ] 이모지(`📡`, `🖥️`) → SVG 아이콘으로 교체
- [ ] Active Polling 뱃지: 모바일에서는 탭 바 우측으로 이동

---

### Phase 3 — 랜딩 페이지(`LandingHero.tsx`) 개선 🟡 중요

#### Hero 섹션

- [ ] `animate-bounce` → `animate-none` + subtle `opacity` fade-in 으로 교체
- [ ] h1 텍스트 크기 조정: 모바일 `3xl`, 태블릿 `4xl`, 데스크탑 `6xl` 명확히 분리

#### 가격표(Pricing) 섹션

- [ ] `md:grid-cols-3` → `lg:grid-cols-3` 으로 변경 (태블릿은 1열)
- [ ] 가격표 카드 높이 통일: `flex flex-col justify-between` + `min-h-[380px]`

#### Feature Cards 섹션

- [ ] 이모지 아이콘(`📲 🌐 🔒`) → SVG 아이콘으로 교체
- [ ] 카드 hover 시 `border-color` 변경 추가

---

### Phase 4 — 대시보드 카드(`APICard.tsx`) 개선 🟡 중요

- [ ] 카드 전체 hover(`translateY`)를 **카드 헤더 드래그 영역**만 적용되도록 수정
- [ ] 이모지(`⚡`, `📟`, `🗑️`) → SVG 아이콘 교체
- [ ] `isFlashing` 효과: `scale-[1.01]` 제거, `ring` 효과만 유지
- [ ] OFFLINE 카드: dark 모드 `bg-red-950/30` 명확히 구분
- [ ] History dot: `h-3.5 w-2.5` → `h-4 w-2` (바 차트 스타일)
- [ ] 카드 하단 "ACTIVE" 뱃지: `animate-ping` → CSS `pulse-ring`으로 교체

---

### Phase 5 — 로그인/회원가입 페이지 개선 🟢 보통

- [ ] 로그인 카드: 배경과 명확히 구분되는 `backdrop-blur + border`
- [ ] 데스크탑 전용 **좌우 분할** 레이아웃 추가 (좌: 브랜딩, 우: 폼)
- [ ] `또는 이메일 로그인` divider: dark 모드에서 배경 투명 이슈 수정
- [ ] 소셜 로그인 버튼 hover 효과 개선

---

### Phase 6 — 공통 모달 개선 (`RegisterModal.tsx`, `AlertSettingsModal.tsx`) 🟢 보통

- [ ] 모달 진입 애니메이션: `@keyframes slide-up` + `opacity 0→1`
- [ ] 모달 오버레이: `bg-black/50` → `backdrop-blur-sm bg-black/40`
- [ ] 모달 내부 스크롤 영역 명확히 구분

---

## 4. SVG 아이콘 교체 전략

이모지 대신 **Lucide Icons** (`lucide-react`) 라이브러리 사용을 권장한다.

```bash
npm install lucide-react
```

| 현재 이모지 | 교체 아이콘 (Lucide) | 사용 위치 |
|---|---|---|
| 📡 | `<Radio />` | 헬스체크 탭, 빈 상태 |
| 🖥️ | `<Monitor />` | 서버 모니터 탭 |
| 🔔 | `<Bell />` | 알림 채널 설정 버튼 |
| ➕ | `<Plus />` | 헬스체크 등록 버튼 |
| ⚡ | `<Zap />` | 응답 속도 |
| 📟 | `<Hash />` | 응답 코드 |
| 🗑️ | `<Trash2 />` | 삭제 버튼 |
| 📲 | `<MessageSquare />` | 알림톡 기능 카드 |
| 🌐 | `<Globe />` | 분산 노드 기능 카드 |
| 🔒 | `<ShieldCheck />` | 보안 기능 카드 |

---

## 5. 반응형 브레이크포인트 정책 (통일)

| 이름 | 범위 | 주요 레이아웃 |
|---|---|---|
| `sm` | 0 ~ 640px | 1열, 햄버거 메뉴, 버튼 전체 너비 |
| `md` | 641 ~ 1024px | 2열 그리드, 헤더 인라인, 탭 표시 |
| `lg` | 1025px ~ | 3열 그리드, 가격표 3열, 로그인 좌우분할 |

> **핵심:** 현재 `md:grid-cols-3`으로 되어 있는 가격표를 `lg:grid-cols-3`으로 변경한다.
> 태블릿(iPad 등)에서 가격표 카드 잘림 현상이 제거된다.

---

## 6. 애니메이션 정책 (절제)

| 애니메이션 | 현재 | 변경 후 |
|---|---|---|
| 랜딩 배지 | `animate-bounce` (영구 반복) | `animate-fade-in` 1회만 |
| 상태 도트 | `animate-ping` 모든 카드 | 최신 점(마지막 dot)만 ping |
| 카드 데이터 갱신 | `ring + scale-[1.01]` | `ring`만 유지, scale 제거 |
| 테마 전환 | `transition: all 0.2s` | 유지 |
| 모달 진입 | 없음 | `slide-up + fade-in 0.25s` |

---

## 7. 작업 파일 목록

| 파일 | 작업 유형 |
|---|---|
| `src/app/globals.css` | MODIFY |
| `src/app/layout.tsx` | MODIFY |
| `src/app/page.tsx` | MODIFY |
| `src/components/LandingHero.tsx` | MODIFY |
| `src/components/APICard.tsx` | MODIFY |
| `src/app/login/page.tsx` | MODIFY |
| `src/components/MobileMenu.tsx` | **NEW** |
| `package.json` | MODIFY (lucide-react 추가) |

---

## 8. 예상 작업 규모

| Phase | 난이도 | 예상 시간 |
|---|---|---|
| Phase 1 · CSS 기반 정비 | 낮음 | 30분 |
| Phase 2 · 헤더 재구성 | 높음 | 2시간 |
| Phase 3 · 랜딩 개선 | 중간 | 1시간 |
| Phase 4 · APICard 개선 | 중간 | 1시간 |
| Phase 5 · 로그인 개선 | 낮음 | 30분 |
| Phase 6 · 모달 개선 | 낮음 | 30분 |
| **합계** | | **약 5~6시간** |

---

## 9. 진행 전 결정이 필요한 사항

아래 항목을 확인한 후 작업을 시작합니다.

1. **SVG 아이콘 라이브러리**: `lucide-react` 설치 허용 여부 (대안: inline SVG 직접 작성)
2. **로그인 페이지 좌우 분할 레이아웃**: 브랜딩 사이드패널 추가 원하는지 여부
3. **헤더 sticky 처리**: 스크롤 시 헤더가 상단에 고정되는 방식 원하는지 여부
4. **다크 모드 기본값**: 최초 접속 시 OS 설정 따를지 vs 라이트 모드 강제할지
5. **가격표 태블릿 레이아웃**: `1열` 전환 vs `overflow-x scroll` 방식 선택

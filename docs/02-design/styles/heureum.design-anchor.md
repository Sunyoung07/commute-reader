# Heureum Design Anchor — commute-reader-mvp

> **출처**: claude.ai/design 핸드오프 번들 v3 (2026-05-23 작성, 2026-05-24 anchor 잠금)
> **적용 범위**: V1 MVP (제출 마감 2026-05-25 23:55). V2 항목은 명시적으로 표시.
> **목적**: 토큰·컴포넌트·카피·인터랙션을 한 곳에 못 박아 디자인 디벨롭과 미래 참조의 single source of truth.

---

## 1. Identity

> **흐름 / Heureum**
>
> 출퇴근·이동 시간 동안 쌓아둔 콘텐츠를 **가볍게 비워내는** 모바일 서비스.

## 2. Mental Model (깨지면 product가 아님)

> **시간이 콘텐츠 깊이를 결정한다.**

## 3. Emotional Core

**살릴 것**
- 경쾌한 · 가벼운 · 빠른 · 흐르는 · 통과하는
- 부담을 비워내는 후련함
- 출퇴근의 grey함을 살짝 밝히는 작은 즐거움

**피해야 할 톤 (No-Go)**
- ❌ 정적·차분·명상적·도서관적
- ❌ Notion/Linear 같은 진지한 productivity
- ❌ 책·북마크·펜 같은 read-later 클리셰
- ❌ AI generic look (보라 그라데이션, sparkle)
- ❌ 무겁고 정돈된 카드 dashboard

**레퍼런스 톤**: 토스 · 스포티파이 모바일 · 당근 · 카카오뱅크

## 4. 시각 메타포

**선택 1 — 지하철 트랙 / 흐름**

콘텐츠가 정거장처럼 지나간다. 진행도 = 트랙 위 playhead가 정거장을 통과.

보조 메타포: **비워내기** (완료 화면 한정 — 큐 카운트 감소, 점선으로 빠진 자리)

> "지하철처럼 콘텐츠가 한 칸씩 지나가는 느낌. 차창 밖 풍경처럼 콘텐츠가 흘러감."

---

## 5. 컬러 토큰 (V1 = tangerine 팔레트 1종)

### 5.1 Mode (light 우선)
```css
--cream:              #F5F1E6;   /* 배경 (따뜻한 크림) */
--paper:              #FBF8EF;   /* 카드 */
--ink:                #1A1816;   /* 본문 (그래파이트) */
--ink2:               #3D3833;   /* 보조 텍스트 */
--muted-foreground:   #8C857B;   /* 캡션·meta */
--muted:              #EFECE2;   /* sub-section (cream보다 한 단계 어둠) */
--line:               #E5DDC9;   /* 보더·divider */
--shadow-strong: rgba(26,24,22,0.18);
```

> v1.0에서 `--muted: #8C857B`로 적힌 부분은 사실 `--muted-foreground` (caption 색)였음. v1.2에서 정정. `--muted`는 surface-soft 역할 (`#EFECE2`).

### 5.2 Accent (tangerine)
```css
--tang:      #FF5A1F;   /* 주요 액센트 (CTA·하이라이트·강조) */
--tang-soft: #FFE7DC;   /* 액센트 배경 (하이라이트 형광펜, soft chip) */
--moss:      #1F4A3A;   /* 보조 deep (출처 dot 보조용) */
--moss-soft: #D8E3DA;
```

### 5.3 V2 (skip 항목)
- 4 multi-palette (citrus / coral / vivid) — Tweaks 패널은 시안용 데모,  과제 범위 밖
- **다크 모드** — light 우선, dark 토큰 정의는 해두되 UI 토글은 V2

### 5.4 shadcn 매핑 (globals.css에서 교체)
| shadcn 토큰 | Heureum 값 |
|---|---|
| `--background` | `cream` |
| `--foreground` | `ink` |
| `--card` | `paper` |
| `--card-foreground` | `ink` |
| `--primary` | `ink` (검정 CTA 유지) |
| `--primary-foreground` | `paper` |
| `--secondary` | `tang-soft` |
| `--accent` | `tang` |
| `--accent-foreground` | `paper` |
| `--muted` | `paper` |
| `--muted-foreground` | `muted` |
| `--border` | `line` |
| `--input` | `line` |
| `--ring` | `tang` |
| `--radius` | `0.875rem` (시안의 카드 radius 16~22px 평균) |

---

## 6. 타이포

```
font-family: 'Pretendard', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
```

- 로드: `next/font/local` 또는 `pretendard` npm 패키지 (CDN 의존 X — 안정성)
- 패키지 권장: `pretendard` (variable font, subset 가능)
- 적용: `app/layout.tsx`에서 root에 적용 + html `lang="ko"`

### 위계
| 용도 | 크기 | weight | letter-spacing |
|---|---|---|---|
| Hero (완료 "후련하죠?") | 44px | 700 | -1.5 |
| H1 (페이지 헤드라인) | 25px | 700 | -0.5 |
| H2 (카드 헤더) | 23px | 700 | -0.5 |
| TL;DR body | 17px | 600 | -0.3 |
| Body | 15px | 500~600 | -0.2 |
| Meta | 12~13px | 500 | 0 |
| Caption | 10~11px | 700 | 0.9 (uppercase) |

`textWrap: 'balance'`는 헤드라인급에 적용.

---

## 7. 핵심 컴포넌트 (V1 신규)

### 7.1 `<Track>` — 지하철 트랙
**위치**: `components/app/heureum/Track.tsx`
**Props**: `{ items: number; current: number; height?: number }`
- 가로 라인 + 정거장 점 (items 수만큼 균등 배치)
- `current` < items: 진행 중 (탠저린 라인 + current dot 강조 ring)
- `current` >= items: 완료 (전체 트랙 탠저린)
- 0.4s cubic-bezier `(.2,.7,.3,1)` transition
- **사용처**: 02 리딩 상단 진행도, 01 세션 설정 카운터 시각화, 04 완료 상단

### 7.2 `<SourceDot>` — 출처 dot (favicon 하이브리드)
**위치**: `components/app/heureum/SourceDot.tsx`
**Props**: `{ url: string; contentType: 'text' | 'youtube'; size?: number }`
- youtube → 빨간 ▶ 글리프 (브랜드 컬러)
- 일반 URL → `https://www.google.com/s2/favicons?domain=${host}&sz=64`
- favicon 로드 실패 → ↗ 글리프 (tang 배경, fallback)
- 원형 컨테이너 (`--paper` 배경 + `--line` border)로 시안 톤 유지
- **사용처**: 03 홈 큐 리스트, 02 리딩 카드 헤더, 01 세션 설정 큐 미리보기

### 7.3 `<CarriageRow>` — 큐 카드
**위치**: `components/app/heureum/CarriageRow.tsx` (또는 KeepList 내부에 흡수)
- SourceDot + title + 압축률 바 (시각적 다이어그램) + 자수
- 압축률 따라 막대 줄어드는 시각 표현

### 7.4 보조 유틸
- `lib/utils/source-from-url.ts` — URL → favicon URL 변환 + youtube 판별
- (선택) `lib/utils/tier-from-time.ts` — 시간/콘텐츠당 분 → tier 라벨 ("한 입 크기"·"핵심만"·"훑어보기")

---

## 8. 마이크로 인터랙션 (globals.css `@keyframes`)

```css
@keyframes heureumPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%      { opacity: 0.4; transform: scale(0.85); }
}
@keyframes heureumResultPulse {
  0%   { transform: scale(0.98); opacity: 0.85; }
  60%  { transform: scale(1.012); }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes heureumRowPulse {
  0%   { background-color: var(--tang-soft); }
  100% { background-color: transparent; }
}
```

**사용 가이드**
- `heureumPulse 1.4s infinite` — 실시간 dot (Track current, 리딩 상단 시계)
- `heureumResultPulse .35s ease-out` — 슬라이더·입력 변경 시 결과 카드
- `heureumRowPulse .35s ease-out` — 큐 미리보기 카드 갱신

**화면 전환 (V2 가능, V1은 정적)**
- 01 → 02: 트랙 좌→우 흐름 + 첫 정거장 채워짐
- 02 → 02(다음): 본문 가로 슬라이드 + 차창 흐림 효과
- 03 → 01: "그대로 시작" = 01 한순간 미리보기 후 진입
- 04 진입: 큐 점 12개 → 좌측 3개 점선으로 0.4s 모션

---

## 9. 카피 사전 (Step 4에서 일괄 적용)

| 현재 코드 | → | Heureum |
|---|---|---|
| "큐레이션 시작" / "큐레이션 만들기" | → | **비우러 가기** |
| "큐레이션 만드는 중..." | → | **정거장 준비 중...** |
| "큐레이션 완료" | → | **후련하죠?** |
| "다 읽음" | → | **비우기** (개별) / **다음 정거장 →** (CTA) |
| "스킵" | → | **건너뛰기** (또는 그대로) |
| "다시 큐레이션" | → | **한 개 더 →** / **다음 흐름** |
| "Keep으로 돌아가기" | → | **오늘은 여기까지** |
| "남은 N분" | → | **N분 남음** (시각: 빨간 dot + pulse) |
| "X / N 카드" | → | **X / N 정거장** |
| "URL 추가" / "큐에 추가" | → | **키핑** (그대로 유지 가능) |
| (큐레이션 폼 헤더) | → | **오늘, 얼마나 비워볼까요?** |
| (큐 상태) | → | **N개가 쌓여 있어요. 이번 출근길에 가볍게?** |
| (큐레이션 완료 hero) | → | **방금 비웠어요** / **후련하죠?** |
| (큐 한도 도달 모달) | → | **큐가 가득 찼어요. 비우러 갈까요?** |

**한글 톤 룰**
- 존댓말 (-요체)
- 친근하지만 호들갑 X
- 명령형 대신 청유형 ("비울까요?" / "비우러 가기")
- 의문문 활용 ("후련하죠?" — 닫힌 질문)

---

## 10. 화면별 적용 가이드

### 10.1 세션 설정 (`/curate`)
- **현재**: CurateForm Option B 재설계 완료 — 자유 입력 + 자동 시간 pill + ± 카운터 + 결과 인디케이터 + CarriageRow 미리보기
- **V1 적용** (v1.3·v1.5 누적):
  - ✅ 상단 헤드라인 "오늘, **얼마나** 비워볼까요?" (tang 강조)
  - ✅ 직접 입력·카운트 섹션을 paper 카드 패널로 묶음
  - ✅ section heading 톤 (text-caption uppercase tang)
  - ✅ 숫자 라벨 강조 (tabular-nums + ink/tang)
  - ✅ 박스 활용도 경고 alert Heureum 톤 (raw amber → tang-soft)
  - ✅ CTA "비우러 가기 →" shadow-strong + "약 N분 · M개" 보조
  - ✅ **AutoTimePill** — 좌표 확정 시 검정 pill "약 N분" + Subway-line 비주얼 (좌측 출발 dot ─ pill ─ 우측 도착 dot) + "수정 →" ±5분 inline panel
  - ✅ **시스템 추천 ± 카운터** — `recommendedCount = round(minutes/9)`, 사용자 ± 누르면 "추천 N개" 뱃지로 토글 (sticky), preset 변경 시 reset
  - ✅ **결과 인디케이터** — ink 카드 (shadow-strong) + tang chip(tier) + 압축률 % + tang dot(heureumPulse) "실시간" + heureumResultPulse
  - ✅ **CarriageRow 큐 미리보기** — 오래된 N개 자동, compression에 따라 막대 1~4개·width 축소 ("시간이 콘텐츠를 짓누른다" 메타포)
  - ✅ Slider 제거 → ± 버튼으로 대체 (a11y aria-label 보강)
  - ✅ `lib/utils/tier-from-time.ts` 신규 — tierFromTime / compressionFromTime (CurateForm·CarriageRow·ResultIndicator 단일 진실원)
- **V2 / 보류**:
  - ✅ **자주 가는 역 chip** (v1.12) — `saved_stations` 신규 테이블, 큐레이션 실행 시 자동 upsert. /curate 진입 시 최근 5개 chip 노출. 1탭으로 빈 input에 자동 채움 (origin → dest 순). 시안 preset 칩의 V1.5 형태.
  - ✅ **역 한정 검색** (v1.12) — AddressAutocomplete에 categoryGroupCode="SW8" → 카페·식당·POI 미노출. product 정체성 "출퇴근=지하철" 강화.
  - 🟡 **즐겨찾기 경로 UI(saved_routes) 배제 유지** — preset 칩 출발+도착 쌍은 V2. `saved_routes` 테이블 코드 보존.
  - 🔴 V2: preset 칩 (시안의 핵심 메커니즘 — 출근길/퇴근길 1탭)
  - 🔴 V2: 무드 자동 전환 (출근/퇴근/주말 컨텍스트)
  - 🔴 V2: 카카오맵 신뢰 뱃지 (yellow chip)

### 10.2 리딩 (`/reader/[id]`)
- **현재**: 모든 카드 세로 스크롤 + react-markdown + prose CSS + Track 진행도
- **차용** (V1 적용):
  - ✅ ReaderProgress → `<Track>` 교체 (정거장 dot) + mm:ss 카운트다운 (v1.8)
  - ✅ 상단 "mm:ss 남음" + 빨간 pulse dot
  - ✅ 각 카드 헤더: SourceDot + origin meta + (분 · 원문 ↗)
  - ✅ prose CSS 커스터마이즈: blockquote 좌측 탠저린 바, ol/ul marker tang, h1~h4 강조
  - ✅ 각 카드 footer: "건너뛰기" / "비우기" (chapter form 적합)
  - ✅ **markdown 출력 구조 분기** (prompt v0.8 — Task #10 완료):
    - <3분/콘텐츠: flat (TL;DR 카드 불필요)
    - 3~5분/콘텐츠: `### TL;DR` + `1./2./3.` 핵심 + `>` 인용 1개
    - 5~7분/콘텐츠: + `### 섹션 헤더`로 흐름 분할
  - 🟡 **압축 strip** "8,400자 → 2,100자 · 75%↓" — **v1.10에서 UI 제거**. 이유: ResultIndicator의 시간 기반 compression(compressionFromTime)과 자수 기반(1-summary/original)이 같은 화면에서 다른 숫자로 표시되어 사용자 혼란 + LLM 약속 미지킴 시 거짓 숫자. DB 컬럼·migration·format-chars 유틸은 V2 가능성 위해 보존.
- **V2 (skip)**:
  - CTA "다음 정거장 →" — carriage form 한정
  - Carriage 형태 Reader (한 화면 한 정거장 + 가로 swipe + prefetch)

### 10.3 홈 / 큐 (`/keep`)
- **현재**: KeepInput + KeepList + KeepStatusCounter + KeepLimitModal
- **차용** (V1 적용):
  - ✅ 헤드라인 동적: 0개 = "오늘 키핑한 게 없어요." / 1개+ = "**N개**가 쌓여 있어요. 이번 출근길에 가볍게?"
  - ✅ KeepList에 SourceDot 적용 (인덱스 번호 dot → favicon)
  - ✅ KeepList 카드 Heureum 톤 (rounded-2xl, border-divider, bg-surface-card)
  - ✅ "글/YouTube" 텍스트 뱃지 제거 (SourceDot이 시각 식별자 대체)
  - ✅ KeepStatusCounter 평시 숨김, 한도 임박/도달 시 tang-soft alert
  - ✅ KeepInput 카피 통일: "추가" → "키핑", toast "키핑했어요"
- **V2 (skip)**:
  - 빈 큐 일러스트
  - 추천 흐름 카드 (saved_routes + 자동 추천 알고리즘)

### 10.5 인증 — 로그인 / 회원가입 (`/signin`, `/signup`)
- **현재**: 닉네임 + 비밀번호 폼 (Server Action + useActionState)
- **차용** (V1 적용):
  - ✅ (auth) layout 신규 — 상단 "흐름 ↗" 브랜드 wordmark (border-divider)
  - ✅ heading text-display + 친근한 카피 ("다시 만나요." / "흐름에 합류하기")
  - ✅ 부제 token (text-meta + text-text-muted)
  - ✅ raw text-red-500 → `var(--destructive)` token (anti-pattern 해결)
  - ✅ CTA shadow-strong + suffix "→"
  - ✅ Link 톤 — underline only → tang accent + underline-offset
  - ✅ CTA 카피 "로그인 →" / "흐름 시작하기 →" / pending "잠시만요..."

### 10.4 완료 (`/reader/[id]` 종료 시)
- **현재**: 🎉 + "큐레이션 완료" + 완독률 + 버튼 2개
- **차용**:
  - 상단 완료 Track (모든 정거장 통과)
  - 헤드라인: "방금 비웠어요" + Hero "후련하죠?" (44px)
  - 큐 변화 박스: `12 → 9` (전후 카운트, 큰 숫자, 점선 dot 12개 중 비워진 3개)
  - 세션 통계 셀 (X분 · N개 · 머리를 통과 N자)
  - CTA "오늘은 여기까지" / "한 개 더 →"
- **V2**: 주간 차트 (잉크 배경 hero, 데이터 부재로 V1 skip)

---

## 11. V1 범위 vs V2

### V1 (이번 디벨롭)
- ✅ Tangerine 1팔레트, light mode
- ✅ Pretendard 적용
- ✅ Track 컴포넌트 + SourceDot (favicon 하이브리드)
- ✅ Reader UI (Track 진행도, 카드 헤더 SourceDot, prose-heureum)
- ✅ 완료 화면 큐 변화 시각화
- ✅ 카피 톤 통일 (14곳)
- ✅ Keep 추가 시 title fetch (OpenGraph + YouTube oEmbed) — 시안의 진짜 콘텐츠 제목 표시 재현
- ✅ /keep 페이지 시안 톤 (헤드라인 동적, KeepList SourceDot, 카드 톤, Counter 평시 숨김)
- ✅ /curate Slider tang + 카드화 + heading·숫자 톤 + CTA shadow + alert Heureum
- ✅ /curate **Step 3c Option B** (즐겨찾기 UI 제외) — AutoTimePill + ± 카운터 + 결과 인디케이터 + CarriageRow
- ✅ /signin·signup (auth) layout 브랜드 + heading + 친근 카피 + raw 색 제거 + 링크 tang
- ✅ /curate 지하철 역 한정 검색 + 자주 가는 역 chip(자동 누적) + 도보 segment 숨김 (v1.12)
- ✅ Reader markdown 구조 분기 (prompt v0.8 — TL;DR + 핵심 + 인용 + 섹션 헤더, Task #10 완료)
- ✅ 무드 자동 caption (`MoodLabel` — /curate·/keep 헤더에 "출근길이에요 · 오전 8:14")
- 🟡 Reader 압축 strip — v1.10에서 UI 제거 (시간 기반 vs 자수 기반 충돌). DB 컬럼·migration·유틸은 V2 보존.
- 🟡 preset 칩 (즐겨찾기 UI) — V2 (사용자 결정 — 신중한 디자인 후)

### V2 (skip)
- ❌ Multi-palette (citrus/coral/vivid)
- ❌ Dark mode UI 토글
- ❌ 무드 자동 전환 (출근/퇴근/주말 컨텍스트)
- ❌ 6종 SourceDot (slack/카톡/메일 — 데이터 부재)
- ❌ Carriage 형태 Reader (한 화면 한 정거장 + 가로 swipe)
- ❌ 홈 추천 흐름 카드 (자동 추천 알고리즘 필요)
- ❌ 주간 차트 (통계 데이터 부재)
- ❌ 화면 전환 애니메이션 (Framer Motion 비용)

---

## 14. 디자인 시스템 구조 (Step 1.5에서 정립)

**근본 원칙**: 토큰만 박지 말고 **계층**으로 분리. 컴포넌트가 semantic만 참조하면 톤 조정·확장이 한 곳에서 끝남.

### 14.1 7 Layer

```
Layer 1. Primitive tokens   — raw 값        (--cream #F5F1E6, --tang #FF5A1F 등)
Layer 2. Semantic tokens    — 역할 기반     (--color-surface-card, --color-accent-fg 등)
Layer 3. Component tokens   — 컴포넌트별    (필요할 때 추가 — --track-passed-bg 등)
Layer 4. Typography scale   — 7단           (text-hero ~ text-caption)
Layer 5. Shadow / Elevation — 3단           (soft, medium, strong)
Layer 6. Animation tokens   — duration/ease (ease-flow, duration-pulse 등)
Layer 7. Style guide page   — /styles       (살아있는 카탈로그)
```

### 14.2 Semantic tokens (Layer 2)

| Token | Role | 값 (Layer 1) |
|---|---|---|
| `--color-surface-base` | 페이지 배경 | `--cream` |
| `--color-surface-card` | 카드·패널 | `--paper` |
| `--color-surface-soft` | sub-section | `--muted` |
| `--color-text-primary` | 본문·헤드라인 | `--ink` |
| `--color-text-secondary` | 보조 텍스트 | `--ink2` |
| `--color-text-muted` | caption·meta | `--muted-foreground` |
| `--color-text-on-accent` | 탠저린 위 텍스트 | `--paper` |
| `--color-text-on-ink` | 잉크 위 텍스트 | `--paper` |
| `--color-accent-fg` | 탠저린 전경 | `--tang` |
| `--color-accent-bg` | CTA·active 배경 | `--tang` |
| `--color-accent-bg-soft` | chip·highlight | `--tang-soft` |
| `--color-success-fg` | 모스 전경 | `--moss` |
| `--color-success-bg-soft` | 모스 soft | `--moss-soft` |
| `--color-divider` | 보더·구분선 | `--line` |

### 14.3 Typography (Layer 4)

| Token | 크기 | 용도 |
|---|---|---|
| `text-hero` | 44px | 완료 화면 "후련하죠?" hero |
| `text-display` | 25px | 페이지 헤드라인 |
| `text-headline` | 23px | 카드 헤더 |
| `text-lead` | 17px | TL;DR body |
| `text-body` | 15px | 본문 |
| `text-meta` | 12px | 보조 |
| `text-caption` | 10px | uppercase caption |

### 14.4 Shadow (Layer 5)

| Token | 용도 |
|---|---|
| `--shadow-strong` | CTA·결과 카드 (`0 8px 24px rgba(26,24,22,0.18)`) |
| `--shadow-medium` | 보조 강조 |
| `--shadow-soft` | 미세 elevation |

### 14.5 Animation (Layer 6)

| Token | 값 | 용도 |
|---|---|---|
| `--ease-flow` | `cubic-bezier(.2,.7,.3,1)` | Track·결과 transition (진행감) |
| `--ease-out-soft` | `cubic-bezier(.16,1,.3,1)` | 일반 hover·focus |
| `--duration-fast` | 150ms | hover |
| `--duration-pulse` | 350ms | 결과 펄스 |
| `--duration-track` | 400ms | 트랙 진행도 |

### 14.6 Style Guide Page (Layer 7)

**위치**: `/styles` (`app/styles/page.tsx`)
**역할**: 모든 토큰·컴포넌트·variant를 한 페이지에 시각화. 토큰 수정 시 즉시 confirm. 인수인계 시 첫 접근점.

**섹션** (현재 + Step 2~3에서 추가):
1. Primitive Colors (9종 swatch)
2. Semantic Colors (14종 매핑 표)
3. Typography (7단 sample)
4. Radius (6단 visual)
5. Shadow (3단 elevation)
6. Animation (3 keyframes live demo)
7. Buttons (shadcn variants)
8. Cards (paper·ink·accent)
9. Chips · Pills (5 variants)
10. Coming Next (Step 2+ 예고)

→ 추가 컴포넌트 (Track, SourceDot, CarriageRow, TL;DR 등)는 Step 2~3 진행하며 이 페이지에 누적.

### 14.7 사용 가이드

- 컴포넌트 작성 시 사용 가이드: `components/ui/README.md`
- 사용 우선순위: **semantic > shadcn > primitive**. 인라인 hex 금지.
- 새 컴포넌트는 만든 후 `/styles`에 즉시 추가 (검증·인수인계).

---

## 12. 출처 (Provenance)

- **번들 위치**: `/tmp/design/test/` (claude.ai/design 핸드오프, 임시 디렉토리)
- **chat1.md** — 사용자 의도·iteration 기록 (3 라운드: v1 첫시안 → v2 6개 보완 → v3 세션설정 재설계)
- **screens.jsx** (1155 lines) — 4 화면 React 구현 (SessionSetup / ReadingScreen / HomeScreen / DoneScreen)
- **heureum-theme.jsx** (88 lines) — palette / mood / mode 시스템 정의
- **index.html** (307 lines) — Pretendard CDN + 3 keyframes + designer note
- **본 anchor 작성**: 2026-05-24 (Claude Code 디벨롭 세션)
- **잠금 시점 product 상태**: bkit PDCA `do` phase, modulesCompleted = [module-1..7]

---

## 13. 변경 로그

| 날짜 | 변경 |
|---|---|
| 2026-05-24 | v1.0 작성. 시안 핸드오프 번들 v3 기준 anchor 잠금. |
| 2026-05-24 | v1.1 — V1 범위에 "Keep title fetch" 추가 (lib/fetchers/og-title.ts 구현 완료). |
| 2026-05-25 | v1.2 — 갭 검토 후 명확화: §5.1 `--muted` → `--muted-foreground` 정정, §10.2 Reader 압축 strip / "다음 정거장 →" CTA를 V2로 이동, §10.3 /keep 시안 톤 V1 적용 완료 표시, §11 V1 진행 상황 갱신. |
| 2026-05-25 | v1.3 — /curate 갭 6개 해결: Slider 컴포넌트 Heureum 톤(track=line/indicator=tang/thumb=tang dot+glow), 박스 활용도 경고 alert raw amber → tang-soft, 입력·슬라이더 섹션 paper 카드화, section heading text-caption tang, 숫자 라벨 tabular-nums + ink/tang, CTA shadow-strong. §10.1 V1 적용 완료 표시. 3c 보류 항목은 preset 칩·자동시간 pill·결과 인디케이터·CarriageRow로 명확히. |
| 2026-05-25 | v1.4 — §10.5 신규 (auth 화면 — /signin·signup). (auth) layout 신규 + heading 토큰화 + raw text-red-500 → var(--destructive) (anti-pattern 해결) + 친근 카피 + 링크 tang + CTA shadow. §11 V1에 /curate·/signin·signup 적용 추가. |
| 2026-05-25 | v1.5 — /curate Step 3c Option B 완료 (즐겨찾기 UI 배제 결정 반영). 신규 3 파일: lib/utils/tier-from-time.ts, components/app/heureum/AutoTimePill.tsx, components/app/heureum/CarriageRow.tsx. CurateForm 전면 재작성 — Slider 제거 + AutoTimePill + ± 카운터 + 결과 인디케이터 + CarriageRow 큐 미리보기. /styles에 §12·13·14 신규 섹션 추가. saved_routes는 백엔드 코드 보존, UI 호출만 제거. §10.1 V1 완료 표시, §11 갱신. |
| 2026-05-25 | v1.6 — Option α 갭 수정: 좌표 확정 전(`hasRoute === false`) ResultIndicator·BoxWarning·CarriageRow 미리보기 숨김. product 정체성("이동 컨텍스트 자동 입력 → 결과")과 일치. 산출 전엔 Route panel + Count panel + CTA만 표시. |
| 2026-05-25 | v1.7 — CarriageRow 부분 정정 (v1.6 과조정 catch): CarriageRow는 "내가 키핑한 콘텐츠"라 좌표와 무관 → 항상 표시. 단 압축률 표시(`compression` prop)는 좌표 확정 후에만 전달. 막대 시각화(시안 §477~519)는 직관 약함 + 실제 본문 자수 미반영(`keeps.body_chars` 컬럼 부재)으로 제거. 대신 키핑 날짜(`relativeTimeFromNow(keep.created_at)` — "방금/N분 전/어제/N일 전/N주 전") 추가. neuro 신규 `lib/utils/relative-time.ts`. /styles §13 갱신. |
| 2026-05-25 | v1.8 — 시안 매트릭스 점검 후 micro 갭 3건 보강: (1) ReaderProgress 시계 분 단위 → mm:ss 실시간 카운트다운 (client 컴포넌트 전환, setInterval 1초). (2) /keep KeepList 위 "전체 큐 · 가장 오래된 것부터" caption 추가. (3) ReaderEndScreen — 큐 변화 박스 아래 시안 §1099 "큐에 N개가 남아 있어요. 다음 출퇴근에 K개 정도 더?" 추천 (K = min(4, queueCountAfter)). |
| 2026-05-25 | v1.9 — 핵심 가치 부합 보류 3건 해소: (1) Reader prompt 가이드 분기 v0.8 (Task #10) — 3~5분=TL;DR+핵심+인용, 5~7분=+섹션 헤더. wedge 기술적 심장 완성. (2) 무드 자동 caption (MoodLabel) — /curate·/keep 헤더에 시간대별 컨텍스트 (출근길/퇴근길/주말/시간). 시안 HEUREUM_MOODS 단순화 V1. (3) Reader 압축 strip — `curation_items.original_chars` 컬럼 추가 (migration 0002_body_chars.sql), curate orchestrator에서 본문 자수 저장, 카드 헤더에 "8,400자 → 2,100자 · 75%↓" tang-soft chip 표시. compressionStrip/formatChars 유틸. 기존 데이터 null fallback 안전. |
| 2026-05-25 | v1.10 — 압축 strip UI 제거 (자수 기반 vs 시간 기반 충돌). ResultIndicator의 시간 기반 compression(compressionFromTime)과 카드 strip의 자수 기반(1-summary/original)이 다른 숫자로 표시되어 사용자 혼란 + LLM 약속 미지킴 시 거짓 숫자 위험. Reader 카드 헤더의 "N분 · 원문 ↗"이 시간 정보 충분 + ResultIndicator·CarriageRow·prose-heureum이 wedge 3중 시각화. DB 컬럼·migration·format-chars 유틸은 V2 가능성 위해 보존 (사용자가 supabase db push 이미 적용함). |
| 2026-05-25 | v1.11 — 제출 전 self-audit (5 페르소나) 보강: (1) Step 0 ODsay 길찾기 도입 — Haversine 추정(±15분 오차) → 환승 포함 정확한 대중교통 시간(±2~3분), Haversine fallback 유지. wedge "이동 시간 자동 산출" 정체성 회복. (2) `app/error.tsx`·`not-found.tsx` 신규 — runtime 에러·404 한국어 fallback (white screen 회피). (3) viewport meta 명시 (iOS Safari focus zoom 회피). (4) failed_urls UI — 추출 실패 host 목록 toast 노출. 신규 4파일: lib/fetchers/odsay.ts, app/error.tsx, app/not-found.tsx. |
| 2026-05-25 | v1.12 — /curate 지하철 역 한정 + 자주 가는 역 chip + 도보 숨김. (1) `searchPlaces`에 `categoryGroupCode` param 추가, AddressAutocomplete에 "SW8" 전달 → 카페·식당·POI 미노출, 역만. placeholder "역 이름 — 예: 강남역". (2) `saved_stations` 테이블 신규 (migration 0003). 큐레이션 실행 시 origin/destination 자동 upsert + use_count++. (3) StationChips 신규 — chip 1줄(최근 5개), 빈 input에 자동 채움. (4) RouteSegments에서 walk row 필터 (totalMinutes·환승 수는 도보 포함 합산 그대로). 신규 4파일: supabase/migrations/0003_saved_stations.sql, lib/db/queries/saved-stations.ts, components/app/curate/StationChips.tsx. ⚠️ 사용자 supabase db push 필요. |

---
template: design
version: 1.3
feature: commute-reader-mvp
project: commute-reader
date: 2026-05-22
author: 박선영
status: Draft
planning_doc: ../../01-plan/features/commute-reader-mvp.plan.md
---

# commute-reader-mvp Design Document

> **Summary**: 평소 키핑된 콘텐츠를 이동 시점의 가용 시간에 맞춰 동적 압축률로 요약·소비하는 시스템의 기술 설계 (Pragmatic Balance 아키텍처 채택).
>
> **Project**: commute-reader
> **Version**: 0.1
> **Author**: 박선영
> **Date**: 2026-05-22
> **Status**: Draft
> **Planning Doc**: [commute-reader-mvp.plan.md](../../01-plan/features/commute-reader-mvp.plan.md)

---

## Context Anchor

> Plan 문서에서 propagate됨. Design → Do handoff에서 strategic context를 유지.

| Key | Value |
|-----|-------|
| **WHY** | 콘텐츠 공급 폭증·이동시간 공백·정적 요약 한계가 누적된 콘텐츠 부채 문제. |
| **WHO** | 25~32세 정보 컬렉터형 직장인 (수도권 통근 30~60분, 모바일 위주, 기획자·PO·마케터·콘텐츠 큐레이터). |
| **RISK** | 동적 압축률 prompt가 시간 박스 안에서 변별력 있게 작동하지 않을 가능성 (핵심 wedge 실패). |
| **SUCCESS** | 배포된 라이브 URL에서 Keep → Curate → Reader 전체 flow가 끊김 없이 동작 + 본인·지인 실사용 검증 가능. |
| **SCOPE** | V1 = Keep / Curate (카카오맵+Jina+YouTube) / Reader / 크롬 확장 / 닉네임 인증. V2 = PDF·페르소나 학습·통계·GPS·추천. |

---

## 1. Overview

### 1.1 Design Goals

- **Wedge 보호**: 동적 압축률 prompt가 product의 심장 — template·iteration·검증 워크플로를 코드 구조의 1순위로.
- **외부 API 일관성**: OpenAI/Jina/YouTube/Kakao 4종 외부 통합에 timeout·retry·error normalize 단일 어댑터로 처리.
- **4일 안 동작 가능한 상태**: 어댑터·prompt 모듈은 분리하되, 그 외는 Next.js App Router 표준 흐름. boilerplate 최소.
- **scope creep 차단**: Plan §2.2 Out of Scope + CLAUDE.md §2.1 NO-GO를 코드 구조 단계에서 강제 (V2 항목은 파일·폴더 자체 없음).
- **콘텐츠 부채 청산 default**: Keep 한도(15) 도달 시 archive가 아닌 큐레이션 trigger가 UX 1순위.

### 1.2 Design Principles

- **단일 진실의 원천 (single source of truth)**: 외부 API당 한 어댑터, prompt당 한 template 파일.
- **Server-only secret 격리**: OpenAI·Kakao·Supabase Service Role 키는 Server Component / API route / Server Action에만.
- **Server Component 우선**: 데이터 fetch는 SC, interaction은 Client Component. `'use client'` 남용 금지.
- **CLAUDE.md 룰북 정렬**: 폴더 구조·네이밍·import 순서·환경변수 prefix 모두 CLAUDE.md §7·§8·§12를 single source.
- **Wedge 회귀 방지**: prompt 변경 = `scripts/test-prompt.ts` fixture 검증 후 반영. 변경 흐름은 `docs/build-log.md`에 남김.

---

## 2. Architecture

### 2.0 Selected Architecture: Option C — Pragmatic Balance

| Criteria | Option A: Minimal | Option B: Clean | Option C: Pragmatic |
|----------|:-:|:-:|:-:|
| **Approach** | Next.js 표준 + 추상화 없음 | Layer 명확 분리 + DI | 어댑터·prompt만 분리, 나머지 표준 |
| **New Files** | ~25 | ~60 | ~40 |
| **Complexity** | Low | High | Medium |
| **Maintainability** | Medium | High | High |
| **Effort** | Low | High | Medium |
| **외부 API 일관성** | Low | High | High |
| **Prompt iteration 추적** | Medium | High | High |
| **Recommendation** | 단순 hotfix | 장기 프로젝트 | **4일 MVP에 균형** |

**Selected**: **Option C** — Rationale: 4일·1인·신규 repo 조건에서 핵심 기술 리스크(prompt iteration·외부 API 일관성)를 어댑터·prompt 모듈 분리로 직접 완화. CLAUDE.md §7 폴더 구조와 정렬됨. Boilerplate은 4일 내 감당 가능.

### 2.1 Component Diagram

```
┌─────────────────┐    ┌──────────────────────────────┐    ┌──────────────────┐
│  Web (Browser)  │───▶│  Next.js Server              │───▶│  Supabase        │
│  Next.js App    │◀───│  - API routes / Server Action│◀───│  Postgres + Auth │
│  + shadcn/ui    │    │  - lib/llm /lib/prompts      │    │  + RLS           │
└─────────────────┘    │  - lib/fetchers (어댑터)     │    └──────────────────┘
        ▲              └──────┬───────────────────────┘
        │                     │
        │ (chrome.storage     │ 외부 API
        │  토큰 공유)         ▼
┌─────────────────┐    ┌──────────────────────────────┐
│ Chrome Extension│    │  OpenAI (gpt-4o)             │
│ MV3 (popup·bg)  │    │  Jina Reader                 │
└─────────────────┘    │  YouTube transcript          │
                       │  Kakao Map (길찾기)          │
                       └──────────────────────────────┘
```

### 2.2 Data Flow

**Keep flow**
```
User paste URL or Chrome ext click
  → POST /api/keep
  → 인증 verify → keeps 큐 갯수 체크 (< 15 ? add : trigger curation modal)
  → Jina/YouTube로 title prefetch (best-effort)
  → keeps INSERT (status='queued', created_at=now)
  → 응답
```

**Curate flow**
```
User clicks "지금 큐레이션 시작" (or 출퇴근 진입)
  → /curate 진입
  → mode 분기:
     (a) route:  즐겨찾기 선택 OR origin·destination 입력
                 → POST /api/routes/duration (Kakao 길찾기) → time_box_minutes 산출
     (b) manual: 사용자가 시간 박스 직접 슬라이더로 입력
                 → /api/routes/duration 건너뜀, 클라이언트 값 사용
  → POST /api/curate { time_box_minutes, content_count, mode, route_id? }
    → keeps FIFO N개 선택
    → 각 keep의 본문 추출 병렬 (text→Jina, youtube→transcript)
    → LLM 호출 (system + buildUserPrompt(contents, time_box))
    → curation_items INSERT
  → 응답: curation.id
  → /reader/{curation.id} 로 redirect
```

**Read flow**
```
User opens reader
  → GET /reader/{id} (Server Component, curation_items SELECT)
  → 카드 또는 챕터 UI 렌더 (디자인 단계 후 확정)
  → 사용자가 다 읽음/스킵 마킹
    → POST /api/curate/item/{id}/status
    → keeps.status 업데이트 ('archived' or 'skipped')
```

### 2.3 Dependencies

| Component | Depends On | Purpose |
|-----------|-----------|---------|
| `app/api/curate` | `lib/llm/llm` + `lib/prompts/dynamic-compression` + `lib/fetchers/{jina,youtube}` + `lib/db/queries/{keeps,curations}` | 큐레이션 orchestration |
| `app/api/routes` | `lib/fetchers/kakao-map` + `lib/db/queries/saved_routes` | 길찾기 시간 산출 + 즐겨찾기 |
| `app/api/keep` | `lib/db/queries/keeps` + `lib/fetchers/jina` (title prefetch) | URL 키핑 |
| `app/(auth)` | `lib/auth/nickname` + Supabase Auth client | 닉네임 ↔ dummy email 매핑 |
| `extension/popup` | Web 앱 `/api/keep` + `chrome.storage` | 현재 탭 URL 키핑 |

---

## 3. Data Model

### 3.1 Entity Definition

```typescript
// lib/db/types.ts
export type ContentType = 'text' | 'youtube';
export type KeepStatus = 'queued' | 'archived' | 'skipped' | 'failed';
export type CurationMode = 'route' | 'manual';
export type ReadStatus = 'unread' | 'read' | 'skipped';

export interface Keep {
  id: string;
  user_id: string;
  url: string;
  content_type: ContentType;
  title: string | null;
  status: KeepStatus;
  created_at: string;
  updated_at: string;
}

export interface SavedRoute {
  id: string;
  user_id: string;
  label: string | null;            // "출근", "퇴근", "학원" 등 사용자 명명
  origin_address: string;
  origin_lat: number;
  origin_lng: number;
  destination_address: string;
  destination_lat: number;
  destination_lng: number;
  last_used_at: string | null;
  created_at: string;
}

export interface Curation {
  id: string;
  user_id: string;
  time_box_minutes: number;
  content_count: number;           // 실제 큐레이션된 N
  mode: CurationMode;
  route_id: string | null;         // mode='route'일 때만
  created_at: string;
}

export interface CurationItem {
  id: string;
  curation_id: string;
  keep_id: string;
  summary_markdown: string;
  estimated_read_minutes: number;
  read_status: ReadStatus;
  order_index: number;             // 카드 순서
  created_at: string;
}
```

### 3.2 Entity Relationships

```
auth.users (Supabase)
   └── 1 ── 1 users (확장: nickname unique)
                    │
                    ├── 1 ── N saved_routes
                    ├── 1 ── N keeps
                    └── 1 ── N curations
                                    │
                                    └── 1 ── N curation_items
                                                  │
                                                  └── N ── 1 keeps  (참조)
```

### 3.3 Database Schema (Supabase / Postgres)

```sql
-- supabase/migrations/0001_initial.sql

-- ============ Tables ============

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null unique,
  created_at timestamptz not null default now()
);

create table public.saved_routes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  label text,
  origin_address text not null,
  origin_lat double precision not null,
  origin_lng double precision not null,
  destination_address text not null,
  destination_lat double precision not null,
  destination_lng double precision not null,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.keeps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  url text not null,
  content_type text not null check (content_type in ('text', 'youtube')),
  title text,
  status text not null default 'queued'
    check (status in ('queued', 'archived', 'skipped', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index keeps_user_status_created_idx
  on public.keeps(user_id, status, created_at);

create table public.curations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  time_box_minutes integer not null check (time_box_minutes between 1 and 180),
  content_count integer not null check (content_count between 1 and 15),
  mode text not null check (mode in ('route', 'manual')),
  route_id uuid references public.saved_routes(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.curation_items (
  id uuid primary key default gen_random_uuid(),
  curation_id uuid not null references public.curations(id) on delete cascade,
  keep_id uuid not null references public.keeps(id) on delete cascade,
  summary_markdown text not null,
  estimated_read_minutes integer not null,
  read_status text not null default 'unread'
    check (read_status in ('unread', 'read', 'skipped')),
  order_index integer not null,
  created_at timestamptz not null default now()
);

-- ============ RLS (Row Level Security) ============

alter table public.users enable row level security;
alter table public.saved_routes enable row level security;
alter table public.keeps enable row level security;
alter table public.curations enable row level security;
alter table public.curation_items enable row level security;

-- users: 자기 자신만 select/update
create policy "users_self_read" on public.users
  for select using (auth.uid() = id);
create policy "users_self_update" on public.users
  for update using (auth.uid() = id);

-- saved_routes: 본인 데이터만 모든 작업
create policy "saved_routes_owner_all" on public.saved_routes
  for all using (auth.uid() = user_id);

-- keeps: 본인 데이터만
create policy "keeps_owner_all" on public.keeps
  for all using (auth.uid() = user_id);

-- curations: 본인 데이터만
create policy "curations_owner_all" on public.curations
  for all using (auth.uid() = user_id);

-- curation_items: 본인 curation에 속한 것만
create policy "curation_items_owner_all" on public.curation_items
  for all using (
    exists (
      select 1 from public.curations c
      where c.id = curation_items.curation_id
        and c.user_id = auth.uid()
    )
  );

-- ============ Helpers ============

-- nickname → dummy email 변환은 client에서 (lib/auth/nickname.ts)
-- queued keep 갯수 helper (server에서 사용)
create or replace function public.queued_keeps_count(uid uuid)
returns integer language sql stable as $$
  select count(*)::int from public.keeps
  where user_id = uid and status = 'queued';
$$;
```

### 3.4 Keep 한도 정책

- **상수**: `KEEP_QUEUE_HARD_LIMIT = 15`, `KEEP_QUEUE_SOFT_WARN = 12`
- **위치**: `lib/constants.ts` 단일 정의, 모든 호출자가 import
- **확인 시점**: `POST /api/keep` 진입 직후 `queued_keeps_count(user_id)` 호출
  - count < 12: 일반 추가 (HTTP 201)
  - 12 ≤ count < 15: 추가 + 응답에 `softWarning: true` 동봉 (HTTP 200)
  - count ≥ 15: 추가 차단, **HTTP 409** + 응답 body `{ error: 'KEEP_LIMIT_REACHED', suggestion: 'start_curation' }` + 클라이언트는 '지금 큐레이션 시작' CTA 모달 표시
- **archive 단축**: 보조 UX. Reader 외 화면에서는 메뉴 deeper level에 위치. CTA 우선순위 1순위 ≠ archive.

---

## 4. API Specification

> Server Action과 API route를 혼합. **변경(write)은 Server Action 우선**, **외부 호출이 끼는 read·complex orchestration은 API route**.

### 4.1 Endpoint List

| Method | Path / Action | Description | Auth |
|--------|--------------|-------------|------|
| POST   | `signUpAction(nickname, password)` (Server Action) | 회원가입 (dummy email 매핑) | Public |
| POST   | `signInAction(nickname, password)` (Server Action) | 로그인 | Public |
| POST   | `signOutAction()` (Server Action) | 로그아웃 | Auth |
| POST   | `/api/keep` | URL 키핑 (queue 추가) — Chrome ext도 동일 endpoint 사용 | Auth |
| GET    | `/api/keep` | 본인 keep 큐 목록 (status filter) | Auth |
| POST   | `archiveKeepAction(id)` (Server Action) | 명시적 archive | Auth |
| POST   | `/api/routes/duration` | 카카오맵 길찾기 — 좌표 두 개 → 분 | Auth |
| POST   | `saveRouteAction(payload)` (Server Action) | 경로 즐겨찾기 저장 | Auth |
| GET    | `getSavedRoutesAction()` (Server Action) | 즐겨찾기 목록 | Auth |
| POST   | `/api/curate` | 큐레이션 생성 (FIFO N개 → LLM → curation_items) | Auth |
| GET    | `/api/curate/:id` | 큐레이션 결과 조회 | Auth |
| POST   | `markItemReadAction(itemId, status)` (Server Action) | 다 읽음/스킵 마킹 → keeps.status 업데이트 | Auth |

### 4.2 Detailed Specification

#### `POST /api/keep`

**Request:**
```json
{ "url": "https://example.com/article" }
```

**Response (201 Created):**
```json
{
  "data": {
    "id": "uuid",
    "url": "...",
    "title": "..." | null,
    "content_type": "text" | "youtube",
    "status": "queued"
  },
  "softWarning": false
}
```

**Response (200 with soft warning, 12 ≤ count < 15):**
```json
{
  "data": { ... },
  "softWarning": true,
  "message": "곧 큐가 가득 차요. 다음 이동 때 한 번 돌려보세요."
}
```

**Response (409 KEEP_LIMIT_REACHED):**
```json
{
  "error": {
    "code": "KEEP_LIMIT_REACHED",
    "message": "큐가 가득 찼습니다. 지금 큐레이션을 시작해 소화한 후 다시 추가하세요.",
    "suggestion": "start_curation"
  }
}
```

**Validation**: URL은 `https?://` scheme + `URL` 생성 가능. YouTube 도메인(`youtube.com`·`youtu.be`)이면 `content_type='youtube'`, 그 외 `text`.

#### `POST /api/routes/duration`

**Request:**
```json
{
  "origin": { "lat": 37.5, "lng": 127.0 },
  "destination": { "lat": 37.55, "lng": 126.97 }
}
```

**Response (200):**
```json
{
  "data": {
    "duration_minutes": 28,
    "distance_meters": 7400
  }
}
```

#### `POST /api/curate`

**Request:**
```json
{
  "time_box_minutes": 25,
  "content_count": 3,
  "mode": "route" | "manual",
  "route_id": "uuid" | null
}
```

**Response (201):**
```json
{
  "data": {
    "id": "uuid",
    "items": [
      {
        "id": "uuid",
        "keep_id": "uuid",
        "title": "...",
        "url": "https://...",
        "summary_markdown": "## 핵심\n...",
        "estimated_read_minutes": 8,
        "order_index": 0
      }
    ]
  }
}
```

**Internal sequence:**
1. queued keeps FIFO `content_count`개 SELECT (`order by created_at asc limit N`)
2. 각 keep에 대해 본문 추출 병렬 (`Promise.all`): `text→jina(url)`, `youtube→youtubeTranscript(url)`
3. 실패한 keep은 status='failed' 업데이트 후 큐레이션에서 제외 (남은 keep 수가 0이면 400 응답)
4. `buildUserPrompt({contents, time_box_minutes})` 조립 — **내부에서 `getCompressionGuide(time_box_minutes, contents.length)`를 호출해 압축 가이드 한 줄을 user prompt에 inject** → LLM 호출 (OpenAI chat completions, `response_format: json_object`)
5. 응답 JSON parse → curation + curation_items INSERT
6. 응답 반환

### 4.3 Error Response Format (공통)

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "사용자에게 보일 한국어 메시지",
    "details": { ... } // optional
  }
}
```

| Code | HTTP | Meaning |
|------|------|---------|
| `VALIDATION_ERROR` | 400 | 입력 validation 실패 |
| `UNAUTHORIZED` | 401 | 인증 필요 / 만료 |
| `KEEP_LIMIT_REACHED` | 409 | Keep 큐 한도 초과 |
| `EXTERNAL_API_TIMEOUT` | 504 | 외부 API timeout (Jina·Kakao 등) |
| `EXTERNAL_API_ERROR` | 502 | 외부 API 비정상 응답 |
| `EMPTY_QUEUE` | 400 | 큐에 큐레이션할 콘텐츠 없음 |
| `INTERNAL_ERROR` | 500 | 서버 내부 오류 |

---

## 5. UI/UX Design

### 5.1 Screen Layout

모바일 first. 320~430px viewport 기준. 모든 페이지 한 손 조작 가능.

```
┌────────────────────────────┐
│ Header                     │
│ (back / nickname / menu)   │
├────────────────────────────┤
│                            │
│ Main Area                  │
│                            │
├────────────────────────────┤
│ Bottom Tab (선택적)        │
│ [Keep] [큐레이션] [내정보] │
└────────────────────────────┘
```

### 5.2 User Flow

```
[게스트] → 회원가입(닉네임) → 자동 로그인
[로그인됨]
   ├─ Keep 페이지 (default)
   │    URL paste 추가, 큐 목록(15개 한도 상태 표시)
   │    └─ 15개 도달 시 추가 시도 → "지금 큐레이션 시작" 모달
   ├─ 큐레이션 시작 페이지
   │    1) 즐겨찾기 경로 선택 OR 직접 입력 (출발지·도착지)
   │    2) 시간 박스 자동 산출 (수정 가능)
   │    3) 콘텐츠 N개 (자동 = FIFO, 수동 슬라이더로 조정 가능)
   │    4) [큐레이션 만들기] 버튼
   │    → loading (10~30초 예상)
   │    → /reader/{id} redirect
   └─ Reader 페이지
        카드 또는 챕터 (디자인 후 확정)
        다 읽음 / 스킵 / 다음 / 원문 링크
        다 읽고 나면 → "이번 큐레이션 완료" 화면 → Keep 페이지로
```

### 5.3 Component List

| Component | Location | Responsibility |
|-----------|----------|----------------|
| `SignUpForm` / `SignInForm` | `components/app/auth/` | 닉네임·비밀번호 입력 + Server Action 호출 |
| `KeepInput` | `components/app/keep/` | URL paste + 추가 버튼 |
| `KeepList` | `components/app/keep/` | 큐 목록 + 상태 카드 + 한도 인디케이터 |
| `KeepLimitModal` | `components/app/keep/` | 15개 도달 시 "지금 큐레이션 시작" CTA 모달 |
| `RouteSelector` | `components/app/curate/` | 즐겨찾기 목록 + 직접 입력 toggle + 별표 저장 |
| `TimeBoxControl` | `components/app/curate/` | 시간 슬라이더 + 콘텐츠 갯수 슬라이더 |
| `CurationCard` (or `CurationChapter`) | `components/app/reader/` | 단일 큐레이션 카드 표시 (디자인 후 형태 확정) |
| `ReaderProgress` | `components/app/reader/` | 진행도·남은 시간 표시 |
| `ReadActionBar` | `components/app/reader/` | 다 읽음 / 스킵 / 원문 보기 |

### 5.4 Page UI Checklist

> **CRITICAL**: gap-detector가 각 항목 존재 여부 검증. 모든 페이지에 필수.

#### `/signup` 페이지
- [ ] Input: 닉네임 (영문·숫자·_, 3~20자 validation, 중복 시 inline 에러)
- [ ] Input: 비밀번호 (min 8자 validation)
- [ ] Input: 비밀번호 확인 (일치 validation)
- [ ] Button: 회원가입
- [ ] Link: 이미 계정이 있으면 로그인

#### `/signin` 페이지
- [ ] Input: 닉네임
- [ ] Input: 비밀번호
- [ ] Button: 로그인
- [ ] Link: 회원가입

#### `/keep` 페이지 (default 홈)
- [ ] Input: URL paste 영역
- [ ] Button: Keep 추가
- [ ] Counter: 현재 큐 갯수 / 15 (12개 이상 시 노란 색, 15개면 빨간 색)
- [ ] List: queued keep 카드들 (title, URL, content_type 뱃지)
- [ ] Empty state: "키핑된 콘텐츠 없음" 메시지
- [ ] Modal: 15개 도달 시 KeepLimitModal (CTA: "지금 큐레이션 시작")
- [ ] Banner: 12~14개 시 soft 알림 ("곧 한도, 다음 이동 때 한 번 돌려보세요")

#### `/curate` 페이지 (큐레이션 시작)
- [ ] Section: 즐겨찾기 경로 list (`saved_routes`, 별표 표시)
- [ ] Toggle: 직접 입력
- [ ] Input: 출발지 주소 (수동 입력 시)
- [ ] Input: 도착지 주소 (수동 입력 시)
- [ ] Button: 경로 별표로 저장
- [ ] Display: 산출된 이동시간 (예: "예상 28분")
- [ ] Slider: 시간 박스 (1~180분, default = 산출 시간)
- [ ] Slider: 콘텐츠 갯수 (1~min(큐, 5))
- [ ] Button: 큐레이션 만들기
- [ ] Loading: 처리 중 상태 (예상 시간 표시)
- [ ] Empty state: 큐 비었을 때 "Keep에 URL을 먼저 추가하세요"

#### `/reader/:id` 페이지
- [ ] Progress: 진행도 N/M
- [ ] Display: 남은 시간 (예상)
- [ ] Card: 현재 카드 (title, source URL, summary_markdown 렌더)
- [ ] Button: 다 읽음
- [ ] Button: 스킵
- [ ] Link: 원문 보기 (외부 새 탭)
- [ ] Button: 다음 카드 (또는 자동 스크롤 — 디자인 후 확정)
- [ ] End state: 모든 카드 소비 후 "큐레이션 완료" 화면 + Keep 페이지 이동 버튼

#### `/settings` 페이지 (선택적, V1 minimal)
- [ ] List: 즐겨찾기 경로 (label·origin·destination, 삭제 버튼)
- [ ] List: archive된 keeps (V1은 read-only)
- [ ] Button: 로그아웃

---

## 6. Error Handling

### 6.1 Error Code Definition

§4.3 참조. 추가 클라이언트 측 처리:

| Code | Client UI |
|------|-----------|
| `VALIDATION_ERROR` | Inline 폼 에러 + toast |
| `UNAUTHORIZED` | `/signin` redirect |
| `KEEP_LIMIT_REACHED` | KeepLimitModal 표시 (CTA: "지금 큐레이션 시작") |
| `EXTERNAL_API_TIMEOUT` | toast: "외부 서비스가 응답하지 않아요. 잠시 후 다시 시도해주세요." + 재시도 버튼 |
| `EXTERNAL_API_ERROR` | toast: 동일 + 실패한 keep은 status='failed' 표시 |
| `EMPTY_QUEUE` | `/keep`로 redirect + 안내 메시지 |
| `INTERNAL_ERROR` | toast: "예상치 못한 오류" + 새로고침 권고 |

### 6.2 외부 API 어댑터 에러 정책

각 어댑터 (`lib/fetchers/*.ts`, `lib/llm/llm.ts`)에 공통 패턴:

```typescript
async function withRetry<T>(fn: () => Promise<T>, opts: { timeout: number, retries?: number }) {
  // 1) AbortController로 timeout
  // 2) 실패 시 1회 retry (지수 백오프 X — 4일 MVP)
  // 3) retry도 실패 시 normalize 에러 throw: { code, message, cause }
}
```

- Jina: timeout 5s, retries=1
- Kakao: timeout 5s, retries=1
- YouTube transcript: timeout 8s, retries=1
- OpenAI: timeout 60s, retries=0 (재호출 비용 큼 — 사용자에게 즉시 노출)

---

## 7. Security Considerations

- [x] **API 키 격리**: server-only `.env.local`만 (CLAUDE.md §12). client 노출은 `NEXT_PUBLIC_` 명시.
- [x] **Supabase RLS**: 모든 테이블 enable + 본인 row만 access (§3.3). Service Role 키는 server에서만.
- [x] **Input validation**: zod schema로 URL·nickname·password·time_box_minutes·content_count·좌표 모두 validate.
- [x] **XSS 방지**: summary_markdown은 sanitize 후 렌더 (`react-markdown` + `rehype-sanitize`). raw HTML 금지.
- [x] **HTTPS**: Vercel 기본 적용.
- [x] **Rate Limiting (V1 minimal)**: API route 단에 IP 기반 1분당 30 req (Vercel KV 또는 in-memory map). MVP라 over-engineering 금지.
- [ ] **OWASP CSRF**: Server Action 사용 시 Next.js 기본 처리. API route는 same-origin 정책 + Supabase JWT verify.
- [ ] **Chrome ext 토큰 만료**: `chrome.storage.sync`에 토큰 + expiry. 만료 시 Web 로그인 페이지로 redirect.

---

## 8. Test Plan

> **방향**: 4일 MVP에 정식 test suite 작성은 over. 대신 **수동 시나리오 + prompt fixture 콘솔 검증**을 중심.

### 8.1 Test Scope

| Type | Target | Tool | Phase |
|------|--------|------|-------|
| **Prompt Fixture** | 동적 압축률 prompt | `scripts/test-prompt.ts` (콘솔) | Do (필수) |
| **수동 L1** | 주요 API endpoint | curl / Postman | Do (수동 spot-check) |
| **수동 L3** | 회원가입 → Keep → 큐레이션 → Reader 골든패스 | 브라우저 | Do (필수) |
| **Playwright (선택)** | 시간 남으면 핵심 1~2개 시나리오만 | Playwright | Do (선택) |

### 8.2 Prompt Fixture (필수 — wedge 회귀 방지)

> **Gate**: `lib/prompts/dynamic-compression.ts` 또는 `getCompressionGuide` 수정 시 fixture 5종 콘솔 재실행 결과를 `docs/build-log.md`에 기록 후 commit. 통과하지 못한 변경은 main에 들어가지 않는다.

`scripts/test-prompt.ts`에 fixture 정의. 매 prompt 변경마다 실행.

| # | time_box | content_count | 콘텐츠 fixture | 검증 |
|---|:-:|:-:|---|---|
| 1 | 5 | 1 | 긴 글 1개 (5000+ 단어) | 핵심 1줄 + 결론, ≤ 5분 분량 |
| 2 | 5 | 3 | 글 3개 | 각 1줄 핵심만, 합산 ≤ 5분 |
| 3 | 15 | 3 | 글 3개 | 챕터별 핵심 + 인용, 합산 ≤ 15분 |
| 4 | 30 | 1 | 긴 글 1개 | 원문 60~80% 분량 |
| 5 | 30 | 5 | 글 5개 | 시간 분배 균형, 합산 ≤ 30분 |

검증 항목 (모든 fixture 공통):
- 시간 안에 진짜 다 읽힐 분량인가? (estimated_read_minutes 합산)
- URL이 빠지지 않았나?
- 한국어로 나왔나?
- 원문에 없는 정보 추가됐나?
- JSON parse 성공?

실패 케이스 → `docs/build-log.md`에 v1→v2 흐름으로 기록.

### 8.3 수동 L3 시나리오 (Definition of Done 검증)

**시나리오 1: 신규 사용자 골든패스**
1. 회원가입(닉네임) → 자동 로그인 → `/keep` 진입
2. URL 3개 paste (텍스트 2개 + YouTube 1개) → 큐 목록에 표시 확인
3. "큐레이션 시작" → 직접 입력으로 origin·destination → 시간 산출 → "큐레이션 만들기"
4. Reader에서 3개 카드 모두 소비 → 다 읽음 마킹
5. `/keep` 돌아와서 큐 비어있는지 확인 (archived 상태)

**시나리오 2: Keep 한도 동작**
1. 12개 keep → soft 알림 banner 표시
2. 15개 keep → 16번째 추가 시도 → KeepLimitModal 표시 + "지금 큐레이션 시작" CTA

**시나리오 3: 즐겨찾기 경로**
1. `/curate`에서 origin·destination 입력 → 별표로 저장
2. 다음 `/curate` 진입 시 즐겨찾기 list 노출 → 한 번 클릭으로 산출

**시나리오 4: 크롬 확장**
1. unpacked 설치 → 임의 페이지에서 popup 클릭 → 토큰 있으면 Keep 추가
2. 토큰 없으면 Web 로그인 페이지로 리다이렉트

### 8.4 Seed Data

- **불필요** (V1은 본인 dogfooding 위주). 단 prompt fixture용 본문 5종은 `scripts/_fixtures/`에 markdown으로 보관.

---

## 9. Clean Architecture (경량)

> Option C — 어댑터·prompt만 분리. 전통적 Layer는 강제하지 않되, **dependency 방향은 유지**.

### 9.1 Layer 매핑

| Layer | 책임 | 위치 |
|-------|------|------|
| **Presentation** | UI components, pages, hooks | `app/`, `components/` |
| **Application** | API route handler / Server Action — orchestration | `app/api/`, server actions in `app/(app)/*/actions.ts` |
| **Domain** | 도메인 타입·constants·core 룰 | `lib/db/types.ts`, `lib/constants.ts` |
| **Infrastructure** | 외부 API 어댑터·DB 클라이언트·prompt template | `lib/llm/`, `lib/fetchers/`, `lib/db/`, `lib/prompts/`, `lib/auth/` |

### 9.2 Dependency 방향

```
Presentation ──→ Application ──→ Infrastructure
                       │              │
                       └──→ Domain ←──┘
```

- Presentation은 Infrastructure 직접 import 금지 (Server Action / API route 경유)
- Infrastructure는 Domain만 의존, Presentation·Application 모름

### 9.3 Import 규칙 (Pragmatic)

| From | Can Import | Cannot |
|------|------------|--------|
| `components/`, `app/(app)/*/page.tsx` | `lib/db/types.ts`, `lib/constants.ts`, server actions | `lib/fetchers/`, `lib/llm/` 직접 |
| `app/api/*/route.ts` | `lib/{llm,prompts,fetchers,db,auth}/` | `components/` |
| `lib/llm/`, `lib/prompts/`, `lib/fetchers/` | `lib/db/types.ts`, `lib/constants.ts` | 다른 `lib/` 모듈 (서로 독립) |

### 9.4 This Feature's Layer Assignment

| Component | Layer | Location |
|-----------|-------|----------|
| `KeepInput`, `KeepList`, `Reader*` | Presentation | `components/app/` |
| `signUpAction`, `markItemReadAction`, etc. | Application | `app/(app)/*/actions.ts` |
| `POST /api/curate`, `POST /api/keep` | Application | `app/api/*/route.ts` |
| `Keep`, `Curation`, `SavedRoute` type | Domain | `lib/db/types.ts` |
| `KEEP_QUEUE_HARD_LIMIT`, `KEEP_QUEUE_SOFT_WARN` | Domain | `lib/constants.ts` |
| `llm.ts`, `jina.ts`, `youtube.ts`, `kakao-map.ts` | Infrastructure | `lib/llm/`, `lib/fetchers/` |
| `supabase.ts (server/browser)`, `queries/*.ts` | Infrastructure | `lib/db/` |
| `nickname.ts` (dummy email 매핑) | Infrastructure | `lib/auth/` |
| `dynamic-compression.ts` (template + builder) | Infrastructure | `lib/prompts/` |

---

## 10. Coding Convention Reference

> CLAUDE.md §8 / §11 / §18을 single source. 본 섹션은 이 feature에 적용된 항목만 명시.

### 10.1 Naming

(CLAUDE.md §8 그대로) — 파일 kebab-case / 컴포넌트 PascalCase / 함수 camelCase / DB snake_case / env UPPER_SNAKE.

### 10.2 Import Order

(CLAUDE.md §18 그대로) — React → Next → 외부 lib → 내부 모듈 → 타입.

### 10.3 Environment Variables

(CLAUDE.md §12 그대로) 5종 + `.env.example` 동시 갱신.

### 10.4 This Feature's Conventions

| 항목 | 적용 |
|------|------|
| 컴포넌트 디렉토리 | `components/ui/`(shadcn) + `components/app/{domain}/`(도메인별) |
| Server Action 파일 | `app/(app)/{route}/actions.ts` 단일 파일에 묶음 |
| API route 파일 | `app/api/{resource}/route.ts` (Next.js 표준) |
| DB 쿼리 모듈 | `lib/db/queries/{entity}.ts` 한 파일 = 한 entity의 모든 query |
| Prompt 파일 | `lib/prompts/{purpose}.ts` + inline docstring (CLAUDE.md §10) |
| 어댑터 함수 시그니처 | `async function fetch{Source}({input}): Promise<{result}>` + throw normalized error |
| 에러 throw | `class AppError extends Error { code, status, details }` (`lib/errors.ts`) |

---

## 11. Implementation Guide

### 11.1 File Structure

```
app/
├── (auth)/
│   ├── signup/page.tsx + actions.ts
│   └── signin/page.tsx + actions.ts
├── (app)/
│   ├── layout.tsx                    (auth guard)
│   ├── keep/page.tsx + actions.ts
│   ├── curate/page.tsx + actions.ts
│   ├── reader/[id]/page.tsx + actions.ts
│   └── settings/page.tsx + actions.ts
├── api/
│   ├── keep/route.ts
│   ├── routes/duration/route.ts
│   └── curate/route.ts
├── layout.tsx
├── page.tsx                          (landing → redirect /keep or /signin)
└── globals.css

components/
├── ui/                               (shadcn CLI로 추가)
└── app/
    ├── auth/{SignUpForm,SignInForm}.tsx
    ├── keep/{KeepInput,KeepList,KeepLimitModal,KeepStatusCounter}.tsx
    ├── curate/{RouteSelector,TimeBoxControl,CurationLoading}.tsx
    └── reader/{CurationCard,ReaderProgress,ReadActionBar,EndScreen}.tsx

lib/
├── constants.ts                      (KEEP_QUEUE_HARD_LIMIT, SOFT_WARN, prompt anchors)
├── errors.ts                         (AppError class + error codes)
├── llm/
│   └── llm.ts                        (OpenAI SDK + withRetry wrapper)
├── prompts/
│   ├── dynamic-compression.ts        (system + buildUserPrompt + getCompressionGuide)
│   └── types.ts
├── fetchers/
│   ├── jina.ts
│   ├── youtube.ts
│   └── kakao-map.ts
├── db/
│   ├── supabase.ts                   (server/browser client 분리)
│   ├── types.ts                      (Keep, SavedRoute, Curation 등)
│   └── queries/
│       ├── keeps.ts                  (listQueued, insertKeep, updateStatus, countQueued)
│       ├── saved-routes.ts
│       ├── curations.ts
│       └── curation-items.ts
├── auth/
│   └── nickname.ts                   (toEmail, validateNickname)
└── utils/

extension/
├── manifest.json                     (MV3)
├── popup.html
├── popup.tsx                         (현재 탭 URL 표시 + 저장 버튼)
├── background.ts                     (token 관리)
├── styles.css
└── README.md                         (unpacked 설치법)

supabase/
└── migrations/
    └── 0001_initial.sql

scripts/
├── test-prompt.ts                    (prompt fixture 검증)
└── _fixtures/                        (markdown 5종)

docs/
├── 01-plan/features/commute-reader-mvp.plan.md
├── 02-design/features/commute-reader-mvp.design.md   (본 문서)
└── build-log.md                      (구현 단계에서 추가)
```

### 11.2 Implementation Order

1. **Foundation**: `create-next-app` + shadcn CLI + Supabase 프로젝트 + `.env.local` + `lib/constants.ts`, `lib/errors.ts`
2. **DB & Auth**: 마이그레이션 0001 적용 → `lib/db/supabase.ts` → `lib/auth/nickname.ts` → `app/(auth)/`
3. **Keep**: `lib/db/queries/keeps.ts` → `app/api/keep/route.ts` → `app/(app)/keep/page.tsx` + components
4. **Curate (코어)**:
   - `lib/llm/llm.ts` + `lib/prompts/dynamic-compression.ts`
   - `scripts/test-prompt.ts` 작성 → fixture 5종 콘솔 검증 (코드 반영 전 prompt 안정화)
   - `lib/fetchers/jina.ts`, `lib/fetchers/youtube.ts`
   - `lib/fetchers/kakao-map.ts` + `app/api/routes/duration/route.ts`
   - `app/api/curate/route.ts` + `app/(app)/curate/page.tsx` + components
5. **Reader**: `app/(app)/reader/[id]/page.tsx` + components + markItemReadAction
6. **Vercel 배포**: env vars 등록 → preview → production
7. **수동 L3 시나리오 4종 검증** (브라우저 + 모바일 viewport)
8. **크롬 확장**: `extension/` 작성 → unpacked 설치 시연 → README에 설치법 명시
9. **README + build-log 정리** → 공유

### 11.3 Session Guide

> 진척 기반. Day 고정 X. 모듈 단위 `/pdca do --scope module-N`으로 분리 가능.

#### Module Map

| Module | Scope Key | 포함 | Estimated Turns |
|--------|-----------|------|:--:|
| Foundation | `module-1` | create-next-app, shadcn, Supabase init, lib/constants/errors, env 셋업 | 20~30 |
| Auth + DB | `module-2` | 마이그레이션 0001, supabase client, nickname 매핑, (auth) 라우트 + form | 30~40 |
| Keep | `module-3` | keeps queries, /api/keep, /keep 페이지 + components + 한도 정책 | 30~40 |
| Curate (코어) | `module-4` | llm/prompts/fetchers + test-prompt fixture 검증 + /api/curate + /curate UI | 50~70 |
| Reader | `module-5` | /reader/[id] + components + markItemReadAction + end state | 25~35 |
| Deploy + 수동검증 | `module-6` | Vercel 배포, env 설정, L3 시나리오 4종, 모바일 viewport | 20~30 |
| Chrome Ext | `module-7` | extension/ MV3, popup, background, README 설치법 | 25~35 |
| Docs + Submit | `module-8` | README, build-log 정리, 공유 | 15~20 |

#### Recommended Session Plan

| Session | Phase | Scope | Turns |
|---------|-------|-------|:--:|
| Session 1 | Plan + Design (완료) | 전체 | 50~60 |
| Session 2 | Do | `--scope module-1,module-2` | 50~70 |
| Session 3 | Do | `--scope module-3,module-4` | 80~110 |
| Session 4 | Do | `--scope module-5,module-6` | 45~65 |
| Session 5 | Do | `--scope module-7,module-8` | 40~55 |
| Session 6 | Check + 제출 | 전체 | 30~40 |

> **주의**: Curate (module-4)가 가장 큼. prompt fixture 검증에 시간 투자가 핵심. 코드 시작 전 콘솔 검증 30분이 디버깅 5시간을 막음.

---

## 12. CLAUDE.md 갱신 사항 (본 설계 반영)

본 Design은 CLAUDE.md의 일부 섹션과 정렬되어야 함. **module-2(DB 마이그레이션) 진입 전 반드시 처리** — 그 전에 schema가 두 문서에서 어긋나면 작업 중 혼선.

| CLAUDE.md 섹션 | 현재 | 갱신 |
|----------------|------|------|
| **§5 데이터 모델** | `user_routes (label='home'\|'office')` | `saved_routes (origin·destination 좌표·주소·label·last_used_at)` (본 설계 §3) |
| **§6 FIFO Queue 정책** | "보정 알고리즘 V2" 만 명시 | + "Keep 한도 15 (`lib/constants.ts`), 한도 도달 시 큐레이션 trigger가 default UX" 추가 |

**처리 순서**: module-1 Foundation 첫 commit으로 CLAUDE.md 갱신 → build-log에 한 줄 기록 → module-2 진입.

> Status (2026-05-22 v0.1 검증 시점): 이미 검증 직후 본 sync 작업이 수행돼 CLAUDE.md §5·§6은 본 Design과 정렬됨. 구현 진입 시 재확인만 하면 됨.

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-05-22 | Initial draft. Plan v0.2 흡수, Architecture Option C 선정, 데이터 모델·API·UI·prompt·세션 가이드 작성. | 박선영 |

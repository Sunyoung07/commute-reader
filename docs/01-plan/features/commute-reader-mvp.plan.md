---
template: plan
version: 1.3
feature: commute-reader-mvp
project: commute-reader
date: 2026-05-22
author: 박선영
status: Draft
---

# commute-reader-mvp Planning Document

> **Summary**: 평소 우리 앱에 키핑해둔 콘텐츠를 출퇴근·이동 시점의 가용 시간에 맞춰 동적 압축률로 요약해 모바일 reader로 끝까지 소비하게 만든다.
>
> **Project**: commute-reader
> **Version**: 0.1
> **Author**: 박선영
> **Date**: 2026-05-22
> **Status**: Draft

---

## Executive Summary

| Perspective | Content |
|-------------|---------|
| **Problem** | 매일 콘텐츠를 저장하지만 시간 미스매치로 콘텐츠 부채가 쌓이고, 비어있는 이동 시간은 수동·산만 미디어로 채워진다. |
| **Solution** | 평소 앱에 URL을 키핑하고, 이동 시점에 카카오맵으로 산출된 이동시간에 맞춰 Claude가 압축률을 동적 분배한 요약을 모바일 reader로 소비한다. |
| **Function/UX Effect** | 한 번의 경로 선택(즐겨찾기 또는 직접 입력)만으로 큐의 오래된 콘텐츠가 시간 박스 안에 다 들어가는 분량의 카드로 변환돼 끝까지 읽힌다. |
| **Core Value** | "시간이 콘텐츠 깊이를 결정한다" — 사용자의 가용 시간이 콘텐츠 깊이의 단일 결정자. |

---

## Context Anchor

> Auto-generated from Executive Summary. Propagated to Design/Do documents for context continuity.

| Key | Value |
|-----|-------|
| **WHY** | 콘텐츠 공급 폭증·이동시간 공백·정적 요약 한계가 누적된 콘텐츠 부채 문제. |
| **WHO** | 25~32세 정보 컬렉터형 직장인 (수도권 통근 30~60분, 모바일 위주, 기획자·PO·마케터·콘텐츠 큐레이터). |
| **RISK** | 동적 압축률 prompt가 시간 박스 안에서 변별력 있게 작동하지 않을 가능성 (핵심 wedge 실패). |
| **SUCCESS** | 배포된 라이브 URL에서 Keep → Curate → Reader 전체 flow가 끊김 없이 동작 + 본인·지인 실사용 검증 가능. |
| **SCOPE** | V1 = Keep / Curate (카카오맵+Jina+YouTube) / Reader / 크롬 확장 / 닉네임 인증. V2 = PDF·페르소나 학습·통계·GPS·추천. |

---

## 1. Overview

### 1.1 Purpose

AI로 콘텐츠 생산 비용이 사실상 0에 수렴하면서 공급이 폭증하고 있다. 매월 약 312M의 AI-assisted 웹페이지가 publish되며, 이는 1년 전 대비 4배 수준이다. 사람들은 의미 있다고 느낀 콘텐츠를 카톡 '나에게 보내기'·노션·트위터 북마크·슬랙 저장 등 분산된 채널에 매일 쌓지만, 실제로 다시 펼쳐 보지 않는다 — 이것이 콘텐츠 부채다. 동시에 출퇴근·이동에 매일 1시간 안팎의 시간이 비어 있지만 음악·메신저·숏폼 같은 수동적·산만한 소비로 채워진다.

이 feature는 두 가지를 연결한다 — **평소 키핑된 콘텐츠**와 **이동 시점의 시간 박스**. 사용자가 매번 가용 시간을 의식하지 않아도 카카오맵이 산출한 이동시간에 맞춰 Claude가 콘텐츠 N개의 압축률을 동적으로 분배하고, 모바일 reader에서 진행도·남은 시간이 표시되는 카드 형태로 소비된다.

### 1.2 Background

 Product Engineer  과제(2026-05-19 안내, 2026-05-25 23:55 공유)의 V1 MVP. 도메인 = AI 요약/큐레이션 (3개 제시 도메인 중 자체 선택). Wedge = "시간이 콘텐츠 깊이를 결정한다 — 시간 박스 + 동적 압축률 큐레이션". 4일 안 동작 가능한 상태 + 본인·지인이 실제로 사용해볼 수 있는 라이브 URL이 목표.

### 1.3 Related Documents

- `CLAUDE.md` — 프로젝트 룰북, NO-GO, 스택, 데이터 모델 가이드, 의사결정 로그
- `docs/build-log.md` — 시행착오·prompt iteration·의사결정 흐름 (구현 단계에서 추가)
- 외부 자료(별도 보관): 도메인 선택 근거·페르소나 정의·페인포인트 데이터·경쟁사 분석·과제 안내·JD 등은 본 레포 외 별도 디렉토리에 보관.

---

## 2. Scope

### 2.1 In Scope (V1)

- [ ] **인증**: 닉네임 + 비밀번호 회원가입·로그인 (Supabase Auth + dummy email 매핑 `${nickname}@app.local`)
- [ ] **URL Keep (앱 내)**: paste 입력 → FIFO queue 저장 + 메타데이터(title) prefetch
- [ ] **Keep 큐 갯수 제한**: hard limit 15. 한도 도달 시 '지금 큐레이션 시작' CTA로 소화 유도 (archive는 보조 옵션)
- [ ] **크롬 확장 (V1 포함)**: Manifest V3, 현재 탭 URL을 클릭 한 번에 Keep, unpacked 배포
- [ ] **경로 저장 (즐겨찾기)**: 길찾기 화면에서 입력한 임의 origin·destination을 별표로 저장. 다음 큐레이션 시 즐겨찾기에서 한 번 클릭으로 재사용
- [ ] **카카오맵 길찾기**: 두 좌표 간 대중교통 이동시간 자동 산출
- [ ] **본문 추출**: 텍스트 URL = Jina Reader, YouTube URL = transcript
- [ ] **동적 압축률 요약**: Claude API로 시간 박스·콘텐츠 갯수에 따라 압축률 분배 → 카드 N개
- [ ] **모바일 친화 Reader**: 진행도·남은 시간 표시, 다 읽음/스킵 마킹, 원문 URL lock-in
- [ ] **Vercel 배포** + 라이브 URL 제공

### 2.2 Out of Scope (V2)

- PDF 처리
- 페르소나 학습 큐레이션·추천 알고리즘
- 사용자 지정 풀(RSS) 자동 모니터링
- 다 읽음/스킵 → 다음 큐레이션 보정 로직 (V1은 status 업데이트만)
- 통계 대시보드
- GPS 자동 출발지·도착지 추정
- 다국어 UI
- 광고·결제·구독 시스템
- 소셜 OAuth·Magic Link

---

## 3. Requirements

### 3.1 Functional Requirements

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-01 | 사용자는 닉네임 + 비밀번호로 회원가입·로그인할 수 있다. 닉네임은 unique. | High | Pending |
| FR-02 | 사용자는 URL을 paste 또는 크롬 확장 클릭으로 자신의 Keep 큐에 추가할 수 있다. | High | Pending |
| FR-03 | 사용자는 길찾기 화면에서 origin·destination을 직접 입력하거나 저장된 즐겨찾기 경로를 선택해 이동시간을 자동 산출받을 수 있다. 사용한 경로는 즐겨찾기로 저장 가능. | High | Pending |
| FR-04 | 시스템은 Keep 큐에서 FIFO(`created_at asc`)로 N개를 선택해 시간 박스에 맞춰 동적 압축률 요약을 생성한다. | High | Pending |
| FR-05 | 시스템은 텍스트 URL은 Jina Reader, YouTube URL은 transcript로 본문을 추출한다. | High | Pending |
| FR-06 | 사용자는 모바일 reader에서 요약 카드를 순차로 보며 다 읽음/스킵을 마킹할 수 있다. 마킹 시 status가 `archived`/`skipped`로 전환된다. | High | Pending |
| FR-07 | 사용자는 자신의 Keep 큐 목록과 큐레이션 히스토리를 확인할 수 있다. | Medium | Pending |
| FR-08 | 크롬 확장은 Web 앱 로그인 토큰을 `chrome.storage.sync`에 저장하고 그 토큰으로 인증된 API 호출을 수행한다. | Medium | Pending |
| FR-09 | Keep 큐는 최대 15개까지 보유. 한도 도달 시 새 URL 추가가 막히는 대신 '지금 큐레이션 시작' CTA가 전면에 표시되어 사용자가 즉시 소화하도록 유도. 큐레이션 완료(다 읽음/스킵)로 큐가 비면 다시 추가 가능. 12개 도달 시 soft 알림으로 '곧 한도, 다음 이동 때 한 번 돌려보세요' 표시. 보조 옵션으로 명시적 archive 가능하지만 default flow는 큐레이션. | Medium | Pending |

### 3.2 Non-Functional Requirements

| Category | Criteria | Measurement Method |
|----------|----------|-------------------|
| Performance | 큐레이션 생성 응답 시간 < 30초 (N=3·time_box=25분 기준) | 수동 측정 + build-log 기록 |
| 가용성 | Jina·Kakao·Anthropic 외부 API는 1회 retry, 실패 시 명확한 에러 메시지 | 시나리오 테스트 |
| 보안 | 모든 API 키는 server-only `.env.local`, Supabase RLS 모든 테이블 활성, secrets commit 금지 | 코드 리뷰 + `.gitignore` 검증 |
| 접근성 | 모바일 320~430px viewport에서 한 손 조작 가능한 hit area | 실기기 수동 검증 |
| 다국어 | V1은 한국어 UI 한정. LLM 출력도 한국어 강제. | system prompt에 명시 |

---

## 4. Success Criteria

### 4.1 Definition of Done

- [ ] 배포된 라이브 URL에서 회원가입 → URL keep → 즐겨찾기 경로 선택(또는 직접 입력) → 큐레이션 → reader 소비 → 다 읽음 마킹까지 끊김 없이 동작
- [ ] 동적 압축률이 시간 박스에 따라 변별력 있는 출력 (5분 vs 30분 비교 가능)
- [ ] 크롬 확장 unpacked 설치 후 현재 탭 URL을 Keep에 추가 가능
- [ ] 본인 + 지인 1~2명이 실제로 1회 이상 사용 가능한 상태
- [ ] README.md + CLAUDE.md + docs/build-log.md 모두 존재하고 채워져 있음
- [ ] 2026-05-25 23:55 전 공유

### 4.2 Quality Criteria

- [ ] TypeScript strict 모드, `npm run build` 성공
- [ ] `npm run lint` 통과 (warnings 허용, errors 0)
- [ ] 핵심 prompt(동적 압축률)는 build-log에 시간 박스 5분·15분·30분 × N=1·3·5 fixture 검증 결과 기록
- [ ] 모든 외부 API 호출(Claude·Jina·Kakao·YouTube)에 timeout + 1회 retry + 에러 normalize 구현
- [ ] Supabase RLS 모든 테이블 활성 + 인증된 사용자만 자신의 row 접근 검증
- [ ] secrets commit 0건 (`.env.local`은 `.gitignore` 검증)

---

## 5. Risks and Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| 동적 압축률 prompt가 시간 박스 안에서 변별력 있게 작동하지 않음 (핵심 wedge 실패) | High | Medium | `scripts/test-prompt.ts`로 코드 반영 전 콘솔에서 5분·15분·30분 × N=1·3·5 fixture 검증. 실패 케이스를 build-log에 v1→v2 흐름으로 기록. system prompt는 룰북, user prompt에 압축 가이드 한 줄 동적 주입. |
| 카카오맵 API 키 발급 지연으로 카카오맵 통합 capability 진입 지연 | High | Medium | 사용자가 D-3 시작 시점에 즉시 신청. 발급 지연 시 fallback으로 수동 시간 입력 UI 유지. |
| YouTube transcript 라이브러리 안정성 (자막 없는 영상·일부 국가 차단) | Medium | Medium | 가드 + 사용자 명확한 알림. 자막 없으면 큐레이션에서 graceful skip + Keep status를 `failed`로 표시. |
| Jina Reader 일부 사이트 timeout | Medium | Low | 5초 timeout + 사용자 에러 메시지. 실패 URL은 Keep에 `failed` status로 남기고 사용자가 재시도 가능. |
| Supabase Auth dummy email 매핑 충돌 (닉네임 unique 위반) | Low | Low | DB unique 제약 + 회원가입 시 사전 체크 + 사용자에게 "이미 사용 중인 닉네임" 알림. |
| 크롬 확장 인증 토큰 만료 처리 | Low | Medium | chrome.storage에 토큰 + expiry 저장. 만료 시 Web 앱 로그인 페이지로 리다이렉트. |
| 4일 안 scope creep | High | High | CLAUDE.md §2.1 NO-GO 엄격 준수. 각 capability 진입 시 build-log에 사전 정리. 새 기능 욕심이 생기면 V2 메모로 이동. |
| 크롬 확장 작업이 Web 코어를 잠식 | Medium | Medium | Web 앱 코어(인증 → Keep → Curate → Reader)가 라이브 URL에서 동작 안정화된 후 buffer 시간에 크롬 확장 진입. 우선순위는 Web > 확장. |
| Keep 한도 정책이 사용자 마찰 (특히 한도 도달 시 추가 차단) | Medium | Medium | 한도 도달 시 차단 메시지 대신 '지금 큐레이션 시작' CTA를 전면에 노출해 소화로 유도. 즐겨찾기 경로가 있으면 한 번 클릭, 없으면 시간 박스 직접 입력으로 즉시 시작. 보조 옵션으로 archive도 제공하되 두 번째 우선순위. |

---

## 6. Impact Analysis

> brand-new repo 신규 프로젝트. "Changed"가 아닌 "Created" resources만 식별. 기존 consumer 없음 — 외부 종속성 및 신규 통합 지점 명세에 집중.

### 6.1 Changed (Created) Resources

| Resource | Type | Change Description |
|----------|------|--------------------|
| Supabase schema (`users`·`saved_routes`·`keeps`·`curations`·`curation_items`) | DB Model | 신규 생성, 모든 테이블 RLS 활성. `saved_routes`는 origin·destination 좌표·주소·label·last_used_at을 보유하는 즐겨찾기 경로 테이블. |
| Anthropic Claude API (`POST /v1/messages`) | External API | 신규 통합, `lib/llm/claude.ts` 단일 클라이언트 |
| Jina Reader (`GET https://r.jina.ai/{URL}`) | External API | 신규 통합, `lib/fetchers/jina.ts` 어댑터 |
| YouTube transcript (`youtube-transcript` 또는 동등) | External Library | 신규 통합, `lib/fetchers/youtube.ts` 어댑터 |
| 카카오맵 길찾기 (`POST /v1/transit/routes` 또는 동등) | External API | 신규 통합, `lib/fetchers/kakao-map.ts` 어댑터 |
| Chrome Extension (Manifest V3) | Browser Extension | 신규 작성, `extension/` 디렉토리 |

### 6.2 Current Consumers

N/A — 신규 프로젝트로 기존 consumer 없음.

### 6.3 Verification

- [ ] 외부 API 키 모두 발급되어 `.env.local`에 존재 (Supabase URL/anon/service / Anthropic / Kakao REST)
- [ ] Supabase RLS 모든 테이블 활성 후 다른 사용자 row 조회 차단 검증
- [ ] 크롬 확장과 Web 앱 토큰 공유 동작 확인 (확장에서 `/api/keep` 인증 호출 200 응답)

---

## 7. Architecture Considerations

### 7.1 Project Level Selection

| Level | Characteristics | Recommended For | Selected |
|-------|-----------------|-----------------|:--------:|
| **Starter** | Simple structure (`components/`, `lib/`, `types/`) | Static sites, portfolios, landing pages | ☐ |
| **Dynamic** | Feature-based modules, BaaS integration | Web apps with backend, SaaS MVPs, fullstack apps | ☑ |
| **Enterprise** | Strict layer separation, DI, microservices | High-traffic systems, complex architectures | ☐ |

**선택 이유**: BaaS(Supabase) + Next.js fullstack + 다수 외부 API 통합 + 모바일 친화 UI + 4일 MVP. Starter는 백엔드 없어서 부족, Enterprise는 layer 분리 비용이 over.

### 7.2 Key Architectural Decisions

| Decision | Options | Selected | Rationale |
|----------|---------|----------|-----------|
| Framework | Next.js / React / Vue | **Next.js 15 App Router** | App Router의 server component + server action으로 server-only secret 자연스럽게 격리. 박선영 익숙 스택. |
| State Management | Context / Zustand / Redux / Jotai | **Context + Server State** | 4일 MVP에 큰 state lib 불필요. 인증·UI 상태는 Context, 데이터는 Supabase server query. |
| API Client | fetch / axios / react-query | **fetch + Supabase client** | 어댑터 패턴(`lib/fetchers/`)으로 단일 모듈화. react-query는 over. |
| Form Handling | react-hook-form / formik / native | **react-hook-form + zod** | 닉네임 validation + URL validation에 schema 활용. |
| Styling | Tailwind / CSS Modules / styled-components | **Tailwind + shadcn/ui** | CSS variables로 디자인 토큰 중앙 관리. 디자인 디벨롭 단계에서 토큰만 손봐도 확장 가능. |
| Testing | Jest / Vitest / Playwright | **수동 시나리오 + `scripts/test-prompt.ts`** | 4일 MVP에 정식 테스트 over. 핵심 prompt는 콘솔 fixture 검증. |
| Backend | BaaS / Custom Server / Serverless | **Supabase (BaaS) + Next.js API routes (서버리스)** | 인증·DB·RLS는 Supabase, 외부 API 통합·prompt 조립은 Next.js route. |
| LLM | Claude / GPT / Gemini | **Anthropic Claude (`claude-sonnet-4-6`)** | long-form 요약 task fit. prompt caching으로 system prompt 재사용 비용 절감. |

### 7.3 Clean Architecture Approach

Selected Level: **Dynamic**

폴더 구조 상세는 `CLAUDE.md §7` 참조. 핵심 구분:

```
Layer            Where                          What
─────────────────────────────────────────────────────────────
Routes           app/(auth)/, app/(app)/       라우트 그룹 — 인증 전/후 분리
API              app/api/{auth|keep|curate|routes}/    외부 통합 위치
UI Components    components/ui/ (shadcn 소스), components/app/    표현
LLM              lib/llm/, lib/prompts/         prompt template + 어댑터
Fetchers         lib/fetchers/{jina|youtube|kakao-map}.ts    외부 API 단일 모듈
DB               lib/db/supabase.ts, lib/db/queries/    server/browser 분리 + 도메인 쿼리
Auth Util        lib/auth/nickname.ts          dummy email 매핑 로직
Extension        extension/                     Web 앱과 분리 (MV3 standalone)
Migrations       supabase/migrations/           schema 변경 SQL 전용
```

---

## 8. Convention Prerequisites

### 8.1 Existing Project Conventions

- [x] `CLAUDE.md` 존재 (코딩 컨벤션·NO-GO·아키텍처 약속·의사결정 로그 포함)
- [ ] `docs/01-plan/conventions.md` 별도 작성 X — `CLAUDE.md`로 통합
- [x] TypeScript strict 약속 (`CLAUDE.md §18`)
- [ ] ESLint 설정 — `npx create-next-app` 셋업 시 기본 사용
- [ ] Prettier 설정 — 셋업 시 같이 추가
- [x] 글로벌 룰 (`~/.claude/rules/`) 자동 로드 — communication·workflow·research·plan-mode

### 8.2 Conventions to Define/Verify

| Category | Current State | To Define | Priority |
|----------|---------------|-----------|:--------:|
| **Naming** | CLAUDE.md §8에 정의됨 | 추가 없음 | High |
| **Folder structure** | CLAUDE.md §7에 정의됨 | 추가 없음 | High |
| **Import order** | CLAUDE.md §18에 정의됨 | 추가 없음 | Medium |
| **Environment variables** | CLAUDE.md §12에 정의됨 | `.env.example` 작성 | Medium |
| **Error handling** | CLAUDE.md §11에 정의됨 (어댑터 timeout·retry·normalize) | 추가 없음 | Medium |
| **Commit message** | CLAUDE.md §16에 정의됨 (Conventional + 의도) | 추가 없음 | Medium |

### 8.3 Environment Variables Needed

| Variable | Purpose | Scope | To Be Created |
|----------|---------|-------|:-------------:|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL | Client | ☐ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 익명 키 | Client | ☐ |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 서비스 키 (RLS bypass 필요한 server 작업용) | Server | ☐ |
| `ANTHROPIC_API_KEY` | Claude API 키 | Server | ☐ |
| `KAKAO_REST_API_KEY` | 카카오맵 길찾기 REST 키 | Server | ☐ |

### 8.4 Pipeline Integration

9-phase Development Pipeline 별도 사용 X — 단일 PDCA 사이클(`commute-reader-mvp` feature)로 진행. Phase 1(Schema)·Phase 2(Convention)은 이 Plan 문서와 CLAUDE.md로 통합.

---

## 9. Next Steps

1. [ ] `/pdca design commute-reader-mvp` 호출 → Design 문서 작성
   - 데이터 모델 SQL 확정 (`saved_routes` 즐겨찾기 모델 포함) + RLS 정책
   - Keep 큐 한도(15) UX flow 명세: 12개 soft 알림 / 15개 도달 시 '지금 큐레이션 시작' CTA 모달 / 보조 archive
   - API endpoints spec + Server Action 시그니처
   - 동적 압축률 prompt 초안 (system + user template)
   - UI flow (인증 → Keep → 길찾기·즐겨찾기 → Curate → Reader)
   - 외부 API 어댑터 인터페이스
   - CLAUDE.md §5 데이터 모델 / §6 FIFO Queue 정책 갱신 (`saved_routes` + Keep 한도 정책 반영)
2. [ ] 외부 API 키 발급 완료 (Supabase 프로젝트 생성, Anthropic, Kakao Developers)
3. [ ] `npx create-next-app` 셋업 + shadcn/ui CLI 초기화 + Vercel 연결
4. [ ] Supabase 초기 schema 마이그레이션
5. [ ] 인증 → Keep → Curate → Reader 순서로 구현
6. [ ] Vercel 배포 + 라이브 URL 확인
7. [ ] 본인 + 지인 실사용 검증
8. [ ] README + `docs/build-log.md` 정리 → 공유

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-05-22 | Initial draft. 외부 컨텍스트 자료 흡수해서 작성. | 박선영 |
| 0.2 | 2026-05-22 | 피드백 5건 반영: 표현 자연스럽게 치환(콘텐츠 부채), attention span 통계 제거, 외부 경로 제거, 경로 모델 즐겨찾기 기반(`saved_routes`)으로 변경, Keep 큐 hard limit 15 신설(한도 도달 시 큐레이션 유도 — archive는 보조). | 박선영 |

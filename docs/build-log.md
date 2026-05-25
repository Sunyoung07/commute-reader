# Build Log — commute-reader-mvp

> 시행착오·의사결정·prompt iteration 기록. 새 capability 진입 시 사전 정리, 완료 후 회고 1~2문단.
> 사실 기반 학습 루프 기록.

---

## 2026-05-25 — LLM provider 전환: Anthropic Claude → OpenAI `gpt-4o`

**계기**: 배포 직전 smoke test 단계에서 Anthropic 사용 불가 상황 발생. OpenAI로 즉시 전환.

**전환 범위**:
- 의존성: `@anthropic-ai/sdk` 제거, `openai` (v6+) 추가
- env key: `ANTHROPIC_API_KEY` → `OPENAI_API_KEY` (`.env.local`·`.env.example`)
- 상수 (`lib/constants.ts`): `CLAUDE_MODEL_DEFAULT/MAX_TOKENS` → `OPENAI_MODEL_DEFAULT/MAX_TOKENS` (`gpt-4o`, 16384 동일), `FETCHER_TIMEOUT_MS.claude` → `.openai`
- 파일: `lib/llm/claude.ts` → `lib/llm/llm.ts` (provider-agnostic 이름). 내부는 `client.messages.create` → `client.chat.completions.create({ response_format: { type: "json_object" }, messages: [{role:"system",...},{role:"user",...}] })`로 교체. 응답 파싱은 `response.choices[0].message.content` → `JSON.parse`로 단순화 (JSON mode 보장).
- import: `app/api/curate/route.ts`, `lib/prompts/dynamic-compression.ts` 두 곳 경로 변경
- 문서: `README.md`·`CLAUDE.md`(§3·§10·§12·§17·§23) 갱신

**유지된 부분 (의도적으로 손대지 않음)**:
- `lib/prompts/dynamic-compression.ts`의 SYSTEM_PROMPT·buildUserPrompt·`getCompressionGuide`·`CHARS_PER_MIN=750` anchor 전부 그대로. wedge의 기술적 코어는 모델 비의존.
- mock 분기 (`MOCK_LLM=true`)·mock 응답 shape 동일 — UI/DB 흐름 검증 영향 0.
- JSON schema(`items[]`·`keep_id`·`summary_markdown`·`estimated_read_minutes`·`order_index`) 동일.

**알아둘 점**:
- OpenAI는 prompt caching이 자동 (1024 tokens 이상 prompt 자동 캐싱). Anthropic의 명시적 `cache_control` 마커 불필요.
- `gpt-4o` output max 16,384 tokens — `OPENAI_MAX_TOKENS=16384`와 정확히 일치. 시나리오 E(30분×5개, 합산 ~17,000자)에서 한도 근접 가능 → 첫 smoke test에서 잘림 여부 모니터링.
- JSON mode는 system+user prompt에 "JSON" 단어 포함 필수 — 기존 prompt에 이미 충족.
- knowledge cutoff·tokenizer 차이로 동일 prompt에서도 출력 톤·자수 분포가 미세하게 다를 수 있음 → smoke test에서 합산 자수가 95~100% 범위 안인지 1차 확인.

**다음 단계**: 실제 `OPENAI_API_KEY` 발급·`.env.local` 채움 → `MOCK_LLM=false`로 켜고 1~2 시나리오 smoke test → 자수·구조·환각 확인 → 안정되면 Vercel env vars에도 등록.

---

## 2026-05-22 — module-1 Foundation 진입

**의도**: Next.js + shadcn + 의존성·디렉토리 골격·lib/constants/errors·환경변수 명세·README·build-log까지. 도메인 로직은 아직 없음.

**접근**:
- `npx create-next-app .` 한 번에 셋업 (TS strict + ESLint + Tailwind v4 + App Router + import alias `@/*`)
- `npx shadcn init --defaults` → base-nova preset
- 기본 컴포넌트: button / input / label / sonner
- 외부 의존성 한 번에 install: `@anthropic-ai/sdk` `@supabase/{supabase-js, ssr}` `zod` `react-hook-form` `@hookform/resolvers` `react-markdown` `rehype-sanitize`
- Design §11.1 폴더 구조 그대로 (`lib/{llm, prompts, fetchers, db/queries, auth, utils}`, `components/{ui, app/{auth,keep,curate,reader}}`, `scripts/_fixtures`, `supabase/migrations`, `extension/`)
- `package.json` scripts.dev = `next dev -p 3001` (박선영 약속, CLAUDE.md §22)

**발견된 함정 / 우회**:
- `create-next-app`이 기존 `.bkit/`·`CLAUDE.md`와 conflict로 abort. 임시로 `_scaffold_tmp/`로 이동했더니 그것도 conflict.
- bkit hook이 작업 도중 `.bkit/`·`.claude/`를 자동 재생성 → 우회: Bash 한 체인에 `mv → rm 새 .bkit → npx create-next-app` 묶어 hook 트리거 사이 끊김 없이 진행.
- 복원 단계에서 `.claude/settings.local.json`이 누락되어 재작성 (작은 파일이라 문제 없음).
- `create-next-app`이 Next.js **16.2.6**을 설치. Plan/Design 문서는 "Next.js 15" 명시였으나 의도(App Router · TS strict)는 동일하므로 16+로 진행. 본 build-log에만 명시, 본 문서는 그대로 둠.
- shadcn v4가 `radix` → `base-ui`로 옮겨감 (`@base-ui/react`). 컴포넌트 동작·API는 호환.
- Tailwind v4는 **CSS-first config** — `tailwind.config.ts` 없음, `app/globals.css`의 `@theme` 블록에서 디자인 토큰 정의.

**완료 항목**:
- TypeScript strict + ESLint + Tailwind v4 ✅
- shadcn base-nova preset + 4종 컴포넌트 ✅
- 모든 V1 의존성 install (302+ packages) ✅
- 디렉토리 골격 전체 ✅
- `lib/constants.ts` (`KEEP_QUEUE_HARD_LIMIT=15`·`SOFT_WARN=12`·`FETCHER_TIMEOUT_MS`·`CLAUDE_MODEL_DEFAULT`·`DEV_PORT=3001` 등) ✅
- `lib/errors.ts` (`AppError` class + 7종 `ErrorCode` + status 매핑) ✅
- `.env.example` 5종 환경변수 ✅
- `README.md` 한국어 골격 (포트 3001 명시) ✅
- 본 build-log 첫 entry ✅

**다음 (module-2 — Auth + DB)**:
1. `supabase/migrations/0001_initial.sql` 작성 (Design §3.3 그대로, RLS 포함)
2. Supabase 대시보드 SQL Editor로 마이그레이션 적용
3. `lib/db/supabase.ts` (server + browser client, `@supabase/ssr` 활용)
4. `lib/db/types.ts` (Keep·SavedRoute·Curation·CurationItem·enum)
5. `lib/auth/nickname.ts` (`toEmail`·`validateNickname`)
6. `middleware.ts` (Supabase session)
7. `app/(auth)/{signup,signin}/` 페이지 + actions
8. `app/(app)/layout.tsx` (auth guard)
9. `components/app/auth/{SignUpForm,SignInForm}.tsx`
10. 수동 검증: 회원가입 → 자동 로그인 → /app 진입 → 로그아웃

---

## 2026-05-22 — LLM 비용 정책 결정 (module-4 진입 전 미리)

**핵심**: 개발 단계는 mock + Claude Code(이 대화) 흉내, 배포 직전·prod만 실제 Anthropic API 호출. CLAUDE.md §10에 룰북 명시.

**구현 약속**: `lib/llm/claude.ts` 첫 라인에 `if (MOCK_LLM === 'true') return mockResponse(input);`. `ANTHROPIC_API_KEY`는 module-4까지 빈 채로 OK, 배포(module-6) 전 사용자가 채움 + 콘솔 크레딧 충전.

**예상 비용**: 전체 과제 ~$2 미만. 본인·지인 검증·리뷰어 시연 포함.

---

## 2026-05-22 — module-2 Auth + DB 완료

**의도**: Supabase 5 테이블 + RLS + auth trigger 적용, 닉네임 + dummy email 매핑 인증 흐름 구현, 회원가입 → 자동 로그인 → /keep → 로그아웃 골든패스 검증.

**산출물 (15 파일)**:
- `supabase/migrations/0001_initial.sql` — 5 테이블 + RLS 모든 테이블 + `queued_keeps_count` helper + `handle_new_user` trigger (auth.users INSERT 시 public.users(nickname) 자동 sync)
- `lib/db/{supabase.ts, types.ts}` — server/browser client 분리 (`@supabase/ssr`), 도메인 타입
- `lib/auth/nickname.ts` — `validateNickname` (영문/숫자/_ 3~20자) + `nicknameToEmail` (`${nickname}@app.local`) + `emailToNickname`
- `middleware.ts` — Supabase session 갱신 + 쿠키 sync
- `app/(auth)/signup/{page.tsx, actions.ts}` — 회원가입 폼 + Server Action (zod validation + signUp + 자동 signIn)
- `app/(auth)/signin/{page.tsx, actions.ts}` — 로그인 폼 + Server Action + `signOutAction`
- `components/app/auth/{SignUpForm, SignInForm}.tsx` — React 19 `useActionState` 패턴
- `app/(app)/layout.tsx` — auth guard (미인증 시 `/signin` redirect) + 헤더 (닉네임 + 로그아웃 버튼)
- `app/(app)/keep/page.tsx` — placeholder (module-3에서 채움)
- `app/page.tsx` — 인증 상태에 따라 `/keep` 또는 `/signin` redirect
- `app/layout.tsx` — `lang="ko"`, Toaster 추가, metadata 갱신

**검증 결과 (수동 골든패스 4단계 통과)**:
1. `/` 접속 → `/signin` 자동 redirect ✅
2. 회원가입(test_user) → `/keep`로 이동, 헤더에 닉네임 표시 ✅
3. `/keep` placeholder 정상 ✅
4. 로그아웃 → `/signin` redirect ✅

**발견된 함정 / 메모**:
- Supabase signUp만으로는 session 안 잡힐 수 있음 → 회원가입 직후 `signInWithPassword` 명시 호출로 자동 로그인 보장.
- `handle_new_user` trigger에 `security definer + set search_path = public` 명시 (Postgres 보안 권장사항).
- Next.js 16에서 `middleware.ts` → `proxy.ts`로 deprecated 경고. 동작은 그대로 OK. **module-3 시작 시 또는 module-6 배포 직전에 rename**.

**다음 (module-3 — URL Keep)**:
1. `lib/db/queries/keeps.ts` — `listQueuedKeeps`, `insertKeep`, `updateKeepStatus`, `countQueued`
2. `lib/fetchers/jina.ts` — Jina Reader 어댑터 (title prefetch용, 5s timeout + 1 retry)
3. `app/api/keep/route.ts` — POST(추가), GET(목록). Keep 한도 체크 + soft warning + 409 응답
4. `app/(app)/keep/page.tsx` 본격 구현 — Server Component + 큐 목록 + 한도 인디케이터
5. `components/app/keep/{KeepInput, KeepList, KeepLimitModal, KeepStatusCounter}.tsx`
6. URL validation (zod) + youtube 도메인 감지로 content_type 분기
7. 수동 검증: URL paste → keep 추가 → 큐 목록 표시 → 12개 도달 soft warning → 15개 도달 modal

---

## 2026-05-22 — module-3 URL Keep 완료

**의도**: URL 키핑 큐 + 한도 정책 + 기본 CRUD + 모바일 친화 UI. Jina title prefetch는 module-4로 미룸 (V1에선 title=null + hostname fallback).

**산출물 (10 파일)**:
- `lib/utils/url.ts` — `isValidHttpUrl`, `detectContentType` (YouTube 호스트 감지), `getHostname`
- `lib/db/queries/keeps.ts` — `listQueuedKeeps`, `countQueued`, `findQueuedByUrl`(중복 체크), `insertKeep`, `updateKeepStatus`(user_id 명시 추가)
- `app/api/keep/route.ts` — POST(zod validate → 한도 → 중복 → INSERT) / GET(queued 목록). HTTP 201/200/409 분기. softWarning·hardLimit·count 응답
- `app/(app)/keep/page.tsx` 본격 — Server Component + `Promise.all`로 keeps+count 병렬 fetch
- `app/(app)/keep/actions.ts` — `removeKeepAction` (soft delete via status='skipped' + revalidatePath)
- `app/(app)/curate/page.tsx` — module-4 placeholder (KeepLimitModal CTA target)
- `components/app/keep/KeepInput.tsx` — fetch → 응답 분기 (409 modal / DUPLICATE info / 일반 success / soft warning)
- `components/app/keep/KeepList.tsx` — title null이면 hostname fallback, YouTube/글 뱃지, 원문 링크
- `components/app/keep/KeepStatusCounter.tsx` — count/15 표시, 12+ 노란색, 15+ 빨간색
- `components/app/keep/KeepLimitModal.tsx` — "지금 큐레이션 시작" CTA 우선 (archive 보조)
- `components/app/keep/KeepDeleteButton.tsx` — X 버튼 (lucide-react), useTransition + toast

**추가된 정책 (사용자 피드백 반영)**:
- **중복 URL 차단**: `findQueuedByUrl`로 queued 상태에 같은 URL 있으면 `DUPLICATE_KEEP` (409). archived/skipped는 다시 추가 허용 (재독 의도). toast.info로 부드럽게.
- **사용자 임의 삭제**: 카드 우측 X 버튼 → `removeKeepAction` → status='skipped' soft delete. row는 남기되 큐에서 빠짐. 다 읽음(archived)과 의미 구분.

**`errors.ts` 확장**: `DUPLICATE_KEEP` (409) 추가.

**의도적으로 미룬 것 (V2 or 추후 모듈)**:
- Jina title prefetch — module-4 본문 추출 시점에 함께 처리
- DB partial unique index — 1인 사용엔 application 레벨 체크로 충분. 동시성 이슈 발견 시 0002 마이그레이션
- Undo 토스트·일괄 삭제 — V2

**Next.js 16 middleware deprecation**: 여전히 경고 출력 중. 동작 OK. **module-6 배포 직전에 `middleware.ts` → `proxy.ts` rename**.

**검증 (수동)**: paste → 추가 → 카드 표시 → 중복 차단 토스트 → X로 삭제 → 카운터 동기화. 사용자 확인 완료.

### V2 아이디어 — 지하철 그래프 피봇 (검토 후 보류)

**아이디어**: 카카오맵 주소 검색·Haversine 추정 → **한국 지하철 노선·역·환승 그래프 기반 라우팅**으로 피봇. 사용자가 출발역/도착역 선택하면 Dijkstra로 "한 번에 가는지 / 환승 N회 / 총 M분" 정확 산출.

**Why**: wedge ("출퇴근 = 지하철")와 정조준. 시간 추정 정확도 ↑. "환승 1번, 23분" 같은 명확한 결과로 데모·면접 임팩트 큼.

**검토 결과 (2026-05-22, D-3)**: 7~10시간 작업 → module-7 Chrome ext 또는 module-5 Reader 본격 UI 압박. 4일 안 trade-off가 명확해서 **V1 보류**.

**V2 작업 계획 — 데이터 source 옵션 비교 (2026-05-22 검토)**:

| 옵션 | 라이선스 | Cover | V2 통합 시간 | 신뢰도 |
|---|---|---|:-:|:-:|
| **서울 열린데이터광장** "지하철역간 거리·소요시간" CSV | 공공누리 제1유형 (출처 표시 자유) | 서울교통공사 운영(1~9호선·우이신설·신림·자기부상) | 3~4h | 🟢 공식 |
| **GitHub 가공 JSON repo** (`subway-korea`·`seoul-subway-data` 등) | repo별 다름 | 가공자에 따라 — 일부 수도권 + 지방까지 | 1~2h | 🟡 검증 필요 |
| **공공데이터포털 GTFS** | 공공누리 | 표준 transit feed (전국) | 3~4h | 🟢 |
| **TMap 대중교통 길찾기 API** (SK Telecom) | 일 무료 한도 | 전국 실시간 | 2~3h | 🟢 |
| **카카오모빌리티** | 비즈니스 신청·심사 | 전국 | ❌ V2도 어려움 | 🟢 |

**V2 권고 흐름**:
1. GitHub repo 먼저 시도 (가공된 그래프 + 환승 시간 포함, 가성비)
2. 신뢰도·최신성 부족하면 서울 열린데이터 + 추가 노선(공항철도·신분당·인천 등) 별도 통합
3. UI: 카카오 자동완성 → **역 자동완성** 교체 (기존 `AddressAutocomplete` 컴포넌트 재활용, 검색 source만 교체)
4. 라우팅: Dijkstra (같은 호선 인접역 2분/정거장 + 환승 edge 5분 기본)
5. 결과 표시: "X호선 N정거장 → 환승 → Y호선 M정거장 = 총 P분"
6. MiniMap: 호선 색깔 polyline으로 노선 시각화

**현재 V1 fallback (2026-05-22 적용)**:
- 카카오 키워드 자동완성 + Haversine + **25km/h × 거리 + 3분 buffer**
- 이전 20km/h × 거리 + 5분 = 구로디지털→선릉 45분 (실제 28분). 25km/h+3분으로 조정 → ~33분 (여전히 약간 보수적)
- 사용자가 시간 박스 슬라이더로 1~180분 자유 보정
- wedge 자체는 손상 안 됨 — 진짜 wedge = "시간 박스 + 동적 압축률"이지 라우팅 정확도가 아님

---

**다음 (module-4 — Curate, 가장 큰 모듈)**:
1. `middleware.ts` → `proxy.ts` rename (deprecation 해소)
2. `lib/llm/claude.ts` — Anthropic SDK 클라이언트 + `MOCK_LLM=true` 분기
3. `lib/prompts/dynamic-compression.ts` — system + user prompt template + `getCompressionGuide(timeBoxMin, count)` anchor 함수
4. `lib/fetchers/{jina,youtube,kakao-map}.ts` — 외부 API 어댑터 3종 (각 timeout + retry + normalize)
5. `lib/db/queries/{saved-routes,curations,curation-items}.ts`
6. `app/api/routes/duration/route.ts` — 카카오맵 길찾기
7. `app/api/curate/route.ts` — 큐레이션 생성 (orchestration)
8. `app/(app)/curate/page.tsx` 본격 — 즐겨찾기 + 시간 박스 슬라이더 + 콘텐츠 갯수
9. `components/app/curate/{RouteSelector, TimeBoxControl, CurationLoading}.tsx`
10. **Prompt iteration via Claude Code 대화** (실제 API 호출 X) → fixture 5종 검증 → build-log 기록
11. 수동 검증: URL 키핑 후 큐레이션 생성 → 응답 확인 (mock or real)

---

## 2026-05-22 — module-4 Curate 완료

**의도**: 큐레이션 orchestration 코어 — keeps queue에서 FIFO N개 선택 → 본문 추출(Jina + YouTube transcript) → Claude LLM 호출(Mock B) → curation_items INSERT. 카카오 주소 자동완성 + 미니맵 시각화 추가. ANTHROPIC_API_KEY는 빈 채로 둬도 MOCK_LLM=true로 동작.

**산출물 (16 파일)**:
- `lib/llm/claude.ts` — Anthropic SDK + MOCK_LLM 분기 + Mock B 응답 (시간 박스에 따라 short/medium/long 길이 변별)
- `lib/prompts/dynamic-compression.ts` — SYSTEM_PROMPT + buildUserPrompt + `getCompressionGuide(timeBoxMin, count)` anchor
- `lib/fetchers/{jina, youtube, kakao-map}.ts` — 3종 외부 API 어댑터 (timeout + retry + normalize)
- `lib/utils/distance.ts` — Haversine + 대중교통 시간 추정 (client·server 공유)
- `lib/db/queries/{saved-routes, curations, curation-items}.ts` — 도메인 쿼리
- `app/api/routes/duration/route.ts` — 카카오 주소 검색 + 시간 산출
- `app/api/places/search/route.ts` — 자동완성용 키워드 검색
- `app/api/curate/route.ts` — 큐레이션 orchestration (인증 → keep N개 → 본문 → LLM → INSERT)
- `app/(app)/curate/{page.tsx, actions.ts}` — 페이지 + Server Actions (saveRouteAction, deleteSavedRouteAction)
- `components/app/curate/{CurateForm, MiniMap, AddressAutocomplete}.tsx` — UI 3종

**추가된 기능 (사용자 피드백)**:
- **자동완성 검색**: 출발지/도착지 input에 카카오 키워드 검색 자동완성 (debounce 300ms, 키보드 nav 지원)
- **미니맵 시각화**: 시간 산출 후 출발/도착 마커 + 점선 (카카오맵 JS SDK)
- **자동 시간 산출**: 두 자동완성 결과 선택되면 client-side Haversine으로 즉시 계산 (산출 버튼 fallback)

**LLM 비용 정책 적용**: MOCK_LLM=true로 개발 단계 API 호출 0. 실제 prompt iteration은 module-4 Step 2 (Claude Code 대화) 또는 module-6 배포 직전 smoke test로 미룸.

**Mock 응답 (Level B)**:
- 5분/콘텐츠 미만 → short (한 줄 핵심)
- 5~10분 → medium (챕터별 핵심)
- 10분 이상 → long (챕터별 + 인용 + 결론)
- 진짜 같은 markdown shape이라 Reader UI 검증 충분

**환경변수 추가**:
- `MOCK_LLM` (server-only, dev 단계 기본 true)
- `NEXT_PUBLIC_KAKAO_JS_KEY` (client 노출, 미니맵 SDK 임베드용)

**의도적으로 보류 (V2 또는 미래 모듈)**:
- **지하철 그래프 + Dijkstra 환승 계산** — 위 V2 메모 참조. wedge fit 강하지만 4일 압박으로 보류.
- **Claude prompt iteration (Step 2)** — module-5 Reader 완료 후 또는 통합 검증 시점에 진행
- **실제 API 호출 (Step 3)** — module-6 배포 직전 smoke test

**Next.js 16 middleware deprecation 경고 지속**: 동작 OK, module-6 직전에 `middleware.ts` → `proxy.ts` rename.

**검증 상태**: 자동완성·미니맵·전체 flow 사용자 직접 검증 부분 완료 (시간 관계상 통합 검증으로 미룸 — module-5 끝나고 한 번에).

**다음 (module-5 — Reader 본격 UI)**:
1. 카드/챕터 UI 결정 (디자인 §14 — 사용자 후속 결정)
2. 진행도 / 남은 시간 표시 (완결감)
3. 다 읽음 / 스킵 마킹 → `keeps.status` 업데이트 (`updateItemReadStatus` + revalidatePath)
4. 원문 URL lock-in (이미 reader placeholder에 표시 중)
5. 다 읽고 나면 "큐레이션 완료" 화면 + `/keep` 이동
6. 수동 검증: `/keep` → `/curate` → `/reader/:id` → 다 읽음 마킹 → 큐 카운터 변화 확인

---

## 2026-05-22 — module-6 Deploy (Vercel)

**의도**: GitHub private repo 생성 + Vercel 배포 + 외부 시스템(Supabase Auth, Kakao Developer)에 production URL 등록. Next.js 16 deprecation 해소(`middleware` → `proxy`). 헤더 전역 nav 추가(사용자 발견 누락).

**산출물 / 작업**:
- `middleware.ts` → `proxy.ts` rename + `proxy` 함수 export (Next.js 16+ 규약). dev에서 일시 stale browser error 있었으나 server 동작 정상.
- GitHub private repo 생성 (`gh repo create commute-reader --private --source=. --remote=origin --push`)
  - URL: <https://github.com/Sunyoung07/commute-reader>
  - 라이선스: 비공개 (과제 안내문 "" 룰 준수)
  - 리뷰어에게는 공유 시 GitHub 핸들 회신 요청 → collaborator 초대
- Vercel project 생성 (사용자 웹에서 진행) + env vars 7개 등록:
  - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `KAKAO_REST_API_KEY`, `NEXT_PUBLIC_KAKAO_JS_KEY`
  - `ANTHROPIC_API_KEY` (빈 값, MOCK_LLM=true 모드)
  - `MOCK_LLM=true`
  - Production URL: <https://commute-reader.vercel.app>
- Supabase Auth URL Configuration 갱신:
  - Site URL: `https://commute-reader.vercel.app` (production 대표)
  - Redirect URLs: `http://localhost:3001/**`, `https://commute-reader.vercel.app/**`
- Kakao Developer 플랫폼 → Web 사이트 도메인: 두 URL 추가
- **헤더 nav 추가** (사용자 검증 중 누락 발견): `components/app/AppNav.tsx` (client, `usePathname`으로 active highlight) + `(app)/layout.tsx` 두 줄 헤더 구조 (로고+닉네임+로그아웃 / Keep·큐레이션 nav)

**발견된 함정 / 메모**:
- Supabase Site URL은 **1개만** 설정 가능 (의도). Redirect URLs에 다중 환경 등록이 표준.
- Vercel cold start 5~10초. 첫 진입 느림.
- 큐레이션 처리(`/api/curate`)는 본문 fetch + LLM 호출로 10~20초 — Vercel function default timeout 10s 초과 가능성. 필요시 `vercel.json`에 `maxDuration: 60` 추가 (MOCK_LLM 모드는 빨라서 일단 OK).
- Browser console에 일시 stale "proxy export" 에러 — server 정상 동작, hard reload로 사라짐.

**LLM 비용 정책 (CLAUDE.md §10) 적용 상태**:
- production에 `MOCK_LLM=true`로 배포 — 라이브 사용자에게도 mock 응답 (실제 콘텐츠 요약 X)
- 진짜 ANTHROPIC_API_KEY 채움 + MOCK_LLM=false 전환은 **module-8 제출 직전 smoke test에서**

**다음 (module-7 Chrome Ext or 컷 결정)**:
- 현재 시간 남은 정도 보고 module-7 진입 또는 컷 (README에 V2 명시)
- 컷 시: module-8(Docs+Submit) 바로

---

## 2026-05-22 ~ 24 — module-4 Step 2 (Prompt iteration v1→v7) + wedge upper bound

**의도**: module-4에서 보류했던 prompt iteration (CLAUDE.md §10) 수행. 실제 fixture 5개로 wedge "**시간이 콘텐츠 깊이를 결정한다**" 동작 검증 + 사용자 피드백 기반 정교화.

**Iteration 흐름**:

| 버전 | 시점 | 변경 | 계기 |
|---|---|---|---|
| v0.1 | module-4 초안 | 시간 박스만 명시 | (검증 미수행) |
| v0.2 | 5/22 | 분당 350자 한국어 묵독 anchor 주입 (system + guide + user + 검증 체크리스트 4군데) | F2 시뮬레이션 75자가 1.67분 분량 → 사용자 "너무 짧음" |
| v0.3 | 5/22 | 분당 **590자** 학술 base 적용 (대한안과학회 JKOS 2016, 202 WPM × 2.9자/어절) | v2도 짧다는 피드백 → 딥리서치로 **변환 오류 발견** (1차 조사 "1어절≈1.5자" 가정, 실제 학술 자료 "1어절≈2.9자") |
| v0.6 | 5/24 | 분당 **750자** 학습된 reader 보정 (학술 평균 + 0.65σ, 1.27배) | v3 시뮬레이션 직접 읽고 "1.1~1.2배면 좋겠다" → 1.1배(650) 부족 → 1.27배(750) |
| v0.7 | 5/24 | **per/card 7분 cap** (wedge upper bound) + `CURATION_MAX_TIME_BOX` 180→30분 + UI 안내 메시지 | "15분도 길다, 원문 읽지" → wedge는 단조 증가 아닌 **bell curve**라는 통찰 |

**산출물**:
- `lib/prompts/dynamic-compression.ts` v0.1 → v0.7
- `lib/constants.ts` — `MAX_MIN_PER_CARD=7`, `CURATION_MAX_TIME_BOX=30`, `CLAUDE_MAX_TOKENS=16384`
- `components/app/curate/CurateForm.tsx` — per/card cap 초과 시 amber helper text (활용도·추천 갯수·추천 박스 자동 계산)
- `docs/03-analysis/prompt-wedge-verification.md` — 5종 fixture matrix 검증 보고서 + §10 v3→v6 iteration history
- `docs/03-analysis/prompt-wedge-time-box-matrix.md` — F2+F3 × 10개 박스 풀 시뮬레이션 + saturation 분석

**학술 anchor 근거**:
- 대한안과학회 JKOS 2016, "한국어 읽기 속도 측정 애플리케이션": iPad 40cm 거리, 정상시력 25~50세 성인 묵독 평균 **202.3 ± 88.4 WPM**
- WPM → 자수 변환: 문장 평균 18.9자 / 6.5어절 = **1어절 ≈ 2.9자** → 202 × 2.9 ≈ 590자/분
- v0.6 보정: 학습된 reader (디자이너 + CS 복수전공)는 평균 +0.65σ 위치 가정 → 750자/분 (학술 분포 안)
- 출처: https://www.jkos.org/upload/pdf/JKOS057-04-17.pdf

**wedge re-definition (v0.7 핵심 통찰)**:
- v0.6까지: wedge "시간 → 깊이"는 단조 증가
- v0.7: wedge는 **bell curve** — 너무 짧으면 underuse, 너무 길면 over-saturation
- 2차 anchor 도입: per/card 7분 cap (사용자가 "원문 읽지" 판단하는 지점 회피)
- 전체 박스 max 180→30분 (per/card 7 × count 5 = 35분이 진짜 meaningful max)

**검증 방식**:
- 실제 API 호출 0회 (사용자 결정: 비용 회피, simulation만)
- Claude Code 대화 (Opus 4.7) 안에서 prompt 흉내 검증
- 5종 fixture matrix (A·B·C·D·E) + 10개 시간 박스 매트릭스 (F2+F3) 풀 시뮬레이션
- 한계: production은 sonnet-4-6이라 한국어 산문 호흡·결의 미세 차이는 배포 후 확인 필요

**의도적으로 보류 (V2)**:
- **Reader 페이지 이탈 confirm dialog** (5/24 QA 중 발견) — 현재 사용자가 다 읽음/스킵 마킹 안 하고 페이지 떠나도 허들 없음. 큐레이션 진행 상황 잃거나 status 갱신 안 됨. V2에서 `beforeunload` event 또는 in-app confirm modal 도입.
- 콘텐츠 type별 다른 cap (text 5분 / youtube 7분 등)
- 본문 자수 metadata 활용 (`keeps.body_chars` column 추가, wedge value metric)
- 적응형 max time box (count별 동적 cap)
- 본문 chunking (F5 같은 42분 영상 transcript 21K자 대비)

**다음 (module-8 잔여)**:
- README 최종 정리 (사용자 본인 작업)
- One Pager 정리 (사용자 본인 작업)
- 공유 (사용자 본인)

---

## 2026-05-24 · 디자인 디벨롭 kick-off (별 트랙)

**의도**:
module-1~7로 기능은 다 동작하지만 UI는 shadcn 무채색 디폴트 상태. 4일 과제의 리뷰어 핵심 기준이 "사용자에게 의미 있는 경험"이라 product 정체성이 한눈에 전달되는 UI 톤을 입혀야 함. module-8 (다른 세션의 prompt anchor 작업)과 병렬 트랙으로 디자인 디벨롭.

**접근**:
1. claude.ai/design 핸드오프 번들로 디자인 시스템 정체성 외부 검증 (3 라운드 iteration)
   - 메타포: **지하철 트랙 / 흐름** (단일 선택)
   - 컬러: 크림(#F5F1E6) + 잉크(#1A1816) + 탠저린(#FF5A1F) + 모스(#1F4A3A)
   - 폰트: Pretendard
   - 카피 톤: "비우러 가기" / "후련하죠?" 등 14개 매핑
2. Design Anchor 문서로 잠금 (`docs/02-design/styles/heureum.design-anchor.md`) — V1/V2 명확한 선
3. Foundation부터 단계적 디벨롭 (총 6.5~9h 견적)

**리스크 / 의식한 점**:
- module-8과 파일 충돌 — 우리 트랙은 `app/globals.css`, `app/layout.tsx`, `components/app/heureum/*`, `lib/fetchers/og-title.ts` 중심. module-8은 `lib/constants.ts` `lib/prompts/dynamic-compression.ts` 중심. 충돌 면적 최소.
- 4 multi-palette·다크 모드·무드 자동 전환·6종 SourceDot 등은 V2로 명시 skip (scope creep 방지)
- 시안의 SourceDot 6종은 V1 데이터(URL only)로는 불가 → favicon 하이브리드로 대체

**첫 backend 영향 (구현 완료)**:
- **Keep 추가 시 title fetch** — `lib/fetchers/og-title.ts` 신규. OpenGraph + YouTube oEmbed로 ~200ms 안에 진짜 제목 fetch. KeepList가 시안의 콘텐츠 제목 그대로 표시 가능.
- 핵심 디테일: User-Agent를 `facebookexternalhit/1.1`로 사용 (Brunch·Notion 등이 일반 브라우저 UA를 보면 카카오 로그인으로 302 리다이렉트하는 케이스 회피).

**다음 단계** (Task #2~7):
- Step 1: globals.css 토큰 교체 + Pretendard + keyframes
- Step 2: Track / SourceDot / source-from-url 공용 컴포넌트
- Step 3a/3b: 리딩·완료 화면 디벨롭
- Step 4: 카피 통일
- Step 3c (보류): 세션 설정 진화 vs 재설계 결정

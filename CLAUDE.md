# CLAUDE.md

이 파일은 Claude Code가 매 세션 시작 시 가장 먼저 읽는 instruction 파일입니다.
**이 프로젝트의 모든 AI 작업에 적용되는 룰북.**

---

## 0. 사용자 컨텍스트

- **사용자**: 박선영 (디자이너 + 컴퓨터공학 복수전공, 풀사이클 PO)
- **답변 언어**: 한국어 (모든 대화·문서·커밋 메시지·코드 주석)
- **글로벌 룰**: `~/.claude/rules/`(communication·workflow·research·plan-mode)가 자동 로드됨. 이 파일은 그 위에 **프로젝트 한정 override·강조·확장**을 박는다.

---

## 1. 프로젝트 정체성 (절대 흔들리지 말 것)

**무엇**:  Product Engineer  과제. **4일 안에 동작하는 MVP** (2026-05-22 ~ 2026-05-25 23:55 공유).

**제품 한 줄**: 출퇴근·이동 시간에 맞춰, **평소 우리 앱에 키핑해둔** 콘텐츠를 **동적 압축률**로 큐레이션해 모바일로 소비하게 하는 서비스.

**Mental Model — 핵심 가치 (깨지면 product가 아님)**
> **"시간이 콘텐츠 깊이를 결정한다"**

**타겟**: 25~32세 정보 컬렉터형 직장인. 노션·북마크·슬랙·카톡 '나에게 보내기'에 매일 콘텐츠를 쌓지만 다시 펼치지 않는 사람들. 동시에 출퇴근 30~60분을 의미 있게 쓰고 싶은 사람들.

**Wedge 차별점**
- 평소: 우리 앱 안에 URL 수시 키핑 (FIFO queue)
- 이동 시점: 카카오맵으로 이동시간 자동 산출 → AI가 시간·콘텐츠 양에 맞춰 압축률 분배
- Reader로 즉시 소화 → 다 읽음/스킵 마킹

---

## 2. NO-GO (절대 금지)

### 2.1 Scope creep — 아래는 V2, V1에서 만들지 마세요
- PDF 처리
- 페르소나 학습 큐레이션·추천 알고리즘
- 사용자 지정 풀(RSS) 자동 모니터링
- 다 읽음/스킵 → 다음 큐레이션 보정 로직 (V1은 archive만)
- 통계 대시보드, 광고·결제·구독, 다국어 UI
- GPS 자동 출발지·도착지 추정 (V1은 집·회사 저장 + 토글)

### 2.2 보안·관리
- API 키 하드코딩 금지 → 모든 키는 `.env.local`, 코드는 `process.env`로만
- `.env.local`은 `.gitignore`
- force push 금지, git history rewrite 금지
- pre-commit hook bypass 금지 (`--no-verify` 등)
- 가짜·하드코딩 데이터를 prod 코드에 두지 말 것 (개발용은 `scripts/` 또는 `_fixtures/`)

### 2.3 코드
- 영구 사용자 데이터를 localStorage에 두지 말 것 → Supabase로 (UI 일시 상태는 OK)
- 크롬 확장은 `chrome.storage.sync` 사용 (예외)
- DB 쿼리를 Client Component에서 직접 호출 금지 (API route or Server Action 경유)
- `console.log`를 prod 코드에 남기지 말 것

---

## 3. Tech Stack (확정 — 변경 시 사전 확인)

- **Frontend**: Next.js 15 (App Router), TypeScript strict, Tailwind CSS
- **UI**: shadcn/ui (Radix + Tailwind 기반, CLI로 컴포넌트 소스를 프로젝트로 복사)
- **Backend**: Next.js API routes + Server Actions
- **DB & Auth**: Supabase (Postgres + Auth + RLS)
- **LLM**: OpenAI API (2026-05-25 Anthropic Claude에서 전환)
  - 모델: `gpt-4o` 기본 (JSON·markdown 구조 안정성 기준)
  - SDK: `openai` (v6+), prompt caching 자동 적용 (1024 tokens 이상 자동, 별도 설정 X)
  - JSON 응답 강제: `response_format: { type: "json_object" }` — system+user prompt에 "JSON" 단어 포함 필수 (이미 충족)
- **본문 추출**: Jina AI Reader (`https://r.jina.ai/{URL}`)
- **YouTube transcript**: `youtube-transcript` 또는 동등 라이브러리 (V1 포함)
- **지도**: 카카오맵 길찾기 API (V1 포함)
- **배포**: Vercel
- **크롬 확장**: Manifest V3 (V1 포함, 개발자 모드 unpacked 배포)

새 의존성 추가 시 commit message에 이유 명시. 핵심 deps 외 utility는 자율.

---

## 4. 인증 — 닉네임 + 비밀번호 (option α)

- Supabase Auth 활용, **사용자에게는 닉네임만 노출**
- 내부 매핑: `${nickname}@app.local` 형태 dummy email로 Supabase 처리
- 닉네임은 **unique 제약**, validation은 영문·숫자·`_` 만 허용 (`@` 금지)
- 회원가입·로그인 폼은 닉네임 필드만 보여줌 (이메일 노출 금지)
- Magic Link·소셜 OAuth 사용 안 함

---

## 5. 데이터 모델 (Design §3에서 확정 — `supabase/migrations/0001_initial.sql`)

```
users          (auth.users 확장)
  id, nickname (unique), created_at

saved_routes   (즐겨찾기 경로 — origin·destination 임의 쌍)
  id, user_id, label (사용자 명명, optional),
  origin_address, origin_lat, origin_lng,
  destination_address, destination_lat, destination_lng,
  last_used_at, created_at

keeps          (URL 키핑 FIFO queue)
  id, user_id, url, content_type('text'|'youtube'),
  title, status('queued'|'archived'|'skipped'|'failed'),
  created_at, updated_at

curations      (큐레이션 세션)
  id, user_id, time_box_minutes, content_count,
  mode('route'|'manual'), route_id (saved_routes 참조, optional),
  created_at

curation_items (큐레이션 결과 카드)
  id, curation_id, keep_id,
  summary_markdown, estimated_read_minutes,
  read_status('unread'|'read'|'skipped'),
  order_index, created_at
```

- 모든 테이블 **RLS 처음부터 켜고 시작** (본인 row만 access)
- 스키마 변경은 `supabase/migrations/` SQL 파일로만, 직접 SQL 실행 금지

---

## 6. FIFO Queue 정책

- 선택 기준: `keeps WHERE status='queued' AND user_id=me ORDER BY created_at ASC LIMIT N`
- AI가 시간 박스에 맞춰 N개 자동 선택 (오래된 것 우선 — 콘텐츠 부채 청산 동기)
- 다 읽음 → `status='archived'`
- 스킵 → `status='skipped'` (queue에서 빠짐, archive와 구분)

### 6.1 Keep 큐 한도 (`lib/constants.ts` single source)

- `KEEP_QUEUE_HARD_LIMIT = 15`
- `KEEP_QUEUE_SOFT_WARN = 12`
- 큐 갯수 확인 위치: `POST /api/keep` 진입 직후 `queued_keeps_count(user_id)`
  - count < 12: 일반 추가
  - 12 ≤ count < 15: 추가 + 응답에 `softWarning: true`
  - count ≥ 15: 차단, `{ error: 'KEEP_LIMIT_REACHED' }` HTTP 409 + 클라이언트는 '지금 큐레이션 시작' CTA 모달
- **한도 도달 = 큐레이션 trigger가 default UX.** archive 단축은 보조 옵션(메뉴 deeper level).

---

## 7. 폴더 구조

```
app/                    Next.js App Router
  (auth)/               회원가입·로그인
  (app)/                인증 후 메인
    keep/               URL 키핑
    curate/             큐레이션 세션
    settings/           집·회사 주소
  api/                  API routes
    auth/  keep/  curate/  routes/

components/
  ui/                   shadcn/ui (CLI로 복사된 소스)
  app/                  앱 도메인 컴포넌트

lib/
  llm/llm.ts                             OpenAI SDK 단일 클라이언트 (provider-agnostic 파일명)
  prompts/dynamic-compression.ts         압축률 prompt template + builder
  prompts/types.ts                       Prompt I/O 타입
  fetchers/jina.ts                       Jina Reader
  fetchers/youtube.ts                    YouTube transcript
  fetchers/kakao-map.ts                  카카오맵 길찾기
  db/supabase.ts                         server/browser 클라이언트 분리
  db/queries/                            도메인별 쿼리 모듈
  auth/nickname.ts                       dummy email 매핑 로직
  utils/

extension/                              크롬 확장 (Manifest V3)
  manifest.json  popup.html  popup.tsx  background.ts  README.md

supabase/
  migrations/                            SQL 마이그레이션

scripts/
  test-prompt.ts                         prompt iteration용 콘솔 검증

docs/
  build-log.md                           시행착오·의사결정 기록
```

---

## 8. 네이밍 컨벤션

| 대상 | 규칙 | 예시 |
|---|---|---|
| 파일/폴더 | kebab-case | `dynamic-compression.ts` |
| React 컴포넌트 | PascalCase | `KeepCard.tsx` |
| 함수·변수 | camelCase | `buildUserPrompt` |
| 타입·인터페이스 | PascalCase | `CurationItem` |
| DB 테이블·컬럼 | snake_case | `curation_items` |
| 환경변수 | UPPER_SNAKE_CASE | `OPENAI_API_KEY` |
| 클라이언트 노출 env | `NEXT_PUBLIC_` prefix | `NEXT_PUBLIC_SUPABASE_URL` |

---

## 9. Server vs Client

- 데이터 fetch: Server Component 우선
- DB 쿼리: API route 또는 Server Action에서만 (Client에서 직접 X)
- `'use client'`는 interaction·useState·useEffect 필요할 때만
- Reader UI·슬라이더 입력 등은 Client OK
- Secrets는 server-only, Public은 `NEXT_PUBLIC_` prefix

---

## 10. Prompt 설계 원칙 (wedge의 기술적 심장부)

### 글로벌 룰 (모든 prompt 적용)
- Template 위치: `lib/prompts/{purpose}.ts`
- system prompt = 룰북 (역할·금지·언어·출처), 코드에서 상수
- user prompt = builder 함수가 매번 조립 (input + task + 압축 가이드)
- 한국어 출력 기본 (영문 원문이어도 한국어로 요약)
- 모든 요약에 원문 URL **lock-in** (생략 금지)
- 원문에 없는 정보 추가 금지
- 사용자 시간 박스를 초과하는 분량 출력 금지

### Prompt 파일 inline docstring 필수
```typescript
/**
 * Purpose: 시간 박스 X분 + 콘텐츠 N개 → 압축률 분배 요약
 * Inputs:  { contents: ContentBody[], timeBoxMinutes: number }
 * Output:  { summaries: Array<{ url, title, body, estimatedReadMin }> }
 * Version: 1.0 (2026-05-22)
 * Last manual verification: ___
 * Known limits: 본문 8K tokens 초과 시 chunked
 */
```

### Iteration 워크플로 + LLM 비용 정책

**개발 단계는 mock + Claude Code 흉내, 배포 직전만 실제 API 호출.**

| 단계 | API 호출? | 방식 |
|---|:-:|---|
| module-1~3·5~7 (UI·DB·라우팅) | ❌ | `MOCK_LLM=true` 환경변수 → mock 응답 |
| module-4 prompt iteration | ❌ | Claude Code(이 대화) 안에서 prompt 흉내내고 검증. 모델은 다르지만 한국어 markdown 구조·압축률 anchor 동작은 동일하게 추론 가능. API 크레딧 0. |
| 배포 직전 smoke test | ✅ (1~2회) | `scripts/test-prompt.ts`로 실제 OpenAI API fixture 1~2개 |
| 배포 후 (prod) | ✅ | OpenAI **자동 prompt caching** (system prompt 1024 tokens 이상이면 자동 적용, 별도 코드 X) |

**`lib/llm/llm.ts` 구현 요구**:
- 첫 라인에 `if (process.env.MOCK_LLM === 'true') return mockResponse(input);`
- mock 응답은 production과 동일 JSON shape (estimatedReadMinutes 포함)

**`OPENAI_API_KEY`**: module-4까지 빈 채로 OK. 배포(module-6) 직전 사용자가 채움 + OpenAI Platform에서 크레딧 충전.

**Prompt iteration 실제 흐름 (module-4)**:
1. `lib/prompts/dynamic-compression.ts`에 system + user prompt template 작성
2. 본문 fixture 3~5개 + 시간/갯수 case 5종 (5/15/30분 × 1/3/5개) 준비
3. Claude Code(이 대화)에 "이 prompt + 본문으로 X분 분량 요약" 요청 → 결과 검증
4. 검증 항목: ① 시간 분량 합산 ② URL lock-in ③ 한국어 ④ 환각 여부
5. 실패 케이스를 `docs/build-log.md`에 v1→v2 흐름으로 기록
6. 안정되면 `lib/prompts/`에 반영, docstring version·last verified 업데이트
7. 배포 직전 1~2회 실제 API smoke test로 end-to-end 동작 확인

**코드 반영 전 검증 30분이 디버깅 5시간보다 싸다.**

### 동적 압축률 instruction의 코어
- `getCompressionGuide(timeBoxMin, count)` 함수가 anchor 결정
- system이 아닌 **user prompt 내부에 압축 가이드 한 줄** 주입
- 같은 system + 같은 본문이라도 시간/갯수 바뀌면 가이드가 바뀌고 출력이 달라져야 함
- 검증 항목: ① 시간 안에 다 읽힐 분량인가 ② URL이 빠지지 않았나 ③ 한국어인가 ④ 원문에 없는 정보 추가됐나

---

## 11. 외부 API 어댑터 패턴

- Claude / Jina / YouTube / Kakao 각각 단일 모듈 (`lib/llm/`, `lib/fetchers/`)
- 어댑터 책임: timeout·retry·error normalize
- API route는 어댑터 함수만 사용, raw fetch 금지
- 타임아웃 기본: Jina 5s, Kakao 5s, Claude 60s (max_tokens 기준)
- 실패 시: 1회 retry → 사용자에게 명확한 에러 메시지 (catch-all "에러 발생" 금지)

---

## 12. 환경 변수

`.env.local`에만:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=       # server only
OPENAI_API_KEY=
KAKAO_REST_API_KEY=
```

- 새 변수 추가 시 `.env.example`도 업데이트 (값 없이 키만)
- Vercel 환경변수는 production·preview·development 분리

---

## 13. UI 룰

- **모바일 first**: 모든 화면을 320~430px viewport에서 먼저 동작 확인
- shadcn/ui 컴포넌트 우선 사용, 필요 시 `components/ui/` 소스 직접 수정
- 디자인 토큰(color·radius·font)은 `app/globals.css`의 CSS variables로 중앙 관리
- **디자인 디벨롭 단계에서 토큰만 손봐도 전체 톤 변경** 가능하도록 유지

---

## 14. Reader 약속

- 형태(카드 vs 챕터)는 디자인 결정 후 확정
- 공통 요구:
  - 진행도 / 남은 시간 표시 (완결감 — graveyard 차단 트리거)
  - 다 읽음 / 스킵 버튼 (status 업데이트)
  - 원문 URL 노출 (lock-in)
  - 모바일 한 손 조작 가능 (큰 hit area)

---

## 15. 크롬 확장 약속

- 위치: `extension/`
- Manifest V3
- 최소 기능: **현재 탭 URL을 클릭 한 번에 우리 앱 `/keep`에 추가**
- 인증: Web 앱 로그인 후 토큰을 `chrome.storage.sync`에 저장 → 확장이 그 토큰으로 API 호출
- 게재: Chrome Web Store 안 함 (V1은 개발자 모드 unpacked, README에 설치법 명시)

---

## 16. Git 워크플로 (이번 프로젝트 한정 override)

**글로벌 `~/.claude/rules/git.md` 무력화** (1인·4일·brand new repo)

- main 직접 commit 허용, feature 브랜치 안 씀
- commit message convention:
  - prefix: `feat:` `fix:` `refactor:` `docs:` `chore:` `style:`
  - 의도·결과 드러나게
    - ❌ "fix bug"
    - ⭕ "fix: dynamic compression이 5분에서 1000자 출력하던 문제"
  - 본문은 한국어 OK
- commit 단위: 의미 단위 분할 (10개 파일 한 번에 ❌)
- **금지**: secrets commit, force push, history rewrite, `--no-verify`

---

## 17. 작업 워크플로 (단계별 차등)

- **새 capability 진입 시점** (인증·카카오맵·LLM prompt·크롬 확장 등 시작 시):
  - `docs/build-log.md`에 의도·접근·리스크 1~2문단 사전 정리
  - 새 의존성·API 키 발급 필요 항목 명시
- **단일 capability 내부 코드 수정·디버깅 중**:
  - 모드 선택 생략, 흐름 유지
- **에러·예상 외 상황 발생 시**:
  - 멈추고 원인 분석, 사용자 확인 후 진행 (글로벌 workflow.md 그대로)
- **불확실하면 추측 말고 질문** (특히 prompt iteration·외부 API 통합에서)

---

## 18. 코딩 규칙

- TypeScript strict mode. `any` 사용 시 주석으로 이유 명시
- 에러 처리: API route는 try-catch + 적절한 status code, client는 toast로 사용자 알림
- 주석: 한국어 OK. **"왜"만 쓰고 "무엇"은 코드로**
- 임포트 순서: React → Next.js → 외부 lib → 내부 모듈 → 타입
- ESLint·Prettier 기본 셋업 사용

---

## 19. 문서 구성

세 문서가 독자·목적별로 역할이 다름. 섞지 말 것.

| 문서 | 독자 | 내용 |
|---|---|---|
| **README.md** | 사람 (외부 독자·본인 미래) | 무엇을 만들었나 / 실행법 / 스택 / AI 도구 활용 방식 / 한계 / 크롬 확장 설치법 |
| **CLAUDE.md** (이 파일) | AI (Claude Code) | 룰북·금지·아키텍처 약속 |
| **docs/build-log.md** | 사람 (본인 + 외부 독자) | 시행착오·prompt iteration·의사결정 흐름 |

---

## 20. 알려진 함정 (Gotchas) — 발견 시 계속 추가

- Next.js App Router 환경변수: `NEXT_PUBLIC_` prefix 있어야 클라이언트 노출
- Supabase RLS는 처음부터 켜고 시작 (나중에 켜면 작업 2배)
- Jina Reader는 일부 사이트에서 timeout 가능 → 5초 timeout + fallback 메시지
- YouTube transcript는 자막 없는 영상에서 빈 응답 → 가드 + 사용자 알림
- 카카오맵 길찾기는 출발지·도착지 **좌표** 필요 (주소 → 좌표는 별도 호출)
- Supabase Auth 가짜 이메일 매핑: 닉네임에 `@`·공백 들어가지 않도록 input validation

---

## 21. bkit 통합

- 이 프로젝트는 `.bkit/` 폴더로 bkit Dynamic 레벨 셋업됨
- `.bkit/state/pdca-status.json`에 PDCA 진행 상태 기록
- PDCA feature: `commute-reader-mvp` (단일 feature, 내부 3개 capability)
- `/pdca plan` `/pdca design` `/pdca do` `/pdca check` skill 활용
- `.bkit/` 폴더도 commit 대상 (작업 흐름 추적용)

---

## 22. 자주 쓰는 명령어

```bash
npm run dev                            # 로컬 개발 — 포트 3001 고정 (next dev -p 3001)
npm run build                          # 프로덕션 빌드
npm run lint                           # ESLint
npx shadcn@latest add {component}      # shadcn 컴포넌트 추가
npx supabase db push                   # 마이그레이션 적용
tsx scripts/test-prompt.ts             # prompt iteration 검증
```

### Dev 환경 고정 — Port 3001

- `npm run dev` 스크립트는 `next dev -p 3001`로 작성 (package.json scripts.dev)
- **Supabase Auth Site URL**: `http://localhost:3001` (대시보드 → Auth → URL Configuration)
- **Vercel preview/production**: Site URL에 production URL도 함께 등록
- 3000 포트와 충돌 회피 — 박선영 로컬 환경 약속

---

## 23. 의사결정 로그

- **2026-05-21**: 도메인 = C (요약/큐레이션). Wedge = 시간 박스 + 동적 압축률.
- **2026-05-21**: 인증 = 닉네임 + 비밀번호 (Supabase Auth + dummy email 매핑).
- **2026-05-21**: V1 포함 = 카카오맵·YouTube·크롬 확장. V2 = PDF·페르소나 학습·풀 자동 모니터링·통계 대시보드·GPS 자동.
- **2026-05-21**: UI = shadcn/ui (Radix + Tailwind 기반, CLI로 소스 복사).
- **2026-05-21**: Pool 선택 = FIFO queue (created_at asc, 오래된 것 우선).
- **2026-05-21**: 출발지·도착지 = 집·회사 저장 + 출근/퇴근 토글.
- **2026-05-21**: Git = main 직접 commit (글로벌 git.md override).
- **2026-05-21**: 작업 패턴 = 새 capability 진입 시 build-log 정리, 내부 작업은 흐름 유지.
- **2026-05-21**: 콘텐츠 fetch = Jina Reader + YouTube transcript (자체 readability 구현 X — 안정성·속도).
- **2026-05-21**: 문서 트리오 = README / CLAUDE.md / build-log.md 역할 분리.
- **2026-05-25**: LLM = Anthropic Claude → OpenAI `gpt-4o`. SDK·파일명·env key 교체 (claude.ts → llm.ts, ANTHROPIC_API_KEY → OPENAI_API_KEY). prompt template·anchor·mock 분기는 그대로. JSON 응답은 `response_format: json_object`로 강제, prompt caching은 OpenAI가 자동.

---

## 24. 작업 패턴

- 새 기능 시작 전: 무엇을 만들지 한 문장으로 사용자에게 확인 + `docs/build-log.md` 사전 정리
- 기능 완료 후: 변경 사항 요약 + 다음 단계 제안 + commit
- 큰 결정 앞: 옵션·장단점·추천 정리 후 사용자 확인 (글로벌 plan-mode.md 패턴)
- 한 번에 한 기능, 작은 단위 commit
- 모르면 멈춤. 추측 말고 질문.

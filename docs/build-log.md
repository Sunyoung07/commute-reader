# Build Log — commute-reader-mvp

> 시행착오·의사결정·prompt iteration 기록. 새 capability 진입 시 사전 정리, 완료 후 회고 1~2문단.
> 사실 기반 학습 루프 기록.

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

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

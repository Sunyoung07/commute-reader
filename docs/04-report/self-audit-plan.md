# Self-Audit Plan — 5 페르소나 + ODsay 도입 (PART 1)

> **원본**: `~/.claude/plans/self-audit.md` PART 1
> **이관 일자**: 2026-05-25
> **목적**: plan workflow의 임시 파일이 아닌 영구 보존 — 리뷰어이 "검증 framework까지 제시"한 흔적으로 인용 가능.
> **실행 결과**: `docs/04-report/self-audit-result.md` 참조 (P1·P2·P4 entry 작성됨, P3·P5 실측 대기).

---

## Context

마감 2026-05-25 23:55까지 commute-reader-mvp (Heureum) 제출 전 종합 self-audit. 5 리뷰어/전문가 페르소나가 catch할 항목 + 미테스트 3 영역 검증 + 보강 우선순위.

사용자 명시: README·One Pager 제외.

### 사용자 product 결정
- **길찾기 — ODsay API 도입** (Step 0). Haversine + 25km/h 추정의 오차 ±15분 한계 해결. wedge "이동 시간 자동 산출" 회복. ODsay Basic plan 무료.
- 결과: 출발/도착 입력의 가치 ★★★★★ 회복 (추정치 → 정확값). 즐겨찾기 UI 부활도 다시 의미 있는 후보.

---

## 역할 구분

| 아이콘 | 누구 | 할 수 있는 것 |
|---|---|---|
| 🤖 | Claude | 코드/문서 작성, typecheck/lint, grep, git, 코드 기반 catch (P1·P2·P4) |
| 👤 | 박선영 | 브라우저·모바일 실측, Supabase Dashboard, vercel, git push, 메일 |
| 👥 | 협업 | 🤖 코드/템플릿 → 👤 실측 채움 |

### 🤖 못 하는 것
- 실제 브라우저로 vercel URL 접속 / iPhone SE 시뮬·Lighthouse
- 시연 계정 Supabase Auth 회원가입 / supabase SQL editor 직접
- 카카오/네이버 지도 실제 결과 비교 / ODsay 가입
- git push origin main / 공유

---

## 5 페르소나 catch 우선순위

### P1 —   리뷰어
" 공고 3 키워드(사용자 의미·기술 판단·의도 명확성)로 4일치 product 깊이를 30분에 채점"

1. 첫 한 화면 wedge 5초 안에 읽히나
2. 4일치 흔적 진짜인가 (commit·build-log·prompt v0.1→v0.8)
3. 결정 trade-off 메모 (Haversine·MOCK_LLM·닉네임 매핑)
4. 에러를 사용자 언어로 (회복 동선)
5. shadcn 그대로 X, 자체 Heureum 시스템
6. 진짜 working LLM vs mock-only
7. README wedge·시연 URL·계정 첫 화면

### P2 — 시니어 풀스택 엔지니어
"PR 리뷰어 시점. prod 가면 뭐 터질까 1초"

1. 외부 API 신뢰 경계
2. AppError + status 매핑 일관성
3. RLS — 다른 user 데이터 격리
4. 인증 토큰 만료 edge case
5. CORS 일관성 (/api/keep만)
6. **error.tsx·not-found.tsx 부재** (보강됨 v1.11)
7. prompt injection 본문 boundary
8. secrets·console.log

### P3 — 시니어 디자이너/UX 리드
"Figma·token·grid·a11y로 product 첫 인상 4초"

1. typography hierarchy 일관성
2. 모바일 first tap target 44px
3. a11y aria-label·focus·contrast 4.5:1
4. 빈 상태·로딩·에러 디자인
5. Track/SourceDot/CarriageRow 메타포 일관
6. mm:ss·무드 caption 실제 동작
7. **viewport meta 부재** (보강됨 v1.11)

### P4 — 시니어 PO
"문제→가설→해결방안→결과물 chain 끊김 없는지"

1. 문제 정의 명확성
2. wedge 검증 가능성 (prompt v0.8↔reader UI)
3. NO-GO 통제 (V2 명시)
4. 사용자 여정
5. CarriageRow 실시간 미리보기
6. per/card 7분 cap 사용자 미공지
7. V2 candidates 정리

### P5 — 신규 사용자 (25~32세)
"출퇴근 한 손 폰, '내 시간 줄여주나?' 90초"

1. 첫 화면 5초 메시지
2. 회원가입 마찰
3. URL paste → 1~3초 title fetch
4. 출발/도착 매번? 즐겨찾기?
5. 5분 박스 요약 진짜 5분에 읽히나
6. 재방문 가능성
7. 다양한 소스 paste 9 카테고리

---

## 미테스트 3 영역 검증

### 영역 A — 다양한 소스 호환성 (9 카테고리 fixture)
| Brunch | Tistory | Notion | Medium | YouTube | 네이버 뉴스 | GitHub | velog | 쿠팡(비호환) |

→ `scripts/_fixtures/curated-urls.md` 신규. 👤 9 paste → `failed_count` 측정.

### 영역 B — ODsay 시간 정확도 (5 route pair)
- 강남↔서울역 (~28분), 잠실↔홍대 (~50분), 판교↔강남 (~30분)
- 인천공항↔서울역 (~65분), 송파↔종로 (~50분)

### 영역 C — 시간↔콘텐츠 조율 (5 edge case)
- C1 10분/5개, C2 15분/10개, C3 30분/5개, C4 60분/2개(cap), C5 30분/1개(cap)

---

## 종합 갭 매트릭스 (Critical/Important만)

| # | 항목 | Tier | 보강 |
|---|---|---|---|
| G01 | error.tsx 없음 | T1 | ✅ v1.11 |
| G02 | not-found.tsx 없음 | T2 | ✅ v1.11 |
| G03 | viewport meta 미명시 | T2 | ✅ v1.11 |
| G04 | fixture URL set 없음 | T1 | ✅ scripts/_fixtures/ |
| G05+G12 | Haversine 오차·cap 미공지 | T1 | ⏸ (ODsay 도입으로 부분 해소) |
| G06+G18 | failed_urls 통보 UI | T1 | ✅ v1.11 toast |
| G09 | 자동화 테스트 | V2 | — |
| G14 | README 첫 화면 | (§9 재고) | 👤 결정 |

---

## 보강 우선순위 — 실제 실행 결과

### Step 0 — ODsay 길찾기 도입 ✅
- `lib/fetchers/odsay.ts` + Haversine fallback + Referer 헤더 (NODE_ENV 분기)
- 좌표 직접 endpoint 호출 (자동완성 합성 string 재검색 실패 fix)
- 환승 상세 UI (`RouteSegments`)

### Step 1 — 코드 보강 ✅
- `app/error.tsx` (T1-1)
- `app/not-found.tsx` (T2-5)
- `app/layout.tsx` viewport meta (T2-6)
- CurateForm failed_urls toast (T1-4)

### Step 2 — fixture·템플릿 ✅
- `scripts/_fixtures/curated-urls.md`·`demo-account.md`
- `docs/03-analysis/source-compatibility.md` 템플릿
- `docs/04-report/self-audit-result.md` 템플릿

### Step 3 — P1/P2/P4 self-audit ✅
- 코드/문서 기반으로 3 페르소나 entry 작성
- self-score 평균 8/10

### Step 4~7 — 👤 사용자 cycle (실측 대기)
- 시연 계정 마련 + 9 URL 키핑
- P3 devtools / P5 모바일 실측
- 영역 A/B/C 결과 채우기
- 최종 push + 공유

---

## 평가 결과 정리

`docs/04-report/self-audit-result.md` 참조.

페르소나별 entry + Closed Loop 재평가 표 + 최종 10분 체크리스트 포함.

---

## V2 명시 (post-마감)

- preset 칩 (saved_routes UI), 무드 자동 전환, 다크 모드, multi-palette, Tweaks 패널
- 압축 strip (body_chars 시각화), 주간 차트, 추천 흐름 카드, carriage form Reader
- 자동화 테스트, prompt cache, PWA, prompt injection boundary, OG meta·sitemap, 보안 헤더, console.log 정리
- 자주 가는 역 chip 명시 추가/삭제 UI (V1.12은 자동 누적만)

---

## §9 재고 옵션 (사용자 명시 제외 항목)

- README·One Pager 작업 제외 명시. 단 P1 리뷰어 첫 진입점이라 catch 위험.
- **Option A** (그대로): fixture는 scripts/_fixtures만. catch 약함.
- **Option B** (10분): README 마지막 "시연 계정·URL·재현 시나리오" 5줄 추가. catch율 ↑.

→ 👤 결정.

---

> 이 plan은 PART 2 (v1.12 /curate 지하철 역 UI)로 이어집니다. plan 파일 `~/.claude/plans/self-audit.md`의 §12~ 참조.

# commute-reader

> 🔗 서비스: <https://commute-reader-q.vercel.app>  ·  🧩 크롬 확장: [extension/README.md](extension/README.md)

평소 키핑한 콘텐츠를 출퇴근·이동 시점의 가용 시간에 맞춰 동적 압축률로 요약·소비하는 모바일 친화 서비스.

> 자세한 product spec은 `docs/01-plan/features/commute-reader-mvp.plan.md`, 기술 설계는 `docs/02-design/features/commute-reader-mvp.design.md` 참조.

## 핵심 아이디어

"시간이 콘텐츠 깊이를 결정한다." 평소에 우리 앱에 URL을 키핑해두고, 출퇴근 같은 이동 시점에 대중교통 길찾기로 산출된 이동시간에 맞춰 LLM이 콘텐츠 N개의 압축률을 동적으로 분배해 모바일 reader 카드로 소화한다.

## 실행 (로컬)

1. 의존성 설치
   ```bash
   npm install
   ```
2. `.env.local` 작성 (`.env.example` 복사 후 값 채움 — Supabase·OpenAI·Kakao 2종·ODsay)
3. 개발 서버 — **포트 3001 고정**
   ```bash
   npm run dev
   ```
4. 브라우저: <http://localhost:3001>

## 사용 흐름

1. **키핑** — 웹 또는 크롬 확장에서 읽을 URL을 큐에 쌓기 (FIFO, 한도 15)
2. **이동시간 산출** — 출발·도착 지하철역 선택 → ODsay 대중교통 시간 자동 계산
3. **큐레이션** — 시간 박스에 맞춰 LLM이 콘텐츠 N개의 압축률을 동적 분배
4. **Reader** — 카드로 소화하며 다 읽음/스킵 마킹

## 기술 스택

- **Frontend**: Next.js 16 (App Router) + TypeScript strict + Tailwind CSS v4
- **UI**: shadcn/ui (base-nova preset, base-ui 기반)
- **DB & Auth**: Supabase (Postgres + Auth + RLS)
- **LLM**: OpenAI (`gpt-4o`)
- **콘텐츠 추출**: Jina AI Reader (텍스트) + youtube-transcript (영상) + OG 메타 제목 보강
- **지도**: Kakao(장소·지하철역 검색·좌표 변환) + ODsay(대중교통 길찾기 — 미설정 시 Haversine 평균속도 fallback)
- **배포**: Vercel
- **크롬 확장**: Manifest V3 — `extension/` 디렉토리 (개발자 모드 unpacked 설치)

## AI 도구 활용

본 프로젝트는 Claude Code를 풀사이클 하네스로 운영. 룰북은 `CLAUDE.md`, 시행착오·prompt iteration·의사결정 흐름은 `docs/build-log.md`에 기록.

핵심 wedge인 동적 압축률 prompt는 `lib/prompts/dynamic-compression.ts`에 template + builder 분리, `scripts/test-prompt.ts` 콘솔 fixture로 코드 반영 전 검증.

## 디렉토리

```
app/                Next.js App Router (인증 그룹 / 메인 그룹 / API routes)
  (app)/            keep · curate · reader · settings
components/         shadcn UI + 도메인 컴포넌트
lib/                어댑터·prompt·DB·유틸·상수·에러
  llm/              OpenAI SDK 단일 클라이언트 (provider-agnostic 파일명)
  prompts/          동적 압축률 prompt template + builder
  fetchers/         Jina / YouTube / Kakao / ODsay 외부 API 어댑터
  db/               Supabase client + 도메인 쿼리 (keeps · curations · saved-routes · saved-stations)
  auth/             닉네임 ↔ dummy email 매핑
  utils/            요약 정제·역명 파싱·지하철 색·상대시간 등 헬퍼
  constants.ts      도메인 상수 (Keep 한도·timeout 등)
  errors.ts         AppError + ErrorCode
extension/          크롬 확장 (Manifest V3)
supabase/migrations/ DB 마이그레이션 SQL
scripts/            prompt fixture 검증 등
docs/               PDCA 산출물 (plan / design / build-log)
```

## 크롬 확장

현재 보는 탭 URL을 **1클릭으로 Keep 큐에 추가**하는 Manifest V3 확장 (`extension/`).
같은 브라우저에서 웹 앱에 로그인된 상태면 쿠키 인증으로 동작.

→ 설치·사용·트러블슈팅: **[extension/README.md](extension/README.md)**

## 현재 범위

다음 항목은 현재 범위 밖이며 향후 고려 대상:

- PDF 처리, 페르소나 학습 큐레이션·추천 알고리즘
- 사용자 지정 풀(RSS) 자동 모니터링
- 통계 대시보드, 다국어 UI
- GPS 자동 출발지·도착지 추정
- 다 읽음/스킵 → 다음 큐레이션 보정 로직

## 라이선스

All Rights Reserved.

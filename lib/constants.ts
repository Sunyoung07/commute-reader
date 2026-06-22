// 도메인 상수 — 모든 호출자가 여기서 import.
// 변경 시 CLAUDE.md §6.1, Design §3.4 동기화 필요.

// Design Ref: §3.4 — Keep 한도 정책
export const KEEP_QUEUE_HARD_LIMIT = 15;
export const KEEP_QUEUE_SOFT_WARN = 12;

// Design Ref: §3.3 — curations CHECK 제약
export const CURATION_MIN_CONTENT_COUNT = 1;
// v0.13 (2026-06-22): 5 → 8. 추천 기준이 4분/카드로 바뀌며 30분 박스에서 round(30/4)≈8개까지 추천 가능.
export const CURATION_MAX_CONTENT_COUNT = 8;
export const CURATION_MIN_TIME_BOX = 1;
// v0.7 (2026-05-24): 180 → 30. wedge "출퇴근·이동" 핵심 범위에 맞춤.
// 근거: 4분/카드 추천 × count max 8 ≈ 32분이 진짜 meaningful max → 30분이 보수적·자연스러움.
// 한국 직장인 출퇴근 평균 30~40분, 콘텐츠 소비 가능 시간 ~15~20분 고려.
export const CURATION_MAX_TIME_BOX = 30;

// v0.7 (2026-05-24): per/card 묵독 cap — "속도감 있는 깊이" wedge upper bound.
// 카드 하나가 7분(~5,250자) 이상이면 사용자가 "원문 읽지" 판단하는 지점 (사용자 직관 + 단편 콘텐츠 평균 5~7분).
// 박스 / 콘텐츠 갯수가 7분 초과면 카드는 7분으로 cap → 활용도 떨어져도 wedge "속도감" 우선.
export const MAX_MIN_PER_CARD = 7;

// v0.13 (2026-06-22): 추천 개수 산정 기준 — "카드당 목표 ~4분".
// recommendedCount = round(이동시간 / 4). wedge "짧게·많이 비운다"(콘텐츠 부채 청산) 우선.
// 7분 cap(MAX_MIN_PER_CARD)은 상한 가드로 유지 — 사용자가 개수를 줄여 7분 초과 시 경고.
export const RECOMMENDED_MIN_PER_CARD = 4;

// Design Ref: §3 — LLM 선정
// 2026-05-25: Anthropic Claude → OpenAI 전환. 호환 모델 gpt-4o (JSON·markdown 구조 안정성 기준).
// 2026-06-19: gpt-4o-mini 테스트 후 gpt-4o로 복귀. mini는 멀티카드에서 content bleed·구조 붕괴.
//   속도는 모델 다운그레이드 대신 **카드별 병렬 호출**(lib/llm/llm.ts)로 확보 — 품질 유지하며 wall-clock 단축.
export const OPENAI_MODEL_DEFAULT = "gpt-4o";
// v3 (2026-05-22): 4096 → 16384. prompt anchor 350→590자/분 + 박스 활용도 95% target으로 출력 자수 1.92배 증가.
// E 시나리오 (30분×5개) 합산 ~17,000자 ≈ 20K output tokens 예상. 8192도 부족 → 16384로 상향.
// gpt-4o output max 16384 limit과 정확히 일치 (Anthropic 64K 대비 한도가 더 빡빡 — 시나리오 E에서 가까이 붙음, 모니터링 필요).
export const OPENAI_MAX_TOKENS = 16384;

// Design Ref: §6.2 — 외부 API 어댑터 timeout 정책
// Jina 5→10s 증가 (일부 콘텐츠 사이트가 5s로는 부족, 1개만 들어가는 이슈 발생)
export const FETCHER_TIMEOUT_MS = {
  jina: 10_000,
  kakao: 5_000,
  youtube: 8_000,
  // gpt-4o가 다중 카드·큰 시간박스에서 최대 16K 토큰을 생성하면 60s를 넘김(분당 수천 토큰).
  // 60s→180s로 상향. 다중 카드(20분×3개 등) 큐레이션 timeout 방지.
  openai: 180_000,
  // Keep 추가 시 og:title/oEmbed fetch — UX 최우선, 짧게.
  ogTitle: 3_000,
  // ODsay 대중교통 길찾기 — 평균 응답 1~2초, 5초면 충분.
  odsay: 5_000,
} as const;

// Dev 환경 약속 (CLAUDE.md §22)
export const DEV_PORT = 3001;

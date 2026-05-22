// 도메인 상수 — 모든 호출자가 여기서 import.
// 변경 시 CLAUDE.md §6.1, Design §3.4 동기화 필요.

// Design Ref: §3.4 — Keep 한도 정책
export const KEEP_QUEUE_HARD_LIMIT = 15;
export const KEEP_QUEUE_SOFT_WARN = 12;

// Design Ref: §3.3 — curations CHECK 제약
export const CURATION_MIN_CONTENT_COUNT = 1;
export const CURATION_MAX_CONTENT_COUNT = 5;
export const CURATION_MIN_TIME_BOX = 1;
export const CURATION_MAX_TIME_BOX = 180;

// Design Ref: §3 — LLM 선정
export const CLAUDE_MODEL_DEFAULT = "claude-sonnet-4-6";
export const CLAUDE_MAX_TOKENS = 4096;

// Design Ref: §6.2 — 외부 API 어댑터 timeout 정책
// Jina 5→10s 증가 (일부 콘텐츠 사이트가 5s로는 부족, 1개만 들어가는 이슈 발생)
export const FETCHER_TIMEOUT_MS = {
  jina: 10_000,
  kakao: 5_000,
  youtube: 8_000,
  claude: 60_000,
} as const;

// Dev 환경 약속 (CLAUDE.md §22)
export const DEV_PORT = 3001;

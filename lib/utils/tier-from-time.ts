// 카드당 시간(초) → tier 라벨·블러브·압축률.
// 시안 SessionSetup §121~127 그대로 옮김. CurateForm·CarriageRow·ResultIndicator 단일 진실원.
// Anchor §7.4 약속.

export interface Tier {
  /** 검정 카드 좌측 chip에 들어가는 한 줄 라벨 */
  label: string;
  /** chip 옆 caption에 들어가는 짧은 부연 */
  blurb: string;
}

/**
 * 카드당 시간(초)을 5단 tier로 분류.
 * - >=8분: 원문 그대로 (여유롭게 깊게)
 * - >=5분: 가볍게 요약 (핵심만 부드럽게)
 * - >=3분: 한 입 크기 (출퇴근에 딱 좋은)
 * - >=1.5분: 핵심만 (문장 단위로 압축)
 * - 그 미만: 훑어보기 (제목 + 한 줄)
 */
export function tierFromTime(perCardSec: number): Tier {
  if (perCardSec >= 480) return { label: "원문 그대로", blurb: "원문 그대로 읽기" };
  if (perCardSec >= 300) return { label: "가볍게 요약", blurb: "핵심 + 부연" };
  if (perCardSec >= 180) return { label: "한 입 크기", blurb: "출퇴근용 짧은 요약" };
  if (perCardSec >= 90) return { label: "핵심만", blurb: "한 문단 압축" };
  return { label: "훑어보기", blurb: "제목 + 한 줄" };
}

/**
 * 화면 표시용 압축률 (0.10~0.95 clamp).
 * 시안 SessionSetup §121 공식 — perCardSec 길수록 압축률 낮음 (원문에 가까움).
 */
export function compressionFromTime(perCardSec: number): number {
  return Math.min(0.95, Math.max(0.1, 1 - perCardSec / 600));
}

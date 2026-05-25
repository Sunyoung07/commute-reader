// 시간대별 무드 컨텍스트.
// 시안 heureum-theme.jsx HEUREUM_MOODS 단순화 — V1은 라벨만, 카피 자동 전환은 V2.
// SSR-CSR mismatch 회피 위해 client useEffect 안에서만 호출 권장.

export type MoodKind = "morning" | "afternoon" | "evening" | "weekend";

export interface Mood {
  kind: MoodKind;
  /** "출근길이에요 · 오전 8:14" 형식 */
  label: string;
}

/**
 * 주어진 Date(또는 현재) → mood 분류.
 * - 토·일: weekend ("주말이에요 · ...")
 * - 06~11시: morning ("출근길이에요 · ...")
 * - 17~23시: evening ("퇴근길이에요 · ...")
 * - 그 외: afternoon (시간만 표시)
 */
export function moodFromDate(d: Date = new Date()): Mood {
  const hour = d.getHours();
  const day = d.getDay();
  const isWeekend = day === 0 || day === 6;

  const time = formatTime(d);

  if (isWeekend) {
    return { kind: "weekend", label: `주말이에요 · ${time}` };
  }
  if (hour >= 6 && hour < 11) {
    return { kind: "morning", label: `출근길이에요 · ${time}` };
  }
  if (hour >= 17 && hour < 23) {
    return { kind: "evening", label: `퇴근길이에요 · ${time}` };
  }
  return { kind: "afternoon", label: time };
}

function formatTime(d: Date): string {
  const hour = d.getHours();
  const min = d.getMinutes();
  const ampm = hour < 12 ? "오전" : "오후";
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(min).padStart(2, "0");
  return `${ampm} ${h12}:${mm}`;
}

// 자수 포맷터 — "8,400자" / "12.3K자" / "1.2M자".
// 시안의 압축 strip 표시 ("8,400자 → 2,100자").

export function formatChars(n: number): string {
  if (n < 1000) return `${n}자`;
  if (n < 10_000) {
    // 4 digits 그대로 with thousands separator
    return `${n.toLocaleString("ko-KR")}자`;
  }
  if (n < 1_000_000) {
    // 10K~ → "12.3K자"
    const k = (n / 1000).toFixed(n < 100_000 ? 1 : 0);
    return `${k}K자`;
  }
  return `${(n / 1_000_000).toFixed(1)}M자`;
}

/**
 * 원본·요약 자수 → 압축 strip 문자열 ("8,400자 → 2,100자 · 75%↓").
 * 둘 다 양수일 때만 표시. 아니면 null.
 */
export function compressionStrip(
  originalChars: number | null | undefined,
  summaryChars: number,
): string | null {
  if (
    typeof originalChars !== "number" ||
    originalChars <= 0 ||
    summaryChars <= 0
  )
    return null;
  const ratio = Math.min(1, summaryChars / originalChars);
  const pct = Math.round((1 - ratio) * 100);
  return `${formatChars(originalChars)} → ${formatChars(summaryChars)} · ${pct}%↓`;
}

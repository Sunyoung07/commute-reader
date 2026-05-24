// URL → favicon URL 변환 + youtube 판별 (SourceDot 컴포넌트의 데이터 공급원).
// V1 디자인 시안은 6종 SourceDot(notion·slack·카톡 등) 사용하지만 V1 데이터로는 불가.
// 대신 모든 URL의 favicon을 Google s2 API로 가져오는 하이브리드 전략.
// Anchor §7.2 참조.

import { detectContentType } from "@/lib/utils/url";

export type SourceKind = "youtube" | "favicon";

/**
 * URL의 favicon URL을 Google s2 API로 생성.
 * @param size 픽셀 단위. 16/32/64/128 권장.
 */
export function faviconUrl(url: string, size: number = 64): string | null {
  try {
    const host = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${host}&sz=${size}`;
  } catch {
    return null;
  }
}

export function sourceKindFromUrl(url: string): SourceKind {
  return detectContentType(url) === "youtube" ? "youtube" : "favicon";
}

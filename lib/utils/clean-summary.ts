// LLM 요약 본문 후처리 — 인라인 원문 링크 스팸 제거.
// 왜: LLM(특히 gpt-4o-mini)이 같은 원문 URL을 본문에 5~12번 반복 삽입하는 문제.
//     Reader 카드 헤더가 이미 "원문 ↗" 링크를 제공하므로 본문 인라인 링크는 전부 불필요.
// prompt instruction만으로는 모델이 안 지켜서, 코드에서 deterministic하게 정리.

const NAV_TEXT = /원문|자세히|출처|링크|여기|참고|보기|read more|view|source/i;

// degenerate 신호 — 모델이 "4번째 벽을 깨고" 지시·포맷·메타를 출력에 토해낸 흔적.
// 정상 한국어 콘텐츠 요약엔 절대 안 나오는 고정밀 마커. 처음 등장 지점에서 본문을 잘라낸다.
// 배경(v0.14): minLength 강제 + 본문보다 높은 floor → 모델이 prompt echo·환각으로 채우다 발생.
const DEGENERATE_MARKERS = [
  '{"summary_markdown',
  '"summary_markdown"',
  "summary_markdown\":",
  "JSON 형식으로",
  "답변을 JSON",
  "JSON 형태로",
  "여기에 본문 요약",
  "여기에 요약",
  "마크다운 코드로 작성",
  "About this project",
  '"chapters"',
];

/**
 * summary_markdown에서 인라인 링크·출처 노이즈를 제거한다.
 * - 마크다운 링크 [text](http…): 네비게이션성 텍스트면 통째 삭제, 의미 있는 텍스트면 텍스트만 남김
 * - "원문 보기 / 출처: … / 참고: …"만 남은 줄 삭제
 * - 수평선(---) 잔여·과다 공백 정리
 */
export function cleanSummaryMarkdown(md: string): string {
  let out = md;

  // 0) degenerate garbage 차단 — 첫 마커 등장 지점에서 절단(앞의 정상 요약은 살림).
  let cut = -1;
  for (const marker of DEGENERATE_MARKERS) {
    const idx = out.indexOf(marker);
    if (idx >= 0 && (cut === -1 || idx < cut)) cut = idx;
  }
  if (cut >= 0) out = out.slice(0, cut);

  // 1) 마크다운 링크 처리
  out = out.replace(
    /\[([^\]]*)\]\((https?:\/\/[^)]*)\)/g,
    (_m, text: string) => (NAV_TEXT.test(text) ? "" : text),
  );

  // 2) 네비게이션성 잔여 라인 제거 ("## 원문 보기", "[출처: …]", "참고: …" 등 텍스트만 남은 것)
  out = out.replace(
    /^[#>\s\-→·*]*\[?\s*(원문\s*(보기|링크)?|자세히\s*보기|출처\s*[:：].*|참고\s*[:：].*)\s*\]?[\s.]*$/gim,
    "",
  );

  // 3) 수평선/구분선 잔여 제거
  out = out.replace(/^\s*[-*_]{3,}\s*$/gm, "");

  // 4) 빈 bullet(→ ·만 남은 줄) 정리
  out = out.replace(/^\s*[→·]\s*$/gm, "");

  // 5) 공백 정리 — 3줄+ 개행 → 2줄, 줄 끝 공백 제거, 앞뒤 trim
  out = out
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return out;
}

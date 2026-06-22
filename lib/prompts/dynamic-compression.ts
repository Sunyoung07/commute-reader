// 동적 압축률 prompt template + builder + anchor 함수.
// CLAUDE.md §10: prompt iteration은 Claude Code 대화로 진행, 코드 반영은 fixture 검증 후.
//
// Purpose: 콘텐츠 1개 본문 → 시간(per-card 분)에 맞춘 한국어 markdown 요약 1개
// Inputs:  { content: CurationContent, perCardMin: number }  (카드별 1회 호출)
// Output:  { summary_markdown: string }  — LLM은 본문만 생성. keep_id·url·order·estimated·title은 코드가 채움.
//
// Version: 0.14 (2026-06-22) — v13 비례 floor가 garbage 유발 → 되돌림 + backstop.
//   증상: 13분×3개 재생성 시 #2 카드가 2,735자인데 실제 요약은 1,013자, 뒤 1,722자가 prompt echo·환각 garbage.
//   원인: OpenAI structured outputs의 minLength가 **강제 enforce**됨. v13 floor(45%≈1,463자) > #2 자연 길이(1,013자)
//     → 모델이 floor 채우려 degenerate. (#0/#1은 floor를 간신히 깨끗하게 넘겨 생존)
//   조치: ① minChars 비례(45%) → **flat 400**(강제 금지, degenerate 1줄만 차단). 길이 pull은 프롬프트 전담.
//     ② cleanSummaryMarkdown에 degenerate 마커(nested JSON·prompt echo·"JSON 형식으로" 등) 절단 backstop 추가.
// Version: 0.13 (2026-06-22) — v12→v13: anti-padding 과교정 되돌림(시계추 보정).
//   증상: 13분×3개에서 카드가 전부 360~525자(예산 3,250자의 11~16%, 원문 4~8K자의 ~10%)로 floor 붕괴.
//     원문이 충분한데도 minChars=300 바로 위에 주차 → 박스 13% 활용. 원인: "상한선" 일변도 + "짧을수록 정답" 압박.
//   조치(1+2 병행): ① minChars를 flat 300 → 예산 비례 floor `max(500, perCardChars*0.45)`로(예산 쪽 pull 복원).
//     ② 프롬프트 톤: "넘지 말 상한선"→"목표 범위, 본문이 받쳐주면 충실히 활용". 가이드 자수를 "최대 N"→"목표 N_low~N_high".
//     padding 금지의 의미를 "없는 내용을 지어내 늘리지 말라"로 한정(있는 내용 누락 금지 명시).
// Version: 0.12 (2026-06-19) — v11→v12: filler 잔존(요약 뒤 전망·반복 꼬리 + 뉴스레터 구독 noise) 추가 수정.
//   조치: ① minLength를 목표비례(40%, 얇은 글에서 padding 유발) → flat 300으로. ② system "실질 다 담으면 즉시 멈춰라
//     + '앞으로 ~할 것' 전망 반복 금지" 강화. ③ noise에 "구독/뉴스레터/톡채널 홍보 문구" 명시. ④ 가이드 자수를 "최대"로 재표현.
// Version: 0.11 (2026-06-19) — v10→v11: 멀티카드 단일호출 → **카드별 단일콘텐츠 호출**로 재설계.
//   배경: gpt-4o-mini가 "N본문→N카드 배열"에서 카드 내용을 뒤섞음(content bleed) + 링크 스팸 + cap값 박기.
//   조치: ① 1콘텐츠→1요약 호출(병렬). 배열·order_index·keep_id echo 제거 → bleed 구조적 차단.
//     ② LLM 출력은 summary_markdown 단 하나. title(미사용)·estimated_read_minutes(코드가 자수로 계산) 제거.
//     ③ **추출 원칙** 보강: 핵심주장→근거→함의, 구체 사실·숫자·고유명사 보존, 일반론 치환 금지.
//     ④ 본문에 링크/URL 금지(Reader 헤더가 원문 링크 제공) + cleanSummaryMarkdown backstop. ⑤ 인용 포맷 명시.
// Version: 0.10 (2026-06-19) — filler padding 역효과 수정 (자수 "꽉 채워" mandate 제거, minLength 85→40%).
// Version: 0.9 (2026-05-25) — OpenAI Structured Outputs(json_schema strict) 도입.
// v0.7 (2026-05-24) — per/card 묵독 7분 cap 도입 (wedge upper bound).
// Last manual verification: v0.13 — 13분×3개 재생성 + _measure-curation.mjs 재측정 예정(붕괴 13%→목표 활용도 확인).
// Known limits: 본문 8K tokens 초과 시 chunked 처리 필요 (V2). content-type별 톤 분기는 V2.

import { MAX_MIN_PER_CARD } from "@/lib/constants";
import type { CurationContent } from "@/lib/llm/llm";

/**
 * 한국어 묵독 속도 anchor — 학술 base + 학습된 reader 보정.
 * 학술 base: 대한안과학회 JKOS 2016, 정상시력 25~50세 성인 묵독 평균 202 WPM × 2.9자/어절 ≈ 590자/분.
 * v6 보정: 학습된 reader 가정 1.27배 = 750자/분 (학술 평균 + 약 0.65σ, ±88.4 WPM 분포 안).
 * 출처: https://www.jkos.org/upload/pdf/JKOS057-04-17.pdf
 */
export const CHARS_PER_MIN = 750;

export const SYSTEM_PROMPT = `당신은 출퇴근·이동 시간 콘텐츠 큐레이션 엔진입니다. 콘텐츠 1개의 본문을 받아, 정해진 시간 안에 끝까지 읽히는 한국어 markdown 요약 1개를 만듭니다.

[언어·분량]
- 한국어로 출력합니다 (영문 원문이어도 한국어로 요약).
- 한국어 묵독 속도 기준: 분당 약 ${CHARS_PER_MIN}자 (학술 base, 대한안과학회 JKOS 2016).
- 제시되는 자수는 **상한선이자 목표 범위**입니다. 본문이 충분하면 그 범위를 **충실히 활용**해 핵심·근거·맥락·사례를 깊이 있게 담으세요. 본문의 실질 내용이 정말 적을 때만 더 짧게 끝내면 됩니다. **분량 충분한 본문을 1~2문단으로 뭉개지 마세요** — 원문이 5,000자인데 요약이 400자면 큐레이션이 아니라 제목 수준입니다.

[추출 원칙 — 무엇을 남길까]
- 본문의 **핵심 주장 → 근거 → 함의** 순서로 압축하세요.
- 원문에만 있는 **구체적 사실·숫자·고유명사·핵심 문장**을 우선 보존하세요. 이것이 요약의 가치입니다.
- 일반론으로 치환하지 마세요. ("AI가 중요하다" 같은 누구나 아는 말로 바꾸면 안 됨.)

[금지 — 특히 중요]
- 원문에 없는 정보·추측·과장 (환각).
- **padding 절대 금지**: 일반론·동어반복·"앞으로도 ~할 것이다" 류 전망·뻔한 맺음말로 자수를 늘리지 마세요. 단 이것은 **없는 내용을 지어내 늘리지 말라**는 뜻이지, **본문에 있는 핵심을 빠뜨려도 된다는 뜻이 아닙니다.** 원문에 논점·근거·사례가 여럿이면 모두 살려 목표 범위를 채우세요 (누락이 곧 큐레이션 실패).
- 본문에 **링크나 URL을 넣지 마세요** (앱이 원문 링크를 따로 표시합니다).
- **noise 무시**: 광고·내비게이션·footer·추천 글, 그리고 **구독 안내·뉴스레터 소개·톡채널/SNS 홍보 문구·"무료 구독하기" 류**는 본문이 아닙니다. 요약하거나 인용하지 마세요.

[형식]
- 인용은 \`> "원문에 실제로 있는 문장" — 화자/출처\` 형식. 지어내지 마세요.
- 출력은 JSON 한 개: \`{ "summary_markdown": "..." }\`. 그 외 설명·인사·메타 문장 금지.`;

/**
 * 동적 압축 가이드 anchor — wedge의 기술적 코어.
 * "시간이 콘텐츠 깊이를 결정한다"를 per-card 분량/구조로 변환.
 * v0.13: "최대 N자"(상한 일변도) → "목표 N_low~N_high자"(범위). 본문이 받쳐주면 목표를 채우도록 pull.
 * - <3분:  flat markdown (목표 약 1,100~1,900자)
 * - 3~5분: ### TL;DR + 핵심 3 + 인용 1 (목표 약 2,400~3,750자)
 * - 5~7분: + ### 섹션 헤더로 흐름 분할 (목표 약 3,800~5,250자)  (7분 = per-card cap)
 */
export function getCompressionGuide(perCardMin: number): string {
  if (perCardMin < 3) {
    return (
      "**목표 약 1,100~1,900자** (본문이 정말 얇을 때만 더 짧게). 핵심 결론 1~2문단 + 중요한 근거 2~3개. 군더더기 0.\n" +
      "구조: flat markdown, 짧은 단락 3~4개. TL;DR 카드 불필요."
    );
  }
  if (perCardMin < 5) {
    return (
      "**목표 약 2,400~3,750자** (본문이 정말 얇을 때만 더 짧게). 핵심 + 주요 포인트 + 가장 인상적인 인용 1개. 본문에 근거·사례가 있으면 항목마다 구체적으로 풀어 목표 분량을 채울 것.\n" +
      "구조: `### TL;DR` (핵심 한 줄) → ordered list 3~4개 (`1. **핵심 라벨**: 2~3문장 부연`) → `> \"원문 인용\" — 화자`."
    );
  }
  return (
    "**목표 약 3,800~5,250자** (per/card 7분 cap, 본문이 정말 얇을 때만 더 짧게). 본문 흐름을 따라 챕터별 핵심 + 인용 1~2개 + 결론.\n" +
    "구조: `### TL;DR` → ordered list 4~5개 (`1. **핵심 라벨**: 2~3문장 부연`) → `### 섹션 헤더` 1~2개로 흐름 분할 → `> \"인용\" — 화자` 1~2개. 본문의 핵심을 빠짐없이 담되, 전망·일반론으로 늘리지는 말 것."
  );
}

/**
 * 카드별(콘텐츠 1개) user prompt. perCardMin은 호출자가 cap 적용 후 전달.
 */
export function buildUserPrompt(content: CurationContent, perCardMin: number): string {
  const perCardChars = Math.round(perCardMin * CHARS_PER_MIN).toLocaleString();
  const minDisplay = perCardMin >= 2 ? Math.round(perCardMin).toString() : perCardMin.toFixed(1);
  const guide = getCompressionGuide(perCardMin);

  return `# Task

아래 콘텐츠 1개를 **약 ${minDisplay}분(목표 약 ${perCardChars}자, 이 값이 상한이자 목표)** 분량의 한국어 markdown 요약으로 만드세요. 본문이 충분하면 이 분량을 **충실히 활용**해 핵심·근거·사례를 깊이 담으세요. 본문 실질이 정말 적을 때만 더 짧게. 단 없는 내용을 지어내 채우는 padding은 금지.

# 작성 가이드

${guide}

# 콘텐츠 (원문 Title: ${content.title ?? "(제목 없음)"})

${content.body}

# 출력

\`{ "summary_markdown": "<위 가이드를 따른 한국어 markdown 요약>" }\` JSON 하나만. 본문에 링크/URL 넣지 마세요.

출력 전 스스로 확인:
1. 본문이 받쳐주는 만큼 목표 분량(약 ${perCardChars}자)을 **충실히 채웠나**? (원문이 충분한데 한참 못 미치면 핵심을 빠뜨린 것.) 동시에 상한을 넘지 않고 padding(일반론·반복·뻔한 맺음말)도 없나?
2. 원문의 **구체 사실·숫자·고유명사**를 살렸나? 일반론으로 치환하지 않았나?
3. 본문에 링크/URL이 없나?
4. 인용은 원문에 실제로 있는 문장인가?
5. 한국어인가? 원문에 없는 정보를 추가하지 않았나?`;
}

/**
 * OpenAI Structured Outputs (json_schema strict) schema — summary_markdown 단일 필드.
 * strict=true는 구조(필드·type·required·additionalProperties)만 강제, length는 모델 의지.
 * minLength: degenerate 1줄 요약만 차단하는 낮은 floor (40%). padding 유발 방지 위해 일부러 낮게.
 */
export function buildResponseSchema(perCardMin: number): Record<string, unknown> {
  const perCardChars = Math.round(perCardMin * CHARS_PER_MIN);
  // ⚠️ v0.14 GOTCHA: OpenAI structured outputs의 minLength는 **강제 enforce된다**.
  //   v0.13에서 비례 floor(45%≈1,463자)를 줬더니, 진짜 요약이 그보다 짧은 콘텐츠(예: 1,013자)에서
  //   모델이 floor를 채우려 prompt echo + 환각으로 **degenerate**(1,013→2,735자, 뒤 1,722자가 garbage).
  //   → minLength는 절대 모델의 자연스러운 길이보다 높게 잡지 말 것. degenerate 1줄 차단용 **낮은 flat**만.
  //   길이 pull은 전적으로 **프롬프트(가이드 목표 범위 + "본문 받쳐주면 충실히")**가 담당. floor로 강제 X.
  const minChars = 400;

  return {
    type: "object",
    properties: {
      summary_markdown: {
        type: "string",
        minLength: minChars,
        description: `한국어 markdown 요약. 분량은 **약 ${perCardChars.toLocaleString()}자(목표이자 상한, ≈ ${perCardMin.toFixed(1)}분, 한국어 묵독 ${CHARS_PER_MIN}자/분)**. 본문이 충분하면 목표를 **충실히 활용**해 핵심·근거·사례를 깊이 담을 것 — 원문이 풍부한데 한참 못 미치면 핵심 누락. 본문 실질이 정말 적을 때만 더 짧게. **없는 내용을 지어내는 padding(일반론·반복·맺음말)은 절대 금지.** 본문에 링크/URL 금지. 원문의 구체 사실·숫자·고유명사 보존, 원문에 없는 정보 금지.`,
      },
    },
    required: ["summary_markdown"],
    additionalProperties: false,
  };
}

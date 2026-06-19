// 동적 압축률 prompt template + builder + anchor 함수.
// CLAUDE.md §10: prompt iteration은 Claude Code 대화로 진행, 코드 반영은 fixture 검증 후.
//
// Purpose: 시간 박스 X분 + 콘텐츠 N개 본문 → 압축률 분배 요약 N개
// Inputs:  { contents: CurationContent[], time_box_minutes: number }
// Output:  { items: CurationItemResult[] } — keep_id / url / title / summary_markdown / estimated_read_minutes / order_index
// Version: 0.9 (2026-05-25) — v8→v9: OpenAI Structured Outputs (json_schema strict) 도입.
//   smoke test 1차에서 GPT-4o가 자수 anchor 75% 이상 follow 실패 (20분×3개에서 합산 1,901자 = 13%).
//   원인: GPT-4o의 instruction-follow가 자수 지시문에 약함 + estimated_read_minutes를 cap값(7)으로 무성의 박음.
//   조치: response_format을 json_object→json_schema strict로 전환 + summary_markdown에 minLength 박음.
//     strict mode는 length keyword를 enforce하진 않지만 GPT-4o의 schema-follow weight가 높아 자수 align↑.
//     또한 strict=true가 schema 구조(필드명·type·required·additionalProperties) 전부 강제 →
//     estimated_read_minutes 무성의 박는 패턴도 description 강조로 보정.
// Version: 0.8 (2026-05-25) — v7→v8: 각 구간에 markdown 출력 구조 안내 추가.
//   reader 카드의 prose-heureum이 blockquote(좌측 tang bar)/ol li::marker(tang)/h3 강조를 자동 매핑하므로,
//   prompt가 markdown 문법으로 구조화하면 즉시 시각화. 분량 anchor·CHARS_PER_MIN은 변경 없음.
//   - <3분: flat (TL;DR 카드 불필요)
//   - 3~5분: ### TL;DR + 핵심 3 (1./2./3.) + > 인용 1개
//   - 5~7분: + ### 섹션 헤더로 흐름 분할
// v0.7 (2026-05-24) — v6→v7: per/card 묵독 7분 cap 도입 (wedge upper bound). getCompressionGuide 3구간 단순화.
// Last manual verification: v0.9는 smoke test 직후 측정 스크립트(`scripts/_measure-curation.mjs`)로 즉시 검증.
// Known limits: 본문 8K tokens 초과 시 chunked 처리 필요 (V2). OPENAI_MAX_TOKENS 16384는 v7 cap 후 max 5 cards × 5,250자 = 26,250자에 충분.

import { MAX_MIN_PER_CARD } from "@/lib/constants";
import type { CurationContent } from "@/lib/llm/llm";

/**
 * 한국어 묵독 속도 anchor — 학술 base + 학습된 reader 보정.
 * 학술 base: 대한안과학회 JKOS 2016, 정상시력 25~50세 성인 묵독 평균 202 WPM × 2.9자/어절 ≈ 590자/분.
 * v6 보정: 학습된 reader (디자이너 + CS 복수전공) 가정으로 1.27배 = 750자/분 (학술 평균 + 약 0.65σ).
 * 학술 표준편차 ±88.4 WPM 분포 안. 750자/분 ≈ 259 WPM.
 * iPad 환경 측정이라 모바일 보정은 추가 적용하지 않음.
 * 출처: https://www.jkos.org/upload/pdf/JKOS057-04-17.pdf
 */
const CHARS_PER_MIN = 750;

export const SYSTEM_PROMPT = `당신은 출퇴근·이동 시간 콘텐츠 큐레이션 엔진입니다.

[원칙]
- 사용자가 지정한 시간 박스를 절대 넘기지 마세요. 모든 요약을 그 시간 안에 끝까지 다 읽을 수 있어야 합니다.
- 한국어 묵독 속도 기준: **분당 약 ${CHARS_PER_MIN}자** (학술 base, 대한안과학회 JKOS 2016). 시간 박스의 **95% 이상을 꽉 채워** 활용하되 초과는 절대 금지.
- 출력은 한국어로 합니다 (영문 원문이어도 한국어로 요약).
- 모든 요약에 원문 URL을 lock-in 합니다 (생략 금지).
- 원문에 없는 정보를 절대 추가하지 마세요 (환각 금지). 추측·일반론·과장도 금지.
- 광고, navigation, footer, 추천 글 같은 noise는 무시하세요.
- 짧으면 짧은 대로 정확한 게 낫지만, 시간이 충분히 주어지면 본문의 결·인용·맥락을 살려 깊이 있게 요약하세요. 의미 없는 채움말은 금지.

[출력 형식]
JSON 한 개. schema는 user message에 명시됩니다. JSON 외 다른 설명·인사·메타 문장 금지.`;

/**
 * 동적 압축 가이드 anchor 함수 — wedge의 기술적 코어.
 * "시간이 콘텐츠 깊이를 결정한다" mental model을 user prompt에 한 줄로 주입.
 * v0.8: 각 구간에 markdown 출력 구조 안내 추가 — reader prose-heureum이 자동 시각화.
 *
 * - <3분/콘텐츠: flat markdown (약 900~1,900자)
 * - 3~5분/콘텐츠: ### TL;DR + 핵심 3 + 인용 1 (약 2,200~3,750자)
 * - 5~7분/콘텐츠: + ### 섹션 헤더로 흐름 분할 (약 3,750~5,250자)
 *
 * 7분 이상 구간은 buildUserPrompt의 cap으로 도달 불가.
 */
export function getCompressionGuide(
  timeBoxMin: number,
  count: number
): string {
  const minPerContent = Math.min(
    timeBoxMin / Math.max(1, count),
    MAX_MIN_PER_CARD
  );
  if (minPerContent < 3) {
    return (
      "**약 900~1,900자 분량**. 핵심 결론 1~2문단 + 가장 중요한 근거 1~2개. 군더더기 0.\n" +
      "구조: flat markdown. 짧은 단락 2~3개. TL;DR 카드 불필요."
    );
  }
  if (minPerContent < 5) {
    return (
      "**약 2,200~3,750자 분량**. 핵심 + 챕터별 주요 포인트 1~2문단. 가장 인상적인 인용 1개.\n" +
      "구조: 다음 markdown 문법으로 출력 — `### TL;DR` (핵심 한 줄) + ordered list 3개 (`1. **핵심 라벨**: 부연` 형식) + `> \"가장 인상적인 한 문장\"` blockquote 인용."
    );
  }
  return (
    "**약 3,750~5,250자 분량**. 챕터별 핵심 + 인용 1~2개 + 결론. 본문 흐름을 따라가세요. (per/card 7분 cap)\n" +
    "구조: `### TL;DR` + ordered list 3~5개 (`1. **핵심 라벨**: 부연`) + `### 섹션 헤더` 1~2개로 흐름 분할 + `> 인용` 1~2개. 모든 구조는 markdown 문법 그대로."
  );
}

export function buildUserPrompt(input: {
  contents: CurationContent[];
  time_box_minutes: number;
}): string {
  const totalMin = input.time_box_minutes;
  const count = input.contents.length;
  // v0.7: per/card 7분 cap — wedge upper bound (사용자가 "원문 읽지" 판단하는 지점 회피)
  const perCardMinRaw = totalMin / Math.max(1, count);
  const perCardMinFloat = Math.min(perCardMinRaw, MAX_MIN_PER_CARD);
  const isCapped = perCardMinRaw > MAX_MIN_PER_CARD;
  const perCardMinDisplay =
    perCardMinFloat >= 2
      ? Math.round(perCardMinFloat).toString()
      : perCardMinFloat.toFixed(1);
  const guide = getCompressionGuide(totalMin, count);
  // cap 적용 시 effective total은 perCardMin × count (박스 일부만 활용)
  const effectiveTotalMin = perCardMinFloat * count;
  const totalChars = Math.round(
    effectiveTotalMin * CHARS_PER_MIN
  ).toLocaleString();
  const perCardChars = Math.round(
    perCardMinFloat * CHARS_PER_MIN
  ).toLocaleString();

  const contentBlocks = input.contents
    .map(
      (c, i) =>
        `## 콘텐츠 ${i + 1}\n` +
        `Keep ID: ${c.keep_id}\n` +
        `URL: ${c.url}\n` +
        `원문 Title: ${c.title ?? "(제목 없음)"}\n\n` +
        `${c.body}`
    )
    .join("\n\n---\n\n");

  const capNotice = isCapped
    ? `\n\n⚠️ 박스(${totalMin}분)에 비해 콘텐츠가 적어, 카드당 ${MAX_MIN_PER_CARD}분 cap을 적용합니다. 합산 약 ${totalChars}자 (박스의 일부만 활용). wedge "속도감 있는 깊이" 우선.`
    : "";

  return `# Task

다음 ${count}개 콘텐츠를 **카드당 ${perCardMinDisplay}분 ≈ 약 ${perCardChars}자 분량으로** 요약하세요 (합산 약 ${totalChars}자, 한국어 묵독 분당 ${CHARS_PER_MIN}자 기준).${capNotice}

estimated_read_minutes 계산법: \`ceil(summary_markdown 자수 / ${CHARS_PER_MIN})\`.

# Compression Guide (이번 호출에 적용)

각 콘텐츠당: ${guide}

# Inputs

${contentBlocks}

# Output Format

아래 schema에 정확히 맞는 JSON 한 개만 출력하세요. JSON 외 설명·인사·메타 문장 절대 금지.

\`\`\`json
{
  "items": [
    {
      "keep_id": "<위 입력의 Keep ID 그대로>",
      "url": "<위 입력의 URL 그대로>",
      "title": "<한국어 제목 (영어면 의역, 없으면 본문에서 생성)>",
      "summary_markdown": "<한국어 markdown 요약, 위 Compression Guide 따름>",
      "estimated_read_minutes": <ceil(summary_markdown 자수 / ${CHARS_PER_MIN}), 정수>,
      "order_index": <0부터 시작>
    }
  ]
}
\`\`\`

검증 체크리스트 (출력 전 스스로 확인):
1. items 배열에 ${count}개 모두 있나?
2. **합산 summary_markdown 자수가 약 ${totalChars}자의 95~100% 범위인가?** (cap 적용 시 박스보다 적을 수 있음, 자수 target이 진짜 기준). schema의 minLength도 절대 하한선이며 위반 시 schema invalid.
3. 각 estimated_read_minutes = ceil(자수/${CHARS_PER_MIN}) 으로 계산했나? (DB integer 강제) — 자수 기반 실측, cap값(${MAX_MIN_PER_CARD}) 무성의 박기 금지.
4. **각 카드 estimated_read_minutes가 ${MAX_MIN_PER_CARD} 이하인가?** (per/card 7분 cap) 합산 ≤ ${totalMin}분.
5. 각 summary_markdown 안에 원문 URL이 lock-in 되어 있나?
6. 한국어로 출력했나?
7. 원문에 없는 정보를 추가하지 않았나?`;
}

/**
 * OpenAI Structured Outputs (json_schema strict) 용 schema builder.
 * v0.9: GPT-4o의 자수 instruction follow 실패 보정.
 *
 * strict=true 모드는 다음을 강제:
 *  - properties 필드명·type·required·additionalProperties=false (구조 일치)
 *  - JSON.parse 보장 (refusal/truncation 외엔 schema 형태 보장)
 *
 * 다음은 strict=true도 enforce 안 함 (모델 의지 + schema-follow weight에 의존):
 *  - minLength / maxLength / minimum / maximum
 *  → 그래도 schema에 박으면 GPT-4o가 description+keyword를 함께 보고 self-align 시도.
 *
 * minLength 계산: per-card 분량 × CHARS_PER_MIN × 0.85 (안전마진 15%).
 * 실제 target은 95~100%지만 schema 하한은 85%로 보수적 — false-positive 차단.
 */
export function buildResponseSchema(input: {
  contents: CurationContent[];
  time_box_minutes: number;
}): Record<string, unknown> {
  const count = input.contents.length;
  const perCardMinRaw = input.time_box_minutes / Math.max(1, count);
  const perCardMinFloat = Math.min(perCardMinRaw, MAX_MIN_PER_CARD);
  const perCardChars = Math.round(perCardMinFloat * CHARS_PER_MIN);
  const minChars = Math.max(300, Math.round(perCardChars * 0.85));

  return {
    type: "object",
    properties: {
      items: {
        type: "array",
        description: `각 입력 콘텐츠당 카드 1개. 총 ${count}개. 입력 순서 그대로 출력.`,
        items: {
          type: "object",
          properties: {
            keep_id: {
              type: "string",
              description: "입력 콘텐츠의 Keep ID 그대로 (변경·생성 금지)",
            },
            url: {
              type: "string",
              description: "입력 콘텐츠의 URL 그대로 (변경·생성 금지)",
            },
            title: {
              type: "string",
              description: "한국어 제목. 영문 원문이면 의역, 없으면 본문에서 생성.",
            },
            summary_markdown: {
              type: "string",
              minLength: minChars,
              description: `한국어 markdown 요약. **자수 강제**: 카드당 약 ${perCardChars.toLocaleString()}자 (≈ ${perCardMinFloat.toFixed(1)}분 분량, 한국어 묵독 ${CHARS_PER_MIN}자/분 기준). 절대 하한 ${minChars.toLocaleString()}자 (= 85%), target 95~100%. 부족하면 본문 흐름 따라 더 깊이 있게 요약하세요. Compression Guide markdown 구조 준수, 원문 URL lock-in 필수, 원문에 없는 정보 금지.`,
            },
            estimated_read_minutes: {
              type: "integer",
              description: `**반드시 자수 기반 계산**: ceil(summary_markdown 문자열 길이 / ${CHARS_PER_MIN}). cap값(${MAX_MIN_PER_CARD}) 무성의 박기 금지. 최대 ${MAX_MIN_PER_CARD}.`,
            },
            order_index: {
              type: "integer",
              description: "0부터 시작하는 카드 순서 (입력 콘텐츠 순서대로 0,1,2,...)",
            },
          },
          required: [
            "keep_id",
            "url",
            "title",
            "summary_markdown",
            "estimated_read_minutes",
            "order_index",
          ],
          additionalProperties: false,
        },
      },
    },
    required: ["items"],
    additionalProperties: false,
  };
}

// 동적 압축률 prompt template + builder + anchor 함수.
// CLAUDE.md §10: prompt iteration은 Claude Code 대화로 진행, 코드 반영은 fixture 검증 후.
//
// Purpose: 시간 박스 X분 + 콘텐츠 N개 본문 → 압축률 분배 요약 N개
// Inputs:  { contents: CurationContent[], time_box_minutes: number }
// Output:  { items: CurationItemResult[] } — keep_id / url / title / summary_markdown / estimated_read_minutes / order_index
// Version: 0.1 (2026-05-22) — 초안, fixture 검증 미수행 (module-4 Step 2에서 진행)
// Last manual verification: 미수행
// Known limits: 본문 8K tokens 초과 시 chunked 처리 필요 (V2)

import type { CurationContent } from "@/lib/llm/claude";

export const SYSTEM_PROMPT = `당신은 출퇴근·이동 시간 콘텐츠 큐레이션 엔진입니다.

[원칙]
- 사용자가 지정한 시간 박스를 절대 넘기지 마세요. 모든 요약을 그 시간 안에 끝까지 다 읽을 수 있어야 합니다.
- 출력은 한국어로 합니다 (영문 원문이어도 한국어로 요약).
- 모든 요약에 원문 URL을 lock-in 합니다 (생략 금지).
- 원문에 없는 정보를 절대 추가하지 마세요 (환각 금지). 추측·일반론·과장도 금지.
- 광고, navigation, footer, 추천 글 같은 noise는 무시하세요.
- 한 문장도 의미 없는 채움말로 늘리지 마세요. 짧으면 짧은 대로 정확한 게 낫습니다.

[출력 형식]
JSON 한 개. schema는 user message에 명시됩니다. JSON 외 다른 설명·인사·메타 문장 금지.`;

/**
 * 동적 압축 가이드 anchor 함수 — wedge의 기술적 코어.
 * "시간이 콘텐츠 깊이를 결정한다" mental model을 user prompt에 한 줄로 주입.
 *
 * - <3분/콘텐츠: 핵심 1줄
 * - 3~7분/콘텐츠: 챕터별 핵심
 * - 7~15분/콘텐츠: 챕터별 + 인용
 * - >=15분/콘텐츠: 원문 가까운 깊이
 */
export function getCompressionGuide(
  timeBoxMin: number,
  count: number
): string {
  const minPerContent = timeBoxMin / Math.max(1, count);
  if (minPerContent < 3) {
    return "핵심 결론 1줄 + 가장 중요한 근거 1개만. 군더더기 0.";
  }
  if (minPerContent < 7) {
    return "핵심 + 챕터별 주요 포인트 1~2문단. 인용은 생략 가능.";
  }
  if (minPerContent < 15) {
    return "챕터별 핵심 + 가장 인상적인 인용 1개 + 결론.";
  }
  return "원문 분량의 60~80%, 흐름·논리 구조 유지. 단 광고·navigation은 제거.";
}

export function buildUserPrompt(input: {
  contents: CurationContent[];
  time_box_minutes: number;
}): string {
  const totalMin = input.time_box_minutes;
  const count = input.contents.length;
  const perCardMin = Math.max(1, Math.floor(totalMin / Math.max(1, count)));
  const guide = getCompressionGuide(totalMin, count);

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

  return `# Task

다음 ${count}개 콘텐츠를 **총 ${totalMin}분 안에 다 읽을 수 있도록** 압축률을 분배해 요약하세요. 각 카드 평균 ${perCardMin}분 안팎 (본문 정보 밀도에 따라 ±20% 조정 가능).

# Compression Guide (이번 호출에 적용)

각 콘텐츠당: **${guide}**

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
      "estimated_read_minutes": <이 카드 읽는 데 걸릴 분, 정수>,
      "order_index": <0부터 시작>
    }
  ]
}
\`\`\`

검증 체크리스트 (출력 전 스스로 확인):
1. items 배열에 ${count}개 모두 있나?
2. 각 estimated_read_minutes 합산이 ${totalMin} 이하인가?
3. 각 summary_markdown 안에 원문 URL이 lock-in 되어 있나?
4. 한국어로 출력했나?
5. 원문에 없는 정보를 추가하지 않았나?`;
}

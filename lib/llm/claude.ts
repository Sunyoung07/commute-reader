// Anthropic Claude API 클라이언트 + Mock 모드.
// CLAUDE.md §10 정책: MOCK_LLM=true면 mockResponse 즉시 반환, false면 실제 API 호출.
// 배포 직전(module-6)에 ANTHROPIC_API_KEY 채우고 MOCK_LLM 해제.
// Design Ref: §11.1 — 단일 Anthropic SDK 클라이언트.

import Anthropic from "@anthropic-ai/sdk";
import {
  CLAUDE_MAX_TOKENS,
  CLAUDE_MODEL_DEFAULT,
  FETCHER_TIMEOUT_MS,
} from "@/lib/constants";
import { AppError } from "@/lib/errors";
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
} from "@/lib/prompts/dynamic-compression";

export type CurationContent = {
  keep_id: string;
  url: string;
  title: string | null;
  body: string; // Jina / YouTube로 추출한 본문
};

export type CurationItemResult = {
  keep_id: string;
  url: string;
  title: string;
  summary_markdown: string;
  estimated_read_minutes: number;
  order_index: number;
};

export type CurationLLMInput = {
  contents: CurationContent[];
  time_box_minutes: number;
};

export type CurationLLMOutput = {
  items: CurationItemResult[];
};

const isMockMode = () => process.env.MOCK_LLM === "true";

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new AppError(
        "INTERNAL_ERROR",
        "ANTHROPIC_API_KEY가 설정되지 않았어요. MOCK_LLM=true로 사용하거나 키를 .env.local에 추가하세요."
      );
    }
    _client = new Anthropic({ apiKey, timeout: FETCHER_TIMEOUT_MS.claude });
  }
  return _client;
}

/**
 * 큐레이션 요약 호출.
 * MOCK_LLM=true → mockResponse, false → 실제 API.
 */
export async function callCurationLLM(
  input: CurationLLMInput
): Promise<CurationLLMOutput> {
  if (isMockMode()) {
    return mockResponse(input);
  }
  return realApiCall(input);
}

// ============================================================
// Real API call (module-6 배포 직전 smoke test에서 활성화)
// ============================================================

async function realApiCall(
  input: CurationLLMInput
): Promise<CurationLLMOutput> {
  const client = getClient();
  const userPrompt = buildUserPrompt(input);

  const response = await client.messages.create({
    model: CLAUDE_MODEL_DEFAULT,
    max_tokens: CLAUDE_MAX_TOKENS,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  // 응답에서 JSON block 추출
  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new AppError("EXTERNAL_API_ERROR", "LLM 응답에 텍스트가 없어요.");
  }
  const text = textBlock.text;
  const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ?? text.match(/(\{[\s\S]*\})/);
  if (!jsonMatch) {
    throw new AppError(
      "EXTERNAL_API_ERROR",
      "LLM 응답에서 JSON을 찾을 수 없어요."
    );
  }
  try {
    const parsed = JSON.parse(jsonMatch[1]);
    return { items: parsed.items ?? [] };
  } catch {
    throw new AppError("EXTERNAL_API_ERROR", "LLM 응답 JSON 파싱 실패");
  }
}

// ============================================================
// Mock response (Level B) — 시간 박스에 따라 길이 변별
// ============================================================

function mockResponse(input: CurationLLMInput): CurationLLMOutput {
  const totalMin = input.time_box_minutes;
  const count = input.contents.length || 1;
  const perCard = Math.max(1, Math.floor(totalMin / count));
  const length: "short" | "medium" | "long" =
    perCard < 3 ? "short" : perCard < 10 ? "medium" : "long";

  const items: CurationItemResult[] = input.contents.map((c, i) => {
    const fallbackTitle = (() => {
      try {
        return new URL(c.url).hostname.replace(/^www\./, "");
      } catch {
        return "콘텐츠";
      }
    })();
    const title = c.title ?? fallbackTitle;

    return {
      keep_id: c.keep_id,
      url: c.url,
      title,
      summary_markdown: renderMockSummary(length, title, c.url),
      estimated_read_minutes: perCard,
      order_index: i,
    };
  });

  return { items };
}

function renderMockSummary(
  length: "short" | "medium" | "long",
  title: string,
  url: string
): string {
  const sourceLine = `> 원문: [${title}](${url})`;

  if (length === "short") {
    return [
      `**핵심 한 줄**: ${title} — 5분 안에 읽을 수 있는 짧은 mock 요약입니다.`,
      ``,
      sourceLine,
      ``,
      `_실제 큐레이션 결과는 배포 후 표시됩니다._`,
    ].join("\n");
  }

  if (length === "medium") {
    return [
      `## ${title}`,
      ``,
      `### 핵심`,
      ``,
      `- 포인트 1: 시간 박스(15분 안팎)에 맞춰 중간 길이로 압축된 mock 요약입니다.`,
      `- 포인트 2: 챕터별 주요 포인트가 1~2문단으로 정리됩니다.`,
      `- 포인트 3: 시간 박스가 짧으면 더 짧게, 길면 더 길게 자동 조정됩니다.`,
      ``,
      `### 결론`,
      ``,
      `이것은 medium 길이의 mock 응답입니다. UI/DB 흐름 검증용으로 사용됩니다.`,
      ``,
      sourceLine,
    ].join("\n");
  }

  // long
  return [
    `## ${title}`,
    ``,
    `### 챕터 1 — 도입`,
    ``,
    `시간 박스가 충분히 길 때(30분 이상) 표시되는 mock 요약입니다. 챕터별 핵심 + 인용 + 결론 구조를 가지며, 실제 Claude 응답에 가장 가까운 형태입니다.`,
    ``,
    `> "원문 인용은 실제 큐레이션에서 표시됩니다."`,
    ``,
    `### 챕터 2 — 본문`,
    ``,
    `이 영역은 본문의 핵심 논리를 따라가는 부분입니다. 실제 콘텐츠가 입력되면 LLM이 챕터별 흐름을 따라 압축합니다.`,
    ``,
    `- 세부 포인트 1`,
    `- 세부 포인트 2`,
    `- 세부 포인트 3`,
    ``,
    `### 챕터 3 — 결론`,
    ``,
    `결론은 콘텐츠의 마지막 주장 또는 함의입니다. mock 응답에서는 placeholder만 노출됩니다.`,
    ``,
    sourceLine,
  ].join("\n");
}

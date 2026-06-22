// OpenAI LLM 클라이언트 + Mock 모드. 카드별(콘텐츠 1개) 병렬 호출.
// CLAUDE.md §10: MOCK_LLM=true면 mockResponse, false면 실제 API.
// 2026-05-25: Anthropic → OpenAI 전환.
// 2026-06-19 (v0.11): 멀티카드 단일호출 → 카드별 병렬호출. content bleed 차단 + 속도(병렬).
//   LLM은 summary_markdown만 생성. keep_id·url·order_index는 코드가, estimated_read_minutes는 route가 자수로 계산.

import OpenAI from "openai";
import {
  OPENAI_MAX_TOKENS,
  OPENAI_MODEL_DEFAULT,
  FETCHER_TIMEOUT_MS,
  MAX_MIN_PER_CARD,
} from "@/lib/constants";
import { AppError } from "@/lib/errors";
import {
  SYSTEM_PROMPT,
  buildUserPrompt,
  buildResponseSchema,
} from "@/lib/prompts/dynamic-compression";

export type CurationContent = {
  keep_id: string;
  url: string;
  title: string | null;
  body: string; // Jina / YouTube로 추출한 본문
};

// LLM 호출 결과 (카드 1개). estimated_read_minutes는 route가 cleaned 자수로 계산하므로 여기 없음.
export type CurationItemResult = {
  keep_id: string;
  url: string;
  summary_markdown: string;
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

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!_client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new AppError(
        "INTERNAL_ERROR",
        "OPENAI_API_KEY가 설정되지 않았어요. MOCK_LLM=true로 사용하거나 키를 .env.local에 추가하세요."
      );
    }
    // maxRetries 1: timeout마다 재시도해 대기시간 3배 부풀던 문제 방지 (transient만 1회 보정).
    _client = new OpenAI({
      apiKey,
      timeout: FETCHER_TIMEOUT_MS.openai,
      maxRetries: 1,
    });
  }
  return _client;
}

// per-card 분: 박스/갯수, 단 7분 cap.
function perCardMinutes(input: CurationLLMInput): number {
  const count = input.contents.length || 1;
  return Math.min(input.time_box_minutes / count, MAX_MIN_PER_CARD);
}

/**
 * 큐레이션 요약. 카드별 병렬 호출 — 콘텐츠 1개당 1회.
 * 한 카드가 실패해도 나머지는 살림 (전부 실패 시 items=[] → route가 처리).
 */
export async function callCurationLLM(
  input: CurationLLMInput
): Promise<CurationLLMOutput> {
  const perCardMin = perCardMinutes(input);

  if (isMockMode()) {
    return mockResponse(input, perCardMin);
  }

  const client = getClient(); // 키 없으면 AppError 즉시 surface
  const results = await Promise.all(
    input.contents.map((content, i) =>
      callSingleCard(client, content, perCardMin, i).catch((e) => {
        console.warn(
          `[llm] 카드 생성 실패 (keep ${content.keep_id}):`,
          e instanceof Error ? e.message : e
        );
        return null;
      })
    )
  );

  return {
    items: results.filter((r): r is CurationItemResult => r !== null),
  };
}

// ============================================================
// Real API — 카드 1개
// ============================================================

async function callSingleCard(
  client: OpenAI,
  content: CurationContent,
  perCardMin: number,
  index: number
): Promise<CurationItemResult> {
  const userPrompt = buildUserPrompt(content, perCardMin);
  const schema = buildResponseSchema(perCardMin);

  const response = await client.chat.completions.create({
    model: OPENAI_MODEL_DEFAULT,
    max_completion_tokens: OPENAI_MAX_TOKENS,
    response_format: {
      type: "json_schema",
      json_schema: { name: "curation_card", strict: true, schema },
    },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
  });

  const choice = response.choices[0];
  if (choice?.message?.refusal) {
    throw new AppError(
      "EXTERNAL_API_ERROR",
      `LLM이 응답을 거부했어요: ${choice.message.refusal}`
    );
  }
  const text = choice?.message?.content;
  if (!text) {
    throw new AppError("EXTERNAL_API_ERROR", "LLM 응답에 텍스트가 없어요.");
  }

  let parsed: { summary_markdown?: unknown };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new AppError("EXTERNAL_API_ERROR", "LLM 응답 JSON 파싱 실패");
  }
  const summary = parsed.summary_markdown;
  if (typeof summary !== "string" || !summary.trim()) {
    throw new AppError("EXTERNAL_API_ERROR", "summary_markdown이 비어 있어요.");
  }

  return {
    keep_id: content.keep_id,
    url: content.url,
    summary_markdown: summary,
    order_index: index,
  };
}

// ============================================================
// Mock response (Level B) — per-card 분에 따라 길이 변별
// ============================================================

function mockResponse(
  input: CurationLLMInput,
  perCardMin: number
): CurationLLMOutput {
  const length: "short" | "medium" | "long" =
    perCardMin < 3 ? "short" : perCardMin < 5 ? "medium" : "long";

  const items: CurationItemResult[] = input.contents.map((c, i) => {
    const title =
      c.title ??
      (() => {
        try {
          return new URL(c.url).hostname.replace(/^www\./, "");
        } catch {
          return "콘텐츠";
        }
      })();
    return {
      keep_id: c.keep_id,
      url: c.url,
      summary_markdown: renderMockSummary(length, title),
      order_index: i,
    };
  });

  return { items };
}

function renderMockSummary(
  length: "short" | "medium" | "long",
  title: string
): string {
  if (length === "short") {
    return `**핵심 한 줄**: ${title} — 5분 안에 읽을 수 있는 짧은 mock 요약입니다.\n\n_실제 큐레이션 결과는 배포 후 표시됩니다._`;
  }
  if (length === "medium") {
    return [
      `### TL;DR`,
      `${title} — 중간 길이 mock 요약.`,
      ``,
      `1. **포인트 1**: 시간 박스에 맞춰 압축된 mock 요약입니다.`,
      `2. **포인트 2**: 챕터별 주요 포인트가 정리됩니다.`,
      `3. **포인트 3**: 시간이 길면 더 길게 자동 조정됩니다.`,
      ``,
      `> "이것은 medium 길이의 mock 응답입니다." — mock`,
    ].join("\n");
  }
  return [
    `### TL;DR`,
    `${title} — 긴 mock 요약 (30분 이상).`,
    ``,
    `1. **도입**: 챕터별 핵심 + 인용 + 결론 구조의 mock입니다.`,
    `2. **본문**: 실제 콘텐츠가 들어오면 LLM이 챕터 흐름을 따라 압축합니다.`,
    `3. **결론**: 콘텐츠의 마지막 주장 또는 함의.`,
    ``,
    `### 섹션 예시`,
    `이 영역은 본문의 핵심 논리를 따라가는 mock 텍스트입니다.`,
    ``,
    `> "원문 인용은 실제 큐레이션에서 표시됩니다." — mock`,
  ].join("\n");
}

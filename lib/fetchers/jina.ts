// Jina AI Reader 어댑터 — URL을 markdown 본문으로 추출.
// Endpoint: https://r.jina.ai/{URL}
// Design Ref: §6.2 — 5s timeout + 1회 retry + normalized error.

import { AppError } from "@/lib/errors";
import { FETCHER_TIMEOUT_MS } from "@/lib/constants";

const JINA_BASE = "https://r.jina.ai/";

export type JinaResult = {
  title: string | null;
  content: string;
};

async function fetchJinaOnce(url: string): Promise<JinaResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCHER_TIMEOUT_MS.jina);
  try {
    const res = await fetch(JINA_BASE + url, {
      signal: controller.signal,
      headers: { Accept: "text/plain" },
    });
    if (!res.ok) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        `Jina Reader 실패: HTTP ${res.status}`
      );
    }
    const content = await res.text();
    const titleMatch = content.match(/^Title:\s*(.+)$/m);
    const title = titleMatch?.[1]?.trim() ?? null;
    return { title, content };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * URL에서 markdown 본문 + title 추출. 실패 시 AppError throw.
 * Timeout 시 1회 재시도.
 */
export async function fetchJinaReader(url: string): Promise<JinaResult> {
  try {
    return await fetchJinaOnce(url);
  } catch (e) {
    const isAbort = e instanceof DOMException && e.name === "AbortError";
    if (isAbort) {
      try {
        return await fetchJinaOnce(url);
      } catch {
        throw new AppError(
          "EXTERNAL_API_TIMEOUT",
          "본문 추출이 시간 안에 응답하지 않았어요. 잠시 후 다시 시도해주세요."
        );
      }
    }
    if (e instanceof AppError) throw e;
    throw new AppError(
      "EXTERNAL_API_ERROR",
      "본문 추출 중 오류가 발생했어요."
    );
  }
}

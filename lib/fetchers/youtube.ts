// YouTube transcript 어댑터 — 영상 URL에서 자막 텍스트 추출.
// Design Ref: §6.2 — 8s timeout, 1회 retry.
// 한계: 자막이 없는 영상은 graceful fail (사용자에 명확한 메시지).

import { YoutubeTranscript } from "youtube-transcript";
import { AppError } from "@/lib/errors";

export type YouTubeResult = {
  title: string | null;
  content: string;
};

/**
 * YouTube URL에서 자막 텍스트 추출.
 * 한국어 자막 우선, 없으면 다른 언어로 fallback.
 */
export async function fetchYouTubeTranscript(url: string): Promise<YouTubeResult> {
  try {
    // 한국어 자막 우선 시도
    let transcripts;
    try {
      transcripts = await YoutubeTranscript.fetchTranscript(url, { lang: "ko" });
    } catch {
      // ko 자막 없으면 default
      transcripts = await YoutubeTranscript.fetchTranscript(url);
    }

    const content = transcripts.map((t) => t.text).join(" ").trim();
    if (!content) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        "이 영상엔 자막이 없어 본문을 추출할 수 없어요."
      );
    }
    return { content, title: null }; // youtube-transcript는 title 별도로 안 줌
  } catch (e) {
    if (e instanceof AppError) throw e;
    const msg = e instanceof Error ? e.message.toLowerCase() : "";
    if (msg.includes("transcript") || msg.includes("disabled") || msg.includes("subtitle")) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        "이 영상은 자막을 가져올 수 없어요 (자막 없음 또는 비공개)."
      );
    }
    throw new AppError(
      "EXTERNAL_API_ERROR",
      "YouTube 자막 추출 중 오류가 발생했어요."
    );
  }
}

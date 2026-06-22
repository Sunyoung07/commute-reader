// /api/curate — 큐레이션 orchestration. FIFO N개 keep → 본문 추출 → LLM → curation_items INSERT.
// Plan SC: FR-04, FR-05.
// Design Ref: §4.2 POST /api/curate internal sequence (1~6단계).

import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { listQueuedKeeps } from "@/lib/db/queries/keeps";
import { insertCuration } from "@/lib/db/queries/curations";
import { insertCurationItems } from "@/lib/db/queries/curation-items";
import {
  findSavedRoute,
  touchSavedRoute,
} from "@/lib/db/queries/saved-routes";
import { upsertSavedStation } from "@/lib/db/queries/saved-stations";
import { fetchJinaReader } from "@/lib/fetchers/jina";
import { fetchYouTubeTranscript } from "@/lib/fetchers/youtube";
import { callCurationLLM, type CurationContent } from "@/lib/llm/llm";
import { cleanSummaryMarkdown } from "@/lib/utils/clean-summary";
import { CHARS_PER_MIN } from "@/lib/prompts/dynamic-compression";
import {
  CURATION_MAX_CONTENT_COUNT,
  CURATION_MAX_TIME_BOX,
  CURATION_MIN_CONTENT_COUNT,
  CURATION_MIN_TIME_BOX,
  MAX_MIN_PER_CARD,
} from "@/lib/constants";
import { AppError, isAppError } from "@/lib/errors";

const Schema = z.object({
  time_box_minutes: z
    .number()
    .int()
    .min(CURATION_MIN_TIME_BOX)
    .max(CURATION_MAX_TIME_BOX),
  content_count: z
    .number()
    .int()
    .min(CURATION_MIN_CONTENT_COUNT)
    .max(CURATION_MAX_CONTENT_COUNT),
  mode: z.enum(["route", "manual"]),
  route_id: z.string().uuid().nullable().optional(),
});

const BODY_CLIP_CHARS = 8000;

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw new AppError("UNAUTHORIZED", "로그인이 필요해요.");
    }

    const body = await request.json().catch(() => ({}));
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "잘못된 입력이에요."
      );
    }
    const { time_box_minutes, content_count, mode } = parsed.data;
    const routeId = parsed.data.route_id ?? null;

    if (mode === "route" && !routeId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "route 모드에는 route_id가 필요해요."
      );
    }

    // route_id 본인 소유 검증 (RLS도 막아주지만 명시 체크)
    if (routeId) {
      const route = await findSavedRoute(routeId, user.id);
      if (!route) {
        throw new AppError("VALIDATION_ERROR", "유효하지 않은 경로예요.");
      }
    }

    // queued keeps FIFO N개
    const allKeeps = await listQueuedKeeps(user.id);
    const targetKeeps = allKeeps.slice(0, content_count);
    if (targetKeeps.length === 0) {
      throw new AppError(
        "EMPTY_QUEUE",
        "큐에 콘텐츠가 없어요. 먼저 Keep에 URL을 추가하세요."
      );
    }

    // 본문 추출 (병렬). 실패는 큐에 그대로 남기고 (status='queued' 유지)
    // 이번 큐레이션에서만 skip. 사용자가 /keep에서 직접 처리 가능.
    type ExtractResult =
      | { ok: true; content: CurationContent }
      | { ok: false; url: string; reason: string };
    const contentsResults: ExtractResult[] = await Promise.all(
      targetKeeps.map(async (k): Promise<ExtractResult> => {
        try {
          const result =
            k.content_type === "youtube"
              ? await fetchYouTubeTranscript(k.url)
              : await fetchJinaReader(k.url);
          return {
            ok: true,
            content: {
              keep_id: k.id,
              url: k.url,
              title: k.title ?? result.title,
              body: result.content.slice(0, BODY_CLIP_CHARS),
            },
          };
        } catch (err) {
          const reason = err instanceof Error ? err.message : "알 수 없는 오류";
          console.warn(`[curate] keep ${k.id} (${k.url}) 본문 추출 실패: ${reason}`);
          return { ok: false, url: k.url, reason };
        }
      })
    );

    const validContents = contentsResults
      .filter((r): r is Extract<ExtractResult, { ok: true }> => r.ok)
      .map((r) => r.content);
    const failedItems = contentsResults
      .filter((r): r is Extract<ExtractResult, { ok: false }> => !r.ok)
      .map((r) => ({ url: r.url, reason: r.reason }));

    // 원본 본문 자수 — curation_items.original_chars로 저장 (압축 strip 시각화용)
    const keepIdToBodyChars = new Map<string, number>(
      validContents.map((c) => [c.keep_id, c.body.length]),
    );

    if (validContents.length === 0) {
      throw new AppError(
        "EMPTY_QUEUE",
        "선택된 콘텐츠 본문 추출에 모두 실패했어요. 다른 URL로 다시 시도해주세요.",
        { details: { failed: failedItems } }
      );
    }

    // LLM 호출 — MOCK_LLM=true면 즉시 mock, 아니면 실제 API
    const llmResult = await callCurationLLM({
      contents: validContents,
      time_box_minutes,
    });

    if (llmResult.items.length === 0) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        "LLM이 빈 응답을 돌려줬어요. 다시 시도해주세요."
      );
    }

    // curation INSERT
    const curation = await insertCuration({
      user_id: user.id,
      time_box_minutes,
      content_count: llmResult.items.length,
      mode,
      route_id: routeId,
    });

    // curation_items INSERT
    await insertCurationItems(
      llmResult.items.map((item, i) => {
        // 인라인 원문 링크 스팸 제거 (Reader 헤더가 원문 링크 제공). LLM이 prompt 무시하고 반복 삽입하는 것 deterministic 정리.
        const summary = cleanSummaryMarkdown(item.summary_markdown);
        // estimated_read_minutes는 LLM(무성의 cap값 박기)이 아니라 정리된 자수로 코드가 계산. 7분 cap.
        const estimated = Math.min(
          MAX_MIN_PER_CARD,
          Math.max(1, Math.ceil(summary.length / CHARS_PER_MIN))
        );
        return {
          curation_id: curation.id,
          keep_id: item.keep_id,
          summary_markdown: summary,
          estimated_read_minutes: estimated,
          order_index: item.order_index ?? i,
          original_chars: keepIdToBodyChars.get(item.keep_id) ?? null,
        };
      })
    );

    // 사용한 즐겨찾기 경로 touch
    if (routeId) {
      await touchSavedRoute(routeId, user.id).catch(() => {});
    }

    // saved_stations 자동 upsert (v1.12) — chip UI 백엔드.
    // migration 0003 미적용 시(테이블 없음) console.warn만 — 큐레이션 결과엔 영향 X.
    const originCoord = (body as { originCoord?: { lat: number; lng: number; address: string } })?.originCoord;
    const destCoord = (body as { destCoord?: { lat: number; lng: number; address: string } })?.destCoord;
    if (originCoord?.address) {
      upsertSavedStation({
        user_id: user.id,
        station_name: originCoord.address,
        lat: originCoord.lat,
        lng: originCoord.lng,
      }).catch((err) =>
        console.warn(
          "[curate] saved_stations upsert origin 실패 (migration 0003 미적용일 수 있음):",
          err instanceof Error ? err.message : err,
        ),
      );
    }
    if (destCoord?.address) {
      upsertSavedStation({
        user_id: user.id,
        station_name: destCoord.address,
        lat: destCoord.lat,
        lng: destCoord.lng,
      }).catch((err) =>
        console.warn(
          "[curate] saved_stations upsert destination 실패 (migration 0003 미적용일 수 있음):",
          err instanceof Error ? err.message : err,
        ),
      );
    }

    return NextResponse.json(
      {
        data: {
          id: curation.id,
          item_count: llmResult.items.length,
          requested_count: targetKeeps.length,
          failed_count: failedItems.length,
          failed_urls: failedItems.map((f) => f.url),
        },
      },
      { status: 201 }
    );
  } catch (e) {
    if (isAppError(e)) {
      return NextResponse.json(e.toJSON(), { status: e.status });
    }
    console.error("[/api/curate]", e);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "큐레이션 생성 중 오류가 발생했어요.",
        },
      },
      { status: 500 }
    );
  }
}

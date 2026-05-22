// /api/curate — 큐레이션 orchestration. FIFO N개 keep → 본문 추출 → LLM → curation_items INSERT.
// Plan SC: FR-04, FR-05.
// Design Ref: §4.2 POST /api/curate internal sequence (1~6단계).

import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import {
  listQueuedKeeps,
  updateKeepStatus,
} from "@/lib/db/queries/keeps";
import { insertCuration } from "@/lib/db/queries/curations";
import { insertCurationItems } from "@/lib/db/queries/curation-items";
import {
  findSavedRoute,
  touchSavedRoute,
} from "@/lib/db/queries/saved-routes";
import { fetchJinaReader } from "@/lib/fetchers/jina";
import { fetchYouTubeTranscript } from "@/lib/fetchers/youtube";
import { callCurationLLM, type CurationContent } from "@/lib/llm/claude";
import {
  CURATION_MAX_CONTENT_COUNT,
  CURATION_MAX_TIME_BOX,
  CURATION_MIN_CONTENT_COUNT,
  CURATION_MIN_TIME_BOX,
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
      throw new AppError("UNAUTHORIZED", "로그인이 필요합니다.");
    }

    const body = await request.json().catch(() => ({}));
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "잘못된 입력입니다."
      );
    }
    const { time_box_minutes, content_count, mode } = parsed.data;
    const routeId = parsed.data.route_id ?? null;

    if (mode === "route" && !routeId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "route 모드에는 route_id가 필요합니다."
      );
    }

    // route_id 본인 소유 검증 (RLS도 막아주지만 명시 체크)
    if (routeId) {
      const route = await findSavedRoute(routeId, user.id);
      if (!route) {
        throw new AppError("VALIDATION_ERROR", "유효하지 않은 경로입니다.");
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

    // 본문 추출 (병렬). 실패는 status='failed'로 마킹 후 제외.
    const contentsResults = await Promise.all(
      targetKeeps.map(async (k): Promise<CurationContent | null> => {
        try {
          const result =
            k.content_type === "youtube"
              ? await fetchYouTubeTranscript(k.url)
              : await fetchJinaReader(k.url);
          return {
            keep_id: k.id,
            url: k.url,
            title: k.title ?? result.title,
            body: result.content.slice(0, BODY_CLIP_CHARS),
          };
        } catch (err) {
          console.warn(`[curate] keep ${k.id} 본문 추출 실패:`, err);
          await updateKeepStatus(k.id, user.id, "failed").catch(() => {});
          return null;
        }
      })
    );

    const validContents = contentsResults.filter(
      (c): c is CurationContent => c !== null
    );
    if (validContents.length === 0) {
      throw new AppError(
        "EMPTY_QUEUE",
        "선택된 콘텐츠 본문 추출에 모두 실패했어요. 다른 URL로 다시 시도해주세요."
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
      llmResult.items.map((item, i) => ({
        curation_id: curation.id,
        keep_id: item.keep_id,
        summary_markdown: item.summary_markdown,
        estimated_read_minutes: item.estimated_read_minutes,
        order_index: item.order_index ?? i,
      }))
    );

    // 사용한 즐겨찾기 경로 touch
    if (routeId) {
      await touchSavedRoute(routeId, user.id).catch(() => {});
    }

    return NextResponse.json(
      {
        data: {
          id: curation.id,
          item_count: llmResult.items.length,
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

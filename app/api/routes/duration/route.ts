// /api/routes/duration — 카카오맵 주소 검색 + 대중교통 시간 추정.
// Design Ref: §4.2 POST /api/routes/duration.

import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import {
  getRouteDuration,
  getRouteFromCoords,
} from "@/lib/fetchers/kakao-map";
import { AppError, isAppError } from "@/lib/errors";

const CoordSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  address: z.string(),
});

// 두 입력 형태 지원:
// 1) 좌표 직접 (자동완성으로 이미 좌표 받은 경우 — 권장)
// 2) 주소 string (직접 입력 fallback)
const Schema = z
  .object({
    origin: z.string().optional(),
    destination: z.string().optional(),
    originCoord: CoordSchema.optional(),
    destCoord: CoordSchema.optional(),
  })
  .refine(
    (v) =>
      (v.originCoord && v.destCoord) || (v.origin && v.destination),
    {
      message: "출발지·도착지 (좌표 또는 주소)를 모두 입력하세요.",
    },
  );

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
    // 디버그: 어떤 body가 오는지 확인 (V2에서 제거)
    console.log("[routes/duration] body:", JSON.stringify(body));
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      console.warn(
        "[routes/duration] validation fail:",
        issue?.path,
        issue?.message,
        "body:",
        JSON.stringify(body),
      );
      throw new AppError(
        "VALIDATION_ERROR",
        issue?.message ?? "잘못된 입력입니다."
      );
    }

    // 좌표 있으면 우선 사용 (자동완성 경로). 없으면 주소 검색.
    const result =
      parsed.data.originCoord && parsed.data.destCoord
        ? await getRouteFromCoords(
            parsed.data.originCoord,
            parsed.data.destCoord,
          )
        : await getRouteDuration(
            parsed.data.origin!,
            parsed.data.destination!,
          );
    return NextResponse.json({ data: result });
  } catch (e) {
    if (isAppError(e)) {
      return NextResponse.json(e.toJSON(), { status: e.status });
    }
    console.error("[/api/routes/duration]", e);
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "예상치 못한 오류가 발생했습니다.",
        },
      },
      { status: 500 }
    );
  }
}

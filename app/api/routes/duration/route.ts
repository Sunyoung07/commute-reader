// /api/routes/duration — 카카오맵 주소 검색 + 대중교통 시간 추정.
// Design Ref: §4.2 POST /api/routes/duration.

import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { getRouteDuration } from "@/lib/fetchers/kakao-map";
import { AppError, isAppError } from "@/lib/errors";

const Schema = z.object({
  origin: z.string().min(1, "출발지를 입력하세요."),
  destination: z.string().min(1, "도착지를 입력하세요."),
});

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

    const result = await getRouteDuration(
      parsed.data.origin,
      parsed.data.destination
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

// /api/places/search — 자동완성용 키워드 검색 (최대 10개).

import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { searchPlaces } from "@/lib/fetchers/kakao-map";
import { AppError, isAppError } from "@/lib/errors";

const Schema = z.object({
  q: z.string().min(1).max(100),
  // 카카오 category_group_code (예: "SW8" = 지하철역). V1.12: 역 한정 검색용.
  categoryGroupCode: z.string().max(8).optional(),
});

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
      throw new AppError("VALIDATION_ERROR", "검색어가 필요해요.");
    }

    const places = await searchPlaces(
      parsed.data.q,
      10,
      parsed.data.categoryGroupCode,
    );
    return NextResponse.json({ data: places });
  } catch (e) {
    if (isAppError(e)) {
      return NextResponse.json(e.toJSON(), { status: e.status });
    }
    console.error("[/api/places/search]", e);
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "검색 중 오류가 났어요." } },
      { status: 500 }
    );
  }
}

// /api/keep — POST(추가) / GET(목록).
// Plan SC: FR-02, FR-09.
// Design Ref: §4.2 POST /api/keep + §3.4 Keep 한도 정책.

import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import {
  countQueued,
  findQueuedByUrl,
  insertKeep,
  listQueuedKeeps,
} from "@/lib/db/queries/keeps";
import { detectContentType, isValidHttpUrl } from "@/lib/utils/url";
import { fetchTitle } from "@/lib/fetchers/og-title";
import {
  KEEP_QUEUE_HARD_LIMIT,
  KEEP_QUEUE_SOFT_WARN,
} from "@/lib/constants";
import { AppError, isAppError } from "@/lib/errors";

const KeepInputSchema = z.object({
  url: z
    .string()
    .min(1, "URL을 입력하세요.")
    .refine(isValidHttpUrl, { message: "http(s)로 시작하는 유효한 URL이어야 합니다." }),
});

// CORS — 크롬 확장(chrome-extension://) + own origin만 허용. credentials 함께.
function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  const isExt = origin.startsWith("chrome-extension://");
  const isOwn =
    origin === "https://commute-reader.vercel.app" ||
    origin === "http://localhost:3001";
  const allow = isExt || isOwn ? origin : "";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function withCors(response: NextResponse, request: Request): NextResponse {
  const headers = corsHeaders(request);
  for (const [k, v] of Object.entries(headers)) {
    response.headers.set(k, v);
  }
  return response;
}

function errorResponse(e: unknown, request: Request): NextResponse {
  if (isAppError(e)) {
    return withCors(
      NextResponse.json(e.toJSON(), { status: e.status }),
      request
    );
  }
  console.error("[/api/keep]", e);
  return withCors(
    NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message: "예상치 못한 오류가 발생했습니다.",
        },
      },
      { status: 500 }
    ),
    request
  );
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(request),
  });
}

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
    const parsed = KeepInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "잘못된 입력입니다."
      );
    }

    const url = parsed.data.url;

    // 큐 한도 우선 체크 — 메시지가 더 절박
    const count = await countQueued(user.id);
    if (count >= KEEP_QUEUE_HARD_LIMIT) {
      throw new AppError(
        "KEEP_LIMIT_REACHED",
        "큐가 가득 찼습니다. 지금 큐레이션을 시작해 소화한 후 다시 추가하세요.",
        { suggestion: "start_curation" }
      );
    }

    // 중복 URL 체크 — queued 상태에 같은 URL이 있으면 차단. archived/skipped는 다시 추가 허용.
    const existing = await findQueuedByUrl(user.id, url);
    if (existing) {
      throw new AppError(
        "DUPLICATE_KEEP",
        "이미 큐에 저장된 콘텐츠예요."
      );
    }

    // og:title / oEmbed fetch — 실패 시 null fallback (KeepList가 hostname으로 대체).
    const title = await fetchTitle(url);

    const keep = await insertKeep({
      user_id: user.id,
      url,
      content_type: detectContentType(url),
      title,
    });

    const newCount = count + 1;
    const softWarning = newCount >= KEEP_QUEUE_SOFT_WARN;

    return withCors(
      NextResponse.json(
        {
          data: keep,
          softWarning,
          count: newCount,
          hardLimit: KEEP_QUEUE_HARD_LIMIT,
        },
        { status: softWarning ? 200 : 201 }
      ),
      request
    );
  } catch (e) {
    return errorResponse(e, request);
  }
}

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      throw new AppError("UNAUTHORIZED", "로그인이 필요합니다.");
    }
    const data = await listQueuedKeeps(user.id);
    return withCors(NextResponse.json({ data }), request);
  } catch (e) {
    return errorResponse(e, request);
  }
}

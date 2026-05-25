"use server";

// /curate Server Actions — 즐겨찾기 저장 / 삭제.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import {
  deleteSavedRoute,
  insertSavedRoute,
} from "@/lib/db/queries/saved-routes";

const SaveSchema = z.object({
  label: z.string().max(30).nullable().optional(),
  origin_address: z.string().min(1),
  origin_lat: z.number(),
  origin_lng: z.number(),
  destination_address: z.string().min(1),
  destination_lat: z.number(),
  destination_lng: z.number(),
});

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function saveRouteAction(
  input: z.infer<typeof SaveSchema>
): Promise<ActionResult> {
  const parsed = SaveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "잘못된 입력이에요.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "로그인이 필요해요." };

  try {
    await insertSavedRoute({
      user_id: user.id,
      label: parsed.data.label ?? null,
      origin_address: parsed.data.origin_address,
      origin_lat: parsed.data.origin_lat,
      origin_lng: parsed.data.origin_lng,
      destination_address: parsed.data.destination_address,
      destination_lat: parsed.data.destination_lat,
      destination_lng: parsed.data.destination_lng,
    });
    revalidatePath("/curate");
    return { ok: true };
  } catch (e) {
    console.error("[saveRouteAction]", e);
    return { ok: false, error: "경로 저장 중 오류가 났어요." };
  }
}

export async function deleteSavedRouteAction(
  routeId: string
): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(routeId).success) {
    return { ok: false, error: "잘못된 ID예요." };
  }
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "로그인이 필요해요." };

  try {
    await deleteSavedRoute(routeId, user.id);
    revalidatePath("/curate");
    return { ok: true };
  } catch (e) {
    console.error("[deleteSavedRouteAction]", e);
    return { ok: false, error: "경로 삭제 중 오류가 났어요." };
  }
}

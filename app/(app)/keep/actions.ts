"use server";

// /keep 페이지의 Server Actions.
// Plan SC: FR-02 (큐 관리).

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { updateKeepStatus } from "@/lib/db/queries/keeps";

const IdSchema = z.string().uuid("잘못된 ID예요.");

export type ActionResult = { ok: true } | { ok: false; error: string };

/**
 * 큐에서 keep 제거. soft delete (status='skipped').
 * row는 DB에 남으므로 통계·복구 가능. archived와 구분 — archived는 "다 읽음".
 */
export async function removeKeepAction(keepId: string): Promise<ActionResult> {
  const parsed = IdSchema.safeParse(keepId);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "잘못된 ID예요." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, error: "로그인이 필요해요." };
  }

  try {
    await updateKeepStatus(parsed.data, user.id, "skipped");
    revalidatePath("/keep");
    return { ok: true };
  } catch (e) {
    console.error("[removeKeepAction]", e);
    return { ok: false, error: "삭제 중 오류가 발생했어요." };
  }
}

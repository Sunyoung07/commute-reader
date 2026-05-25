"use server";

// Reader Server Actions — 다 읽음 / 스킵 마킹.
// read → keeps.status='archived', skipped → keeps.status='skipped'.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/db/supabase";
import { updateItemReadStatus } from "@/lib/db/queries/curation-items";
import { updateKeepStatus } from "@/lib/db/queries/keeps";
import type { KeepStatus } from "@/lib/db/types";

const Schema = z.object({
  item_id: z.string().uuid(),
  keep_id: z.string().uuid(),
  status: z.enum(["read", "skipped"]),
});

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function markItemReadAction(
  input: z.infer<typeof Schema>
): Promise<ActionResult> {
  const parsed = Schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "잘못된 입력이에요." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "로그인이 필요해요." };

  try {
    await updateItemReadStatus(parsed.data.item_id, parsed.data.status);
    const keepStatus: KeepStatus =
      parsed.data.status === "read" ? "archived" : "skipped";
    await updateKeepStatus(parsed.data.keep_id, user.id, keepStatus);
    revalidatePath(`/reader/${parsed.data.item_id}`, "page");
    revalidatePath("/reader", "layout");
    revalidatePath("/keep");
    return { ok: true };
  } catch (e) {
    console.error("[markItemReadAction]", e);
    return { ok: false, error: "마킹 중 오류가 발생했어요." };
  }
}

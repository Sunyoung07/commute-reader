// curation_items 테이블 쿼리.

import { createSupabaseServerClient } from "@/lib/db/supabase";
import type { CurationItemRow, ReadStatus } from "@/lib/db/types";

export type CurationItemWithKeep = CurationItemRow & {
  keep_url: string;
  keep_content_type: "text" | "youtube";
  keep_title: string | null;
};

export async function insertCurationItems(
  items: Array<{
    curation_id: string;
    keep_id: string;
    summary_markdown: string;
    estimated_read_minutes: number;
    order_index: number;
    /** 원본 본문 자수 (압축 strip 시각화용) */
    original_chars?: number | null;
  }>
): Promise<CurationItemRow[]> {
  if (items.length === 0) return [];
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("curation_items")
    .insert(items)
    .select();
  if (error) throw error;
  return (data ?? []) as CurationItemRow[];
}

/**
 * curation_id에 속한 item 목록 + 관련 keep url·content_type을 join.
 */
export async function listCurationItems(
  curationId: string
): Promise<CurationItemWithKeep[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("curation_items")
    .select("*, keeps!inner(url, content_type, title)")
    .eq("curation_id", curationId)
    .order("order_index", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as unknown as Array<
    CurationItemRow & {
      keeps: {
        url: string;
        content_type: "text" | "youtube";
        title: string | null;
      };
    }
  >).map((row) => ({
    ...row,
    keep_url: row.keeps.url,
    keep_content_type: row.keeps.content_type,
    keep_title: row.keeps.title,
  }));
}

export async function updateItemReadStatus(
  itemId: string,
  status: ReadStatus
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("curation_items")
    .update({ read_status: status })
    .eq("id", itemId);
  if (error) throw error;
}

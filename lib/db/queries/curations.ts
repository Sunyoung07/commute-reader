// curations 테이블 쿼리.

import { createSupabaseServerClient } from "@/lib/db/supabase";
import type { CurationMode, CurationRow } from "@/lib/db/types";

export async function insertCuration(input: {
  user_id: string;
  time_box_minutes: number;
  content_count: number;
  mode: CurationMode;
  route_id: string | null;
}): Promise<CurationRow> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("curations")
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data as CurationRow;
}

export async function findCuration(
  id: string,
  userId: string
): Promise<CurationRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("curations")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as CurationRow | null) ?? null;
}

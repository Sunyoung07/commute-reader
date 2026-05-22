// keeps 테이블 query 모듈.
// Design Ref: §11.1 — `lib/db/queries/{entity}.ts` 패턴.
// 각 함수가 자체 supabase server client 생성 (cookies cached이므로 비용 낮음).

import { createSupabaseServerClient } from "@/lib/db/supabase";
import type { ContentType, KeepRow, KeepStatus } from "@/lib/db/types";

export async function listQueuedKeeps(userId: string): Promise<KeepRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("keeps")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "queued")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as KeepRow[];
}

/**
 * 큐에 동일 URL이 이미 있는지 조회. archived/skipped는 제외 — 다시 추가 허용.
 */
export async function findQueuedByUrl(
  userId: string,
  url: string
): Promise<KeepRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("keeps")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "queued")
    .eq("url", url)
    .maybeSingle();
  if (error) throw error;
  return (data as KeepRow | null) ?? null;
}

export async function countQueued(userId: string): Promise<number> {
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("keeps")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "queued");
  if (error) throw error;
  return count ?? 0;
}

export async function insertKeep(input: {
  user_id: string;
  url: string;
  content_type: ContentType;
  title: string | null;
}): Promise<KeepRow> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("keeps")
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data as KeepRow;
}

export async function updateKeepStatus(
  id: string,
  userId: string,
  status: KeepStatus
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("keeps")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

// saved_routes 테이블 쿼리 — 즐겨찾기 경로.

import { createSupabaseServerClient } from "@/lib/db/supabase";
import type { SavedRouteRow } from "@/lib/db/types";

export async function listSavedRoutes(userId: string): Promise<SavedRouteRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("saved_routes")
    .select("*")
    .eq("user_id", userId)
    .order("last_used_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as SavedRouteRow[];
}

export async function insertSavedRoute(input: {
  user_id: string;
  label: string | null;
  origin_address: string;
  origin_lat: number;
  origin_lng: number;
  destination_address: string;
  destination_lat: number;
  destination_lng: number;
}): Promise<SavedRouteRow> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("saved_routes")
    .insert(input)
    .select()
    .single();
  if (error) throw error;
  return data as SavedRouteRow;
}

export async function touchSavedRoute(id: string, userId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("saved_routes")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function deleteSavedRoute(id: string, userId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("saved_routes")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

export async function findSavedRoute(
  id: string,
  userId: string
): Promise<SavedRouteRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("saved_routes")
    .select("*")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return (data as SavedRouteRow | null) ?? null;
}

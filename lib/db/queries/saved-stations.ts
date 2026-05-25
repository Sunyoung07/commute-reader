// saved_stations 테이블 query — 자주 가는 역 chip UI 백엔드.
// migration: supabase/migrations/0003_saved_stations.sql
// 자동 upsert: 큐레이션 실행 시 origin/destination 둘 다 use_count++ + last_used_at = now()
// 표시: /curate 진입 시 ORDER BY last_used_at DESC LIMIT 5

import { createSupabaseServerClient } from "@/lib/db/supabase";
import type { SavedStationRow } from "@/lib/db/types";

export async function listSavedStations(
  userId: string,
  limit = 5,
): Promise<SavedStationRow[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("saved_stations")
    .select("*")
    .eq("user_id", userId)
    .order("last_used_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as SavedStationRow[];
}

/**
 * 역 upsert — 같은 (user_id, station_name) 있으면 use_count++ + last_used_at 갱신,
 * 없으면 신규. RLS로 user_id 자동 격리.
 */
export async function upsertSavedStation(input: {
  user_id: string;
  station_name: string;
  lat: number;
  lng: number;
}): Promise<void> {
  const supabase = await createSupabaseServerClient();
  // 1) 기존 row 조회
  const { data: existing } = await supabase
    .from("saved_stations")
    .select("id, use_count")
    .eq("user_id", input.user_id)
    .eq("station_name", input.station_name)
    .maybeSingle();

  if (existing) {
    // 사용 카운트++ + last_used 갱신 (lat/lng는 변하지 않는 전제)
    const { error } = await supabase
      .from("saved_stations")
      .update({
        use_count: (existing.use_count ?? 0) + 1,
        last_used_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("saved_stations").insert({
      user_id: input.user_id,
      station_name: input.station_name,
      lat: input.lat,
      lng: input.lng,
    });
    if (error) throw error;
  }
}

export async function deleteSavedStation(
  id: string,
  userId: string,
): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("saved_stations")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);
  if (error) throw error;
}

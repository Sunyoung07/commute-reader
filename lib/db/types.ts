// 도메인 타입 — Supabase 5 테이블과 1:1 매핑.
// Design Ref: §3.1 — Entity Definition.

export type ContentType = "text" | "youtube";
export type KeepStatus = "queued" | "archived" | "skipped" | "failed";
export type CurationMode = "route" | "manual";
export type ReadStatus = "unread" | "read" | "skipped";

export interface UserRow {
  id: string;
  nickname: string;
  created_at: string;
}

export interface SavedRouteRow {
  id: string;
  user_id: string;
  label: string | null;
  origin_address: string;
  origin_lat: number;
  origin_lng: number;
  destination_address: string;
  destination_lat: number;
  destination_lng: number;
  last_used_at: string | null;
  created_at: string;
}

export interface KeepRow {
  id: string;
  user_id: string;
  url: string;
  content_type: ContentType;
  title: string | null;
  status: KeepStatus;
  created_at: string;
  updated_at: string;
}

export interface CurationRow {
  id: string;
  user_id: string;
  time_box_minutes: number;
  content_count: number;
  mode: CurationMode;
  route_id: string | null;
  created_at: string;
}

export interface SavedStationRow {
  id: string;
  user_id: string;
  station_name: string;
  lat: number;
  lng: number;
  use_count: number;
  last_used_at: string;
  created_at: string;
}

export interface CurationItemRow {
  id: string;
  curation_id: string;
  keep_id: string;
  summary_markdown: string;
  estimated_read_minutes: number;
  read_status: ReadStatus;
  order_index: number;
  created_at: string;
  /** 큐레이션 시점 원본 본문 자수 (Jina markdown 또는 YouTube transcript). null = 마이그레이션 전 데이터 */
  original_chars: number | null;
}

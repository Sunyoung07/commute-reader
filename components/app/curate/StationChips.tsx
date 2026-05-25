"use client";

// 자주 가는 역 chip 1줄 — 큐레이션 실행 시 자동 누적된 saved_stations 최근 5개.
// 클릭 로직: 빈 input에 자동 채움 (origin 비어있으면 origin, origin 있고 dest 비어있으면 dest).
// v1.12 도입. 시안의 preset 칩 톤(부분) 차용.

import type { SavedStationRow } from "@/lib/db/types";

interface StationChipsProps {
  stations: SavedStationRow[];
  /** 클릭 시 호출. 부모는 빈 input에 자동 채움 + 좌표 set */
  onPick: (station: SavedStationRow) => void;
  /** chip 표시 max 개수 (default 5) */
  limit?: number;
}

export function StationChips({
  stations,
  onPick,
  limit = 5,
}: StationChipsProps) {
  if (!stations || stations.length === 0) return null;

  const visible = stations.slice(0, limit);

  return (
    <div className="space-y-1.5">
      <div className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
        자주 가는 역
      </div>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onPick(s)}
            className="inline-flex items-center gap-1 rounded-full bg-accent-bg-soft px-3 py-1 text-meta font-semibold text-accent-fg transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-fg"
          >
            <span
              className="h-1.5 w-1.5 rounded-full bg-accent-fg"
              aria-hidden
            />
            {shortenStationName(s.station_name)}
          </button>
        ))}
      </div>
      <div className="text-caption text-text-muted">
        탭하면 빈 칸(출발 → 도착)에 차례로 채워져요.
      </div>
    </div>
  );
}

/**
 * "강남역 2호선 (서울 강남구 강남대로 396)" → "강남역 2호선" (괄호 이후 자름)
 * chip 공간 효율.
 */
function shortenStationName(full: string): string {
  const idx = full.indexOf("(");
  if (idx === -1) return full;
  return full.slice(0, idx).trim();
}

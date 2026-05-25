"use client";

// 진행도 + 남은 시간 표시 (상단 sticky).
// Heureum: Track + mm:ss 카운트다운 (시안 14:23 형식).
// Plan SC: FR-06 (진행도·남은 시간 = 완결감 트리거).

import { useEffect, useState } from "react";
import { Track } from "@/components/app/heureum/Track";

interface ReaderProgressProps {
  total: number;
  done: number;
  remainingMinutes: number;
}

export function ReaderProgress({
  total,
  done,
  remainingMinutes,
}: ReaderProgressProps) {
  const totalSec = Math.max(0, remainingMinutes * 60);
  const [elapsed, setElapsed] = useState(0);

  // remainingMinutes 변경 시 (다 읽음 마킹 → router.refresh) elapsed 리셋
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setElapsed(0);
  }, [remainingMinutes]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // 1초마다 카운트다운
  useEffect(() => {
    if (totalSec <= 0) return;
    const id = window.setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [totalSec]);

  const remainSec = Math.max(0, totalSec - elapsed);
  const mm = String(Math.floor(remainSec / 60)).padStart(2, "0");
  const ss = String(remainSec % 60).padStart(2, "0");

  return (
    <div className="sticky top-0 z-10 -mx-4 border-b border-divider bg-surface-base/95 px-4 py-3 backdrop-blur">
      <div className="mb-2 flex items-center justify-between text-meta">
        <span className="text-text-muted">
          {done} / {total} 정거장
        </span>
        <span
          className="inline-flex items-center gap-1.5 font-semibold text-text-primary"
          suppressHydrationWarning
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              background: "var(--tang)",
              animation: "heureumPulse 1.4s infinite",
            }}
            aria-hidden
          />
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {mm}:{ss}
          </span>
          <span className="font-medium text-text-muted">남음</span>
        </span>
      </div>
      <Track items={total} current={done} height={14} />
    </div>
  );
}

// 진행도 + 남은 시간 표시 (상단 sticky).
// Plan SC: FR-06 (진행도·남은 시간 = 완결감 트리거).
// Heureum: Track 컴포넌트(지하철 트랙 메타포)로 정거장 시각화.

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
  return (
    <div className="sticky top-0 z-10 -mx-4 border-b border-divider bg-surface-base/95 px-4 py-3 backdrop-blur">
      <div className="mb-2 flex items-center justify-between text-meta">
        <span className="text-text-muted">
          {done} / {total} 정거장
        </span>
        <span className="inline-flex items-center gap-1.5 font-medium text-text-secondary">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              background: "var(--tang)",
              animation: "heureumPulse 1.4s infinite",
            }}
            aria-hidden
          />
          {remainingMinutes}분 남음
        </span>
      </div>
      <Track items={total} current={done} height={14} />
    </div>
  );
}

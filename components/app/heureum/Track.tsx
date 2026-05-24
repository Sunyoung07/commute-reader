// Track — 지하철 트랙 메타포. 정거장 dot + 진행 트랙.
// items = 정거장 수, current = playhead 위치 (-1 = 아직 시작 안 함, items 이상 = 완료).
// Anchor §7.1 참조.

interface TrackProps {
  items: number;
  /** -1 (시작 전) ~ items 이상 (완료) */
  current: number;
  /** 픽셀. default 14. */
  height?: number;
  className?: string;
}

export function Track({
  items,
  current,
  height = 14,
  className = "",
}: TrackProps) {
  const done = current >= items;
  const progressFrac =
    items > 1
      ? Math.min(Math.max(current, 0), items - 1) / (items - 1)
      : current > 0
      ? 1
      : 0;

  return (
    <div
      className={`relative flex items-center ${className}`}
      style={{ height }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={items}
      aria-valuenow={Math.max(0, current)}
    >
      {/* 배경 트랙 */}
      <div
        className="absolute top-1/2 h-[2px] -translate-y-1/2"
        style={{
          left: 7,
          right: 7,
          background: "var(--line)",
        }}
        aria-hidden
      />

      {/* 진행 트랙 (탠저린) */}
      <div
        className="absolute top-1/2 h-[2px] -translate-y-1/2"
        style={{
          left: 7,
          width: `calc(${progressFrac * 100}% - ${progressFrac * 14}px)`,
          background: "var(--tang)",
          transition: "width var(--duration-track) var(--ease-flow)",
        }}
        aria-hidden
      />

      {/* 정거장 dots */}
      <div className="relative z-10 flex w-full items-center justify-between">
        {Array.from({ length: items }).map((_, i) => {
          const passed = i < current;
          const isCurrent = i === current && !done;
          const isDone = passed || done;
          return (
            <div
              key={i}
              className="rounded-full"
              style={{
                width: isCurrent ? 14 : 10,
                height: isCurrent ? 14 : 10,
                background: isDone
                  ? "var(--tang)"
                  : isCurrent
                  ? "var(--tang)"
                  : "var(--paper)",
                border: isCurrent
                  ? "2px solid var(--tang)"
                  : isDone
                  ? "none"
                  : "1.5px solid var(--line)",
                boxShadow: isCurrent ? "0 0 0 4px var(--tang-soft)" : "none",
                transition: "all var(--duration-fast) var(--ease-out-soft)",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

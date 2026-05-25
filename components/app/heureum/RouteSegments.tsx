// RouteSegments — ODsay 환승 구간 상세 표시.
// 도보·지하철·버스 segments를 컴팩트 리스트로 + 총합 시간·환승 수.
// Anchor §7 V1+ 추가 (Step 0 ODsay 도입 후).

import type { RouteSegment } from "@/lib/fetchers/odsay";

interface RouteSegmentsProps {
  segments: RouteSegment[];
  totalMinutes: number;
}

export function RouteSegments({ segments, totalMinutes }: RouteSegmentsProps) {
  if (!segments || segments.length === 0) return null;

  // 환승 수 = 지하철·버스 segment 수 - 1 (음수 방지)
  const transitCount = segments.filter(
    (s) => s.kind === "subway" || s.kind === "bus",
  ).length;
  const transferCount = Math.max(0, transitCount - 1);

  return (
    <div className="space-y-2 rounded-2xl border border-divider bg-surface-card px-4 py-3">
      <div className="flex items-center justify-between text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
        <span>경로 상세</span>
        <span
          className="font-mono text-text-secondary"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          총 {totalMinutes}분{transferCount > 0 ? ` · 환승 ${transferCount}회` : ""}
        </span>
      </div>

      <ol className="space-y-1.5">
        {segments.map((s, i) => (
          <li key={i} className="flex items-center gap-2.5 text-meta">
            <SegmentIcon kind={s.kind} laneName={s.laneName} />
            <div className="min-w-0 flex-1">
              {s.kind === "walk" ? (
                <span className="text-text-muted">도보</span>
              ) : (
                <span className="text-text-primary">
                  <span className="font-semibold">{s.laneName ?? ""}</span>
                  {s.startName && s.endName && (
                    <span className="ml-1.5 text-text-muted">
                      {s.startName} → {s.endName}
                    </span>
                  )}
                </span>
              )}
            </div>
            <span
              className="shrink-0 font-semibold text-text-secondary"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {s.sectionTime}분
              {s.stationCount && s.stationCount > 0 ? (
                <span className="ml-1 font-normal text-text-muted">
                  · {s.stationCount}정거장
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function SegmentIcon({
  kind,
  laneName,
}: {
  kind: RouteSegment["kind"];
  laneName: string | null;
}) {
  if (kind === "walk") {
    return (
      <span
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
        style={{ background: "var(--muted)" }}
        aria-label="도보"
      >
        <span className="text-caption text-text-muted">🚶</span>
      </span>
    );
  }
  if (kind === "subway") {
    return (
      <span
        className="inline-flex h-5 shrink-0 items-center justify-center rounded-full px-1.5 text-caption font-bold"
        style={{
          background: "var(--tang)",
          color: "var(--paper)",
          minWidth: 20,
        }}
        aria-label={`지하철 ${laneName ?? ""}`}
      >
        🚇
      </span>
    );
  }
  return (
    <span
      className="inline-flex h-5 shrink-0 items-center justify-center rounded-full px-1.5 text-caption font-bold"
      style={{
        background: "var(--moss)",
        color: "var(--paper)",
        minWidth: 20,
      }}
      aria-label={`버스 ${laneName ?? ""}`}
    >
      🚌
    </span>
  );
}

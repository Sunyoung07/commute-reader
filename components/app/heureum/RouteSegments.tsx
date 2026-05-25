// RouteSegments — ODsay 환승 구간 상세 표시.
// v2 (UI/UX 개선): "수도권" 제거 + 노선 색 칩 + 2행 레이아웃 + cream surface로 paper-in-paper 톤 분리.
// Anchor §7 V1+ 추가 (Step 0 ODsay 도입 후).

import type { RouteSegment } from "@/lib/fetchers/odsay";
import {
  normalizeLane,
  laneShortLabel,
} from "@/lib/utils/subway-colors";

interface RouteSegmentsProps {
  segments: RouteSegment[];
  totalMinutes: number;
}

export function RouteSegments({ segments, totalMinutes }: RouteSegmentsProps) {
  if (!segments || segments.length === 0) return null;

  // v1.12: walk segment는 UI에 표시 X (첫·마지막·환승 도보는 인지 가치 낮음).
  // totalMinutes·환승 수는 도보 시간 포함된 합산값 그대로.
  const transitSegments = segments.filter((s) => s.kind !== "walk");
  if (transitSegments.length === 0) return null;

  const transferCount = Math.max(0, transitSegments.length - 1);

  return (
    <div className="space-y-2.5 rounded-2xl bg-surface-base px-4 py-3.5">
      <div className="flex items-baseline justify-between">
        <span className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
          경로 상세
        </span>
        <span
          className="text-meta font-semibold text-text-secondary"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          총{" "}
          <span className="font-bold text-text-primary">{totalMinutes}분</span>
          {transferCount > 0 ? (
            <span className="ml-1.5 text-text-muted">
              · 환승 {transferCount}회
            </span>
          ) : null}
        </span>
      </div>

      <ol className="space-y-1.5">
        {transitSegments.map((s, i) => (
          <SegmentRow key={i} segment={s} />
        ))}
      </ol>
    </div>
  );
}

function SegmentRow({ segment }: { segment: RouteSegment }) {
  if (segment.kind === "walk") {
    return (
      <li className="flex items-center gap-2 text-meta">
        <WalkIcon />
        <span className="min-w-0 flex-1 text-text-muted">
          도보
          {segment.way ? <span className="ml-1">{segment.way}</span> : null}
        </span>
        <SegmentTime
          minutes={segment.sectionTime}
          subtle
        />
      </li>
    );
  }

  if (segment.kind === "subway") {
    const lane = normalizeLane(segment.laneName);
    return (
      <li className="flex items-center gap-2 text-meta">
        <LaneChip color={lane.color} label={laneShortLabel(lane.name)} />
        <span className="min-w-0 flex-1 text-text-primary">
          <span className="font-semibold">
            {lane.name}
            {lane.isExpress && (
              <span className="ml-1 text-caption font-bold text-accent-fg">
                급행
              </span>
            )}
          </span>
          <span className="ml-1.5 text-text-muted">
            {segment.startName ?? ""}
            {segment.startName && segment.endName ? " → " : ""}
            {segment.endName ?? ""}
          </span>
        </span>
        <SegmentTime
          minutes={segment.sectionTime}
          stationCount={segment.stationCount}
        />
      </li>
    );
  }

  // bus
  return (
    <li className="flex items-center gap-2 text-meta">
      <BusChip label={segment.laneName ?? "버스"} />
      <span className="min-w-0 flex-1 text-text-primary">
        <span className="font-semibold">{segment.laneName ?? "버스"}</span>
        <span className="ml-1.5 text-text-muted">
          {segment.startName ?? ""}
          {segment.startName && segment.endName ? " → " : ""}
          {segment.endName ?? ""}
        </span>
      </span>
      <SegmentTime
        minutes={segment.sectionTime}
        stationCount={segment.stationCount}
      />
    </li>
  );
}

function SegmentTime({
  minutes,
  stationCount,
  subtle,
}: {
  minutes: number;
  stationCount?: number | null;
  subtle?: boolean;
}) {
  return (
    <span
      className={`shrink-0 ${
        subtle
          ? "text-text-muted"
          : "font-semibold text-text-secondary"
      }`}
      style={{ fontVariantNumeric: "tabular-nums" }}
    >
      {minutes}분
      {stationCount && stationCount > 0 ? (
        <span className="ml-1 font-normal text-text-muted">
          · {stationCount}정거장
        </span>
      ) : null}
    </span>
  );
}

function LaneChip({ color, label }: { color: string; label: string }) {
  return (
    <span
      className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-caption font-bold text-white"
      style={{ background: color }}
      aria-hidden
    >
      {label}
    </span>
  );
}

function BusChip({ label }: { label: string }) {
  return (
    <span
      className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-caption font-bold text-white"
      style={{ background: "var(--moss)" }}
      aria-hidden
    >
      {label.length <= 4 ? label : "버스"}
    </span>
  );
}

function WalkIcon() {
  return (
    <span
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-divider"
      aria-label="도보"
    >
      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
        <path
          d="M6 1.5a1 1 0 100 2 1 1 0 000-2zM3 5l2-1 1 2 1.5 0.5M3 8l1.5-2"
          stroke="var(--text-muted)"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

"use client";

// RouteSegments — ODsay 환승 구간 상세 표시.
// v2 (UI/UX 개선): "수도권" 제거 + 노선 색 칩 + 2행 레이아웃 + cream surface로 paper-in-paper 톤 분리.
// v3 (2026-05-25): 도보 segment 다시 표시 (gray chip). totalMinutes는 지하철·버스 시간만 합산 — odsay.ts 참조.
// v5 (2026-05-25): default 접힘 + 헤더 클릭으로 펼침 — 페이지 세로 길이 단축.
// Anchor §7 V1+ 추가 (Step 0 ODsay 도입 후).

import { useState } from "react";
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
  const [open, setOpen] = useState(false);

  if (!segments || segments.length === 0) return null;

  // v3: 도보 segment도 함께 표시. 환승 수는 지하철·버스 개수로만 카운트.
  // v4: 양 끝 walk(좌표→플랫폼 진입·플랫폼→좌표)는 노이즈라 제거. 중간 환승 walk만 유지.
  const displaySegments = trimEdgeWalks(segments);
  const transitSegments = displaySegments.filter((s) => s.kind !== "walk");
  const transferCount = Math.max(0, transitSegments.length - 1);

  return (
    <div className="space-y-2.5 rounded-2xl bg-surface-base px-4 py-3.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="route-segments-list"
        className="flex w-full items-baseline justify-between text-left"
      >
        <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
          경로 상세
          <Chevron open={open} />
        </span>
        <span
          className="text-meta font-semibold text-text-secondary"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          지하철{" "}
          <span className="font-bold text-text-primary">{totalMinutes}분</span>
          {transferCount > 0 ? (
            <span className="ml-1.5 text-text-muted">
              · 환승 {transferCount}회
            </span>
          ) : null}
        </span>
      </button>

      {open && (
        <ol id="route-segments-list" className="space-y-1.5">
          {displaySegments.map((s, i) => (
            <SegmentRow key={i} segment={s} />
          ))}
        </ol>
      )}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden
      style={{
        transform: open ? "rotate(180deg)" : "rotate(0deg)",
        transition: "transform 150ms ease",
      }}
    >
      <path
        d="M2 3.5L5 6.5L8 3.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// 양 끝 walk segment 제거. 중간 환승 walk는 유지 (의미 있음).
function trimEdgeWalks(segments: RouteSegment[]): RouteSegment[] {
  let start = 0;
  let end = segments.length;
  if (segments[start]?.kind === "walk") start++;
  if (end > start && segments[end - 1]?.kind === "walk") end--;
  return segments.slice(start, end);
}

function SegmentRow({ segment }: { segment: RouteSegment }) {
  if (segment.kind === "walk") {
    return (
      <li className="flex items-center gap-2 text-meta">
        <WalkChip />
        <span className="min-w-0 flex-1 text-text-muted">
          도보
          {segment.startName && segment.endName ? (
            <span className="ml-1.5">
              {segment.startName} → {segment.endName}
            </span>
          ) : segment.endName ? (
            <span className="ml-1.5">{segment.endName}까지</span>
          ) : segment.startName ? (
            <span className="ml-1.5">{segment.startName}부터</span>
          ) : null}
        </span>
        <SegmentTime minutes={segment.sectionTime} subtle />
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

function WalkChip() {
  // gray chip — 노선 chip(원형, 색)과 동일 그리드. 도보는 노선 아닌 보조 segment.
  return (
    <span
      className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-caption font-bold"
      style={{
        background: "var(--divider)",
        color: "var(--text-muted)",
      }}
      aria-hidden
    >
      도보
    </span>
  );
}

"use client";

// 큐레이션 폼 (Heureum Option B 재설계).
// 즐겨찾기 UI는 V1 배제 (saved_routes 백엔드는 보존). 자유 입력 → 자동 시간 pill → ± 카운터 → 결과 인디케이터 → 큐 미리보기.
// Plan SC: FR-03, FR-04, FR-05.
// Anchor §10.1 V1 Option B.

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { KeepRow, SavedStationRow } from "@/lib/db/types";
import {
  CURATION_MAX_CONTENT_COUNT,
  MAX_MIN_PER_CARD,
  RECOMMENDED_MIN_PER_CARD,
} from "@/lib/constants";
import { estimateTransitMinutes, haversineKm } from "@/lib/utils/distance";
import {
  tierFromTime,
  compressionFromTime,
} from "@/lib/utils/tier-from-time";
import { getHostname } from "@/lib/utils/url";
import { AddressAutocomplete } from "@/components/app/curate/AddressAutocomplete";
import { CurationLoading } from "@/components/app/curate/CurationLoading";
import { StationChips } from "@/components/app/curate/StationChips";
import { AutoTimePill } from "@/components/app/heureum/AutoTimePill";
import { CarriageRow } from "@/components/app/heureum/CarriageRow";
import { RouteSegments } from "@/components/app/heureum/RouteSegments";
import { Track } from "@/components/app/heureum/Track";
import type { RouteSegment } from "@/lib/fetchers/odsay";

interface CurateFormProps {
  queueKeeps: KeepRow[];
  queueCount: number;
  /** /curate 진입 시 listSavedStations(user.id, limit=5) 결과 — 자주 가는 역 chip 노출용 (v1.12) */
  savedStations: SavedStationRow[];
}

type Coord = { lat: number; lng: number; address: string };

const DEFAULT_MINUTES = 25;

export function CurateForm({
  queueKeeps,
  queueCount,
  savedStations,
}: CurateFormProps) {
  const router = useRouter();

  // State
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [originCoord, setOriginCoord] = useState<Coord | null>(null);
  const [destCoord, setDestCoord] = useState<Coord | null>(null);
  const [presetMinutes, setPresetMinutes] = useState<number | null>(null);
  const [minutes, setMinutes] = useState<number>(DEFAULT_MINUTES);
  const [userTouchedCount, setUserTouchedCount] = useState(false);
  const [count, setCount] = useState(
    Math.min(3, Math.max(1, queueCount)),
  );
  const [showTimeEdit, setShowTimeEdit] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [routeSegments, setRouteSegments] = useState<RouteSegment[] | null>(
    null,
  );
  const [routeSource, setRouteSource] = useState<"odsay" | "haversine" | null>(
    null,
  );
  const [isCalculating, startCalc] = useTransition();
  const [isCurating, startCurate] = useTransition();

  // 파생값
  const maxCount = Math.min(CURATION_MAX_CONTENT_COUNT, Math.max(1, queueCount));
  // v0.13: 추천 갯수 = "카드당 목표 ~4분"(RECOMMENDED_MIN_PER_CARD) 기준 round.
  // wedge "짧게·많이 비운다" 우선 — 13분→3개, 30분→8개(상한). 7분 cap은 상한 가드로만 동작.
  const recommendedCount = Math.min(
    maxCount,
    Math.max(1, Math.round(minutes / RECOMMENDED_MIN_PER_CARD)),
  );
  const isCountModified = count !== recommendedCount;
  const perCardSec = (minutes * 60) / Math.max(1, count);
  const perCardMin = perCardSec / 60;
  const tier = tierFromTime(perCardSec);
  const compression = compressionFromTime(perCardSec);
  const queuePreview = queueKeeps.slice(0, count);
  const hasRoute = originCoord !== null && destCoord !== null;

  // Effect 1: 좌표 둘 다 확정 시 시간 자동 산출.
  // ODsay 우선 (환승 포함 정확) → 실패 시 Haversine fallback.
  // /api/routes/duration이 둘 다 처리 (server-side에서 ODsay → Haversine 분기).
  // race condition 회피 위해 cancelled flag.
  // exhaustive-deps disable: 객체 자체를 deps에 넣으면 매 렌더 새 reference로 무한 재실행.
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(() => {
    if (!originCoord || !destCoord) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/routes/duration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            // 좌표 직접 — 자동완성으로 이미 받았으니 카카오 재검색 skip
            originCoord,
            destCoord,
          }),
        });
        if (cancelled) return;
        const json = await res.json();
        if (!res.ok) {
          // 서버 호출 실패 — client-side Haversine으로 최종 fallback
          const km = haversineKm(originCoord, destCoord);
          const min = estimateTransitMinutes(km);
          setPresetMinutes(min);
          setMinutes(min);
          setRouteSource("haversine");
          setRouteSegments(null);
          return;
        }
        const {
          duration_minutes,
          source,
          segments,
        } = json.data;
        setPresetMinutes(duration_minutes);
        setMinutes(duration_minutes);
        setRouteSource(source ?? null);
        setRouteSegments(
          Array.isArray(segments) && segments.length > 0 ? segments : null,
        );
      } catch {
        if (cancelled) return;
        // 네트워크 오류 — Haversine fallback
        const km = haversineKm(originCoord, destCoord);
        const min = estimateTransitMinutes(km);
        setPresetMinutes(min);
        setMinutes(min);
        setRouteSource("haversine");
        setRouteSegments(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    originCoord?.lat,
    originCoord?.lng,
    destCoord?.lat,
    destCoord?.lng,
  ]);
  /* eslint-enable react-hooks/exhaustive-deps */

  // Effect 2: minutes / count / presetMinutes 변경 시 pulse 트리거.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setPulse((p) => p + 1);
  }, [minutes, count, presetMinutes]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Effect 3: presetMinutes 변경 시 userTouched 리셋 + recommendedCount 자동 추종 (sticky 해제 전까지).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (presetMinutes !== null) {
      setUserTouchedCount(false);
    }
  }, [presetMinutes]);

  useEffect(() => {
    if (!userTouchedCount) {
      setCount(recommendedCount);
    }
  }, [recommendedCount, userTouchedCount]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Handlers
  const calculateRoute = () => {
    const o = origin.trim();
    const d = destination.trim();
    if (!o || !d) {
      toast.error("출발지와 도착지를 모두 입력하세요.");
      return;
    }
    startCalc(async () => {
      try {
        // 좌표 둘 다 있으면 좌표 우선 — effect 1과 동일 패턴, 카카오 재검색 skip.
        // 한쪽이라도 좌표 없으면 string으로 (kakao searchAddress fallback).
        // input value는 자동완성 시 짧은 placeName으로 set돼 있어 카카오가 찾을 수 있음.
        const body =
          originCoord && destCoord
            ? { originCoord, destCoord }
            : { origin: o, destination: d };
        const res = await fetch("/api/routes/duration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json?.error?.message ?? "이동 시간 계산에 실패했어요.");
          return;
        }
        const {
          duration_minutes,
          origin: oc,
          destination: dc,
          source,
          segments,
        } = json.data;
        setOriginCoord(oc);
        setDestCoord(dc);
        setPresetMinutes(duration_minutes);
        setMinutes(duration_minutes);
        setRouteSource(source ?? null);
        setRouteSegments(
          Array.isArray(segments) && segments.length > 0 ? segments : null,
        );
      } catch (err) {
        console.error(err);
        toast.error("연결이 끊겼어요. 다시 시도해주세요.");
      }
    });
  };

  const adjustMinutes = (delta: number) => {
    setMinutes((m) => Math.max(5, Math.min(120, m + delta)));
  };

  const resetMinutes = () => {
    if (presetMinutes !== null) setMinutes(presetMinutes);
  };

  const adjustCount = (delta: number) => {
    setUserTouchedCount(true);
    setCount((c) => Math.max(1, Math.min(maxCount, c + delta)));
  };

  const startCuration = () => {
    if (queueCount === 0) {
      toast.error("큐가 비어있어요. 먼저 키핑해주세요.");
      return;
    }
    startCurate(async () => {
      try {
        const res = await fetch("/api/curate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            time_box_minutes: minutes,
            content_count: count,
            mode: "manual",
            route_id: null,
            // v1.12 — saved_stations 자동 upsert용. coord 있을 때만.
            originCoord,
            destCoord,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json?.error?.message ?? "준비에 실패했어요.");
          return;
        }
        const { id, item_count, requested_count, failed_count, failed_urls } =
          json.data;
        if (failed_count > 0) {
          // 실패한 host 목록을 노출 — 사용자가 "어떤 게 호환 안 되는지" 즉시 인지
          const failedHosts = Array.isArray(failed_urls)
            ? Array.from(
                new Set(
                  failed_urls
                    .map((u: string) => {
                      try {
                        return new URL(u).hostname.replace(/^www\./, "");
                      } catch {
                        return null;
                      }
                    })
                    .filter((h): h is string => Boolean(h)),
                ),
              ).join(", ")
            : "";
          toast.warning(
            `${requested_count}개 중 ${failed_count}개 본문 추출 실패` +
              (failedHosts ? ` (${failedHosts})` : "") +
              `. ${item_count}개로 진행합니다.`,
          );
        } else {
          toast.success("준비 완료! 비우러 가요.");
        }
        router.push(`/reader/${id}`);
      } catch (err) {
        console.error(err);
        toast.error("연결이 끊겼어요. 다시 시도해주세요.");
      }
    });
  };

  const minutesEdited = presetMinutes !== null && minutes !== presetMinutes;

  // v1.12 — chip 클릭 → 빈 input에 자동 채움 (origin 우선, 차면 destination)
  const handlePickStation = (s: SavedStationRow) => {
    const coord: Coord = {
      lat: s.lat,
      lng: s.lng,
      address: s.station_name,
    };
    if (!originCoord) {
      setOrigin(s.station_name);
      setOriginCoord(coord);
    } else if (!destCoord) {
      setDestination(s.station_name);
      setDestCoord(coord);
    } else {
      // 둘 다 차있으면 origin 교체
      setOrigin(s.station_name);
      setOriginCoord(coord);
      setRouteSegments(null);
      setRouteSource(null);
      setPresetMinutes(null);
    }
  };

  return (
    <div className="space-y-4 pb-28">
      {/* 0) 자주 가는 역 chip (v1.12 — saved_stations 있을 때만) */}
      {savedStations.length > 0 && (
        <StationChips stations={savedStations} onPick={handlePickStation} />
      )}

      {/* 1) ROUTE PANEL */}
      <section className="space-y-3 rounded-2xl border border-divider bg-surface-card px-4 py-4">
        <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
          어디로 가요?
        </h2>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label
              htmlFor="origin"
              className="text-meta font-semibold text-text-secondary"
            >
              출발지
            </Label>
            <AddressAutocomplete
              id="origin"
              value={origin}
              onChange={(val) => {
                setOrigin(val);
                setOriginCoord(null);
                setPresetMinutes(null);
                setRouteSegments(null);
                setRouteSource(null);
              }}
              onSelect={(place) => {
                // input value는 AddressAutocomplete의 selectPlace가 onChange로 짧은 placeName을 이미 set함.
                // 여기서는 coord만 set. coord.address도 짧은 이름으로 — 좌표 확정 UI(역 이름 dot)에서 사용.
                setOriginCoord({
                  lat: place.lat,
                  lng: place.lng,
                  address: place.placeName ?? place.address,
                });
              }}
              placeholder="예: 강남역"
              categoryGroupCode="SW8"
              dropdownAlign="left"
              dropdownWidth="calc(200% + 0.5rem)"
            />
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="destination"
              className="text-meta font-semibold text-text-secondary"
            >
              도착지
            </Label>
            <AddressAutocomplete
              id="destination"
              value={destination}
              onChange={(val) => {
                setDestination(val);
                setDestCoord(null);
                setPresetMinutes(null);
                setRouteSegments(null);
                setRouteSource(null);
              }}
              onSelect={(place) => {
                setDestCoord({
                  lat: place.lat,
                  lng: place.lng,
                  address: place.placeName ?? place.address,
                });
              }}
              placeholder="예: 시청역"
              categoryGroupCode="SW8"
              dropdownAlign="right"
              dropdownWidth="calc(200% + 0.5rem)"
            />
          </div>
        </div>

        {/* 좌표 미확정 시 산출 버튼 */}
        {!hasRoute ? (
          <Button
            type="button"
            variant="outline"
            onClick={calculateRoute}
            disabled={
              isCalculating || !origin.trim() || !destination.trim()
            }
            className="h-14 w-full rounded-2xl px-5 text-base font-semibold"
            size="lg"
          >
            {isCalculating ? "산출 중..." : "이동시간 산출 →"}
          </Button>
        ) : (
          /* 좌표 확정 시 Subway-line 비주얼 */
          <div className="space-y-2">
            <div className="relative flex items-center justify-between gap-2 py-2">
              {/* 출발 dot + label */}
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    background: "var(--tang)",
                    border: "2px solid var(--paper)",
                    boxShadow: "0 0 0 2px var(--tang)",
                  }}
                  aria-hidden
                />
                <span
                  className="max-w-[80px] truncate text-meta font-semibold text-text-primary"
                  title={originCoord!.address}
                >
                  {originCoord!.address.split(/\s+/)[0]}
                </span>
              </div>

              {/* 가운데 tang line + AutoTimePill */}
              <div className="relative flex flex-1 items-center">
                <div
                  className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2"
                  style={{ background: "var(--tang)" }}
                  aria-hidden
                />
                <div className="relative z-10 mx-auto">
                  <AutoTimePill key={`pill-${minutes}`} minutes={minutes} />
                </div>
              </div>

              {/* 도착 dot + label */}
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className="max-w-[80px] truncate text-meta font-semibold text-text-primary"
                  title={destCoord!.address}
                >
                  {destCoord!.address.split(/\s+/)[0]}
                </span>
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    background: "var(--tang)",
                    border: "2px solid var(--paper)",
                    boxShadow: "0 0 0 2px var(--tang)",
                  }}
                  aria-hidden
                />
              </div>
            </div>

            {/* sub-info + 수정 토글 */}
            <div className="flex items-center justify-between">
              <span className="text-meta text-text-muted">
                {minutesEdited ? (
                  <span className="font-semibold text-accent-fg">
                    수정됨
                  </span>
                ) : (
                  "예상 이동시간"
                )}
              </span>
              <button
                type="button"
                onClick={() => setShowTimeEdit((s) => !s)}
                className="text-meta font-semibold text-text-muted hover:text-accent-fg"
              >
                {showTimeEdit ? "닫기" : "수정 →"}
              </button>
            </div>

            {/* 환승 구간 상세 (ODsay 시만) */}
            {routeSource === "odsay" && routeSegments && (
              <RouteSegments
                segments={routeSegments}
                totalMinutes={minutes}
              />
            )}

            {showTimeEdit && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-divider bg-surface-base px-3 py-2">
                <span className="text-meta text-text-secondary">
                  시간 직접 조정
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => adjustMinutes(-5)}
                    aria-label="시간 5분 줄이기"
                    className="h-7 px-2"
                  >
                    −5
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => adjustMinutes(5)}
                    aria-label="시간 5분 늘리기"
                    className="h-7 px-2"
                  >
                    +5
                  </Button>
                  {minutesEdited && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={resetMinutes}
                      aria-label="원래 시간으로 복귀"
                      className="h-7 px-2 text-accent-fg"
                    >
                      ↺
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2) COUNT PANEL */}
      <section className="space-y-3 rounded-2xl border border-divider bg-surface-card px-4 py-4">
        <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
          얼마나 비울까요
        </h2>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span
                key={`count-${count}`}
                className="font-bold text-text-primary"
                style={{
                  fontSize: "1.75rem",
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: "-0.8px",
                  lineHeight: 1,
                  animation: "heureumResultPulse 0.35s ease-out",
                }}
              >
                {count}
              </span>
              <span className="text-meta font-medium text-text-secondary">
                개
              </span>
              <span
                className={`ml-1 inline-flex items-center rounded-full px-2 py-0.5 text-caption font-bold uppercase tracking-[0.4px] ${
                  isCountModified
                    ? "border border-divider text-text-muted"
                    : "bg-accent-bg-soft text-accent-fg"
                }`}
              >
                {isCountModified
                  ? `추천 ${recommendedCount}개`
                  : "시스템 추천"}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => adjustCount(-1)}
              disabled={count <= 1}
              aria-label="콘텐츠 갯수 줄이기"
              className="h-9 w-9"
            >
              −
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => adjustCount(1)}
              disabled={count >= maxCount}
              aria-label="콘텐츠 갯수 늘리기"
              className="h-9 w-9"
            >
              +
            </Button>
          </div>
        </div>

        <Track items={Math.max(1, count)} current={-1} height={10} />

        <p className="text-meta text-text-muted">
          오래된 것부터 자동 선택해요. (큐 {queueCount}개 중)
        </p>
      </section>

      {/* 3) RESULT INDICATOR — 좌표 확정 후에만 표시 (Option α) */}
      {hasRoute && (
        <div
          key={`result-${pulse}`}
          className="flex items-center gap-3 rounded-2xl px-4 py-3"
          style={{
            background: "var(--ink)",
            color: "var(--paper)",
            boxShadow: "var(--shadow-strong)",
            animation: "heureumResultPulse 0.35s ease-out",
          }}
        >
          <span
            className="shrink-0 rounded-full px-2.5 py-1 text-caption font-bold"
            style={{
              background: "var(--tang)",
              color: "var(--paper)",
              letterSpacing: "0.2px",
            }}
          >
            {tier.label}
          </span>
          <div className="min-w-0 flex-1">
            <div
              className="text-meta"
              style={{ opacity: 0.65, fontWeight: 500 }}
            >
              개당 {(Math.round(perCardMin * 10) / 10).toFixed(1)}분 ·{" "}
              {tier.blurb}
            </div>
            <div
              className="text-meta font-semibold"
              style={{
                fontVariantNumeric: "tabular-nums",
                marginTop: 1,
              }}
            >
              압축률 {Math.round(compression * 100)}%
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                background: "var(--tang)",
                animation: "heureumPulse 1.4s infinite",
              }}
              aria-hidden
            />
            <span
              className="text-caption font-bold uppercase tracking-[0.9px]"
              style={{ color: "var(--tang)" }}
            >
              실시간
            </span>
          </div>
        </div>
      )}

      {/* 4) BOX 활용도 경고 — 좌표 확정 후 + 조건 만족 시만 (Option α) */}
      {hasRoute && (() => {
        const perCardMinVal = minutes / Math.max(1, count);
        if (perCardMinVal <= MAX_MIN_PER_CARD) return null;
        const recommendedC = Math.min(
          Math.ceil(minutes / MAX_MIN_PER_CARD),
          CURATION_MAX_CONTENT_COUNT,
          queueCount,
        );
        const recommendedTb = count * MAX_MIN_PER_CARD;
        const utilization = Math.round(
          ((count * MAX_MIN_PER_CARD) / minutes) * 100,
        );
        return (
          <div className="space-y-1.5 rounded-2xl border border-divider bg-accent-bg-soft px-4 py-3">
            <p className="text-meta font-semibold text-accent-fg">
              박스에 비해 콘텐츠가 적어요
            </p>
            <p className="text-meta text-text-secondary">
              요약은 속도감이 핵심이라 카드당 최대 {MAX_MIN_PER_CARD}분으로
              제한해요. 지금 설정이면 박스의 약{" "}
              <strong className="font-semibold text-text-primary">
                {utilization}%
              </strong>
              만 활용돼요.
            </p>
            <p className="text-meta text-text-secondary">
              추천: 콘텐츠를{" "}
              <strong className="font-semibold text-accent-fg">
                {recommendedC}개
              </strong>
              로 늘리거나, 시간을{" "}
              <strong className="font-semibold text-accent-fg">
                {recommendedTb}분
              </strong>
              으로 줄여보세요.
            </p>
          </div>
        );
      })()}

      {/* 5) CarriageRow 큐 미리보기 — 항상 표시. 압축률은 좌표 확정 후에만 (Option α-1) */}
      {queuePreview.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
            오늘의 큐 · 가장 오래된 순
          </h2>
          <ul className="space-y-2">
            {queuePreview.map((keep) => (
              <li key={keep.id}>
                <CarriageRow
                  url={keep.url}
                  title={keep.title ?? getHostname(keep.url)}
                  source={
                    keep.content_type === "youtube"
                      ? "YouTube"
                      : getHostname(keep.url)
                  }
                  keptAt={keep.created_at}
                  compression={hasRoute ? compression : undefined}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 7) Empty state */}
      {queueCount === 0 && (
        <p className="text-center text-meta text-text-muted">
          큐가 비어있어요. 먼저 Keep에 키핑해주세요.
        </p>
      )}

      {/* 6) CTA — 화면 하단 floating action button. layout의 max-w-md mirror.
              safe-area 대응 (iOS 노치). pointer-events: outer none / inner auto 패턴으로
              FAB 좌우 빈 공간은 클릭 가능 영역에서 제외. */}
      <div
        className="pointer-events-none fixed inset-x-0 z-30 px-4"
        style={{
          // 하단 탭바(높이 64px + safe-area) 위로 띄움 — 탭바가 FAB를 가리지 않도록.
          bottom: "calc(64px + env(safe-area-inset-bottom) + 0.75rem)",
        }}
      >
        <div className="pointer-events-auto mx-auto max-w-md">
          <Button
            type="button"
            onClick={startCuration}
            disabled={!hasRoute || isCurating || queueCount === 0}
            className="h-14 w-full rounded-2xl px-5 text-base font-semibold"
            size="lg"
            style={{ boxShadow: "var(--shadow-strong)" }}
          >
            <span className="flex-1 text-left">
              {isCurating ? "정거장 준비 중..." : "비우러 가기 →"}
            </span>
            {hasRoute && !isCurating && (
              <span
                className="text-meta font-medium opacity-75"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                약 {minutes}분 · {count}개
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* 큐레이션 생성 중 전체화면 로딩 — Heureum 흐르는 트랙 + 로테이팅 카피 */}
      {isCurating && <CurationLoading minutes={minutes} count={count} />}
    </div>
  );
}

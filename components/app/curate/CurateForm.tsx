"use client";

// 큐레이션 폼 — 즐겨찾기 or 직접 입력 → 시간 산출 → 시간/갯수 슬라이더 → 큐레이션 시작.
// Plan SC: FR-03, FR-04, FR-05.

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import type { SavedRouteRow } from "@/lib/db/types";
import {
  CURATION_MAX_CONTENT_COUNT,
  CURATION_MAX_TIME_BOX,
  CURATION_MIN_CONTENT_COUNT,
  CURATION_MIN_TIME_BOX,
  MAX_MIN_PER_CARD,
} from "@/lib/constants";
import { estimateTransitMinutes, haversineKm } from "@/lib/utils/distance";
import {
  saveRouteAction,
  deleteSavedRouteAction,
} from "@/app/(app)/curate/actions";
import { MiniMap } from "@/components/app/curate/MiniMap";
import { AddressAutocomplete } from "@/components/app/curate/AddressAutocomplete";

interface CurateFormProps {
  savedRoutes: SavedRouteRow[];
  queueCount: number;
}

type Coord = { lat: number; lng: number; address: string };

export function CurateForm({ savedRoutes, queueCount }: CurateFormProps) {
  const router = useRouter();
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [originCoord, setOriginCoord] = useState<Coord | null>(null);
  const [destCoord, setDestCoord] = useState<Coord | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [routeLabel, setRouteLabel] = useState("");
  const [duration, setDuration] = useState<number | null>(null);
  const [timeBox, setTimeBox] = useState(25);
  const [count, setCount] = useState(
    Math.min(3, Math.max(1, queueCount))
  );
  const [isCalculating, startCalc] = useTransition();
  const [isCurating, startCurate] = useTransition();
  const [isSavingRoute, startSaveRoute] = useTransition();

  const maxCount = Math.min(CURATION_MAX_CONTENT_COUNT, Math.max(1, queueCount));

  // 두 좌표 다 있으면 자동으로 시간 산출 (client-side Haversine).
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (originCoord && destCoord) {
      const km = haversineKm(originCoord, destCoord);
      const min = estimateTransitMinutes(km);
      setDuration(min);
      setTimeBox(min);
    }
  }, [originCoord, destCoord]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const selectSavedRoute = (route: SavedRouteRow) => {
    setSelectedRouteId(route.id);
    setOrigin(route.origin_address);
    setDestination(route.destination_address);
    setOriginCoord({
      lat: route.origin_lat,
      lng: route.origin_lng,
      address: route.origin_address,
    });
    setDestCoord({
      lat: route.destination_lat,
      lng: route.destination_lng,
      address: route.destination_address,
    });
    // 거리 추정 위해 calculateRoute는 안 함 — 사용자가 다시 누르거나 자동 계산
    calculateRoute(route.origin_address, route.destination_address);
  };

  const calculateRoute = (originVal?: string, destVal?: string) => {
    const o = (originVal ?? origin).trim();
    const d = (destVal ?? destination).trim();
    if (!o || !d) {
      toast.error("출발지와 도착지를 모두 입력하세요.");
      return;
    }
    startCalc(async () => {
      try {
        const res = await fetch("/api/routes/duration", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origin: o, destination: d }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json?.error?.message ?? "시간 산출 실패");
          return;
        }
        const { duration_minutes, origin: oc, destination: dc } = json.data;
        setOriginCoord(oc);
        setDestCoord(dc);
        setDuration(duration_minutes);
        setTimeBox(duration_minutes);
      } catch (err) {
        console.error(err);
        toast.error("네트워크 오류");
      }
    });
  };

  const saveCurrentRoute = () => {
    if (!originCoord || !destCoord) {
      toast.error("먼저 경로 시간을 산출하세요.");
      return;
    }
    startSaveRoute(async () => {
      const result = await saveRouteAction({
        label: routeLabel.trim() || null,
        origin_address: originCoord.address,
        origin_lat: originCoord.lat,
        origin_lng: originCoord.lng,
        destination_address: destCoord.address,
        destination_lat: destCoord.lat,
        destination_lng: destCoord.lng,
      });
      if (result.ok) {
        toast.success("즐겨찾기에 저장했어요.");
        setRouteLabel("");
      } else {
        toast.error(result.error);
      }
    });
  };

  const deleteRoute = (id: string) => {
    startSaveRoute(async () => {
      const result = await deleteSavedRouteAction(id);
      if (result.ok) {
        toast.success("삭제했어요.");
        if (selectedRouteId === id) setSelectedRouteId(null);
      } else {
        toast.error(result.error);
      }
    });
  };

  const startCuration = () => {
    if (queueCount === 0) {
      toast.error("큐가 비어있어요. 먼저 키핑해주세요.");
      return;
    }
    const mode: "route" | "manual" = selectedRouteId ? "route" : "manual";
    startCurate(async () => {
      try {
        const res = await fetch("/api/curate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            time_box_minutes: timeBox,
            content_count: count,
            mode,
            route_id: selectedRouteId,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          toast.error(json?.error?.message ?? "준비 실패");
          return;
        }
        const { id, item_count, requested_count, failed_count } = json.data;
        if (failed_count > 0) {
          toast.warning(
            `${requested_count}개 중 ${failed_count}개는 본문 추출 실패로 제외됐어요. ${item_count}개로 진행합니다.`
          );
        } else {
          toast.success("준비 완료! 비우러 가요.");
        }
        router.push(`/reader/${id}`);
      } catch (err) {
        console.error(err);
        toast.error("네트워크 오류");
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* 즐겨찾기 경로 */}
      {savedRoutes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
            즐겨찾기 경로
          </h2>
          <ul className="space-y-1.5">
            {savedRoutes.map((r) => (
              <li
                key={r.id}
                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                  selectedRouteId === r.id ? "border-foreground bg-muted" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectSavedRoute(r)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate font-medium">
                    {r.label ?? "이름 없음"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.origin_address} → {r.destination_address}
                  </p>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteRoute(r.id)}
                  disabled={isSavingRoute}
                  className="h-7 w-7 shrink-0 text-muted-foreground"
                  aria-label="경로 삭제"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 직접 입력 */}
      <section className="space-y-3 rounded-2xl border border-divider bg-surface-card px-4 py-4">
        <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
          {savedRoutes.length > 0 ? "또는 직접 입력" : "어디로 가요?"}
        </h2>
        <div className="space-y-2">
          <div className="space-y-1.5">
            <Label htmlFor="origin">출발지</Label>
            <AddressAutocomplete
              id="origin"
              value={origin}
              onChange={(val) => {
                setOrigin(val);
                setSelectedRouteId(null);
                setOriginCoord(null);
                setDuration(null);
              }}
              onSelect={(place) => {
                setOrigin(place.address);
                setSelectedRouteId(null);
                setOriginCoord({
                  lat: place.lat,
                  lng: place.lng,
                  address: place.address,
                });
              }}
              placeholder="예: 강남역, 서울 강남구 테헤란로 1"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="destination">도착지</Label>
            <AddressAutocomplete
              id="destination"
              value={destination}
              onChange={(val) => {
                setDestination(val);
                setSelectedRouteId(null);
                setDestCoord(null);
                setDuration(null);
              }}
              onSelect={(place) => {
                setDestination(place.address);
                setSelectedRouteId(null);
                setDestCoord({
                  lat: place.lat,
                  lng: place.lng,
                  address: place.address,
                });
              }}
              placeholder="예: 종로3가역, 서울 종로구 종로 1"
            />
          </div>
          {!originCoord || !destCoord ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => calculateRoute()}
              disabled={
                isCalculating || !origin.trim() || !destination.trim()
              }
              className="w-full"
            >
              {isCalculating ? "산출 중..." : "이동시간 산출"}
            </Button>
          ) : null}
        </div>

        {duration !== null && originCoord && destCoord && (
          <div className="space-y-2">
            <MiniMap origin={originCoord} destination={destCoord} />
            <div className="rounded-md border bg-muted/30 px-3 py-2 text-sm">
              <p>
                예상 이동시간:{" "}
                <span className="font-semibold">{duration}분</span>
                <span className="ml-2 text-xs text-muted-foreground">
                  ({originCoord.address} → {destCoord.address})
                </span>
              </p>
              {!selectedRouteId && (
                <div className="mt-2 flex gap-2">
                  <Input
                    value={routeLabel}
                    onChange={(e) => setRouteLabel(e.target.value)}
                    placeholder='이름 (예: "출근")'
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={saveCurrentRoute}
                    disabled={isSavingRoute}
                  >
                    <Star className="mr-1 h-3.5 w-3.5" />
                    즐겨찾기
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 시간 박스 + 콘텐츠 갯수 슬라이더 */}
      <section className="space-y-5 rounded-2xl border border-divider bg-surface-card px-4 py-4">
        <h2 className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
          얼마나 비울까요
        </h2>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="timebox" className="text-meta font-semibold text-text-secondary">
              시간
            </Label>
            <span
              className="text-body font-bold text-text-primary"
              style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px" }}
            >
              {timeBox}
              <span className="ml-0.5 text-meta font-medium text-text-muted">분</span>
            </span>
          </div>
          <Slider
            id="timebox"
            value={[timeBox]}
            onValueChange={(v) =>
              setTimeBox(Array.isArray(v) ? v[0] : v)
            }
            min={CURATION_MIN_TIME_BOX}
            max={CURATION_MAX_TIME_BOX}
            step={1}
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="count" className="text-meta font-semibold text-text-secondary">
              콘텐츠
            </Label>
            <span
              className="text-body font-bold text-text-primary"
              style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.3px" }}
            >
              {count}
              <span className="ml-0.5 text-meta font-medium text-text-muted">
                / {queueCount}개
              </span>
            </span>
          </div>
          <Slider
            id="count"
            value={[count]}
            onValueChange={(v) => setCount(Array.isArray(v) ? v[0] : v)}
            min={CURATION_MIN_CONTENT_COUNT}
            max={maxCount}
            step={1}
            disabled={maxCount <= 1}
          />
          <p className="text-meta text-text-muted">
            오래된 것부터 자동 선택해요.
          </p>
        </div>
      </section>

      {(() => {
        const perCardMin = timeBox / Math.max(1, count);
        if (perCardMin <= MAX_MIN_PER_CARD) return null;
        const recommendedCount = Math.min(
          Math.ceil(timeBox / MAX_MIN_PER_CARD),
          CURATION_MAX_CONTENT_COUNT,
          queueCount
        );
        const recommendedTimeBox = count * MAX_MIN_PER_CARD;
        const utilization = Math.round(
          ((count * MAX_MIN_PER_CARD) / timeBox) * 100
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
                {recommendedCount}개
              </strong>
              로 늘리거나, 시간을{" "}
              <strong className="font-semibold text-accent-fg">
                {recommendedTimeBox}분
              </strong>
              으로 줄여보세요.
            </p>
          </div>
        );
      })()}

      <Button
        type="button"
        onClick={startCuration}
        disabled={isCurating || queueCount === 0}
        className="w-full"
        size="lg"
        style={{ boxShadow: "var(--shadow-strong)" }}
      >
        {isCurating ? "정거장 준비 중..." : "비우러 가기 →"}
      </Button>

      {queueCount === 0 && (
        <p className="text-center text-sm text-muted-foreground">
          큐가 비어있어요. 먼저 Keep에 키핑해주세요.
        </p>
      )}
    </div>
  );
}

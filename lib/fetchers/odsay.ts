// ODsay 대중교통 길찾기 어댑터 — 좌표 2개 → 환승 포함 최적 경로 + 시간/거리.
// Endpoint: https://api.odsay.com/v1/api/searchPubTransPathT
// 무료 plan (Basic): 5인 이하 스타트업·개인·학생.
// V1 도입 동기: Haversine + 25km/h 평균 추정의 오차 ±15분 한계 해결 (송파↔종로 +21분, 인천공항 -51분).

import { AppError } from "@/lib/errors";
import { FETCHER_TIMEOUT_MS } from "@/lib/constants";

const ODSAY_ENDPOINT = "https://api.odsay.com/v1/api/searchPubTransPathT";

export type SegmentKind = "subway" | "bus" | "walk";

export interface RouteSegment {
  kind: SegmentKind;
  /** 분 */
  sectionTime: number;
  /** 노선 이름 ("3호선", "142", "도보") */
  laneName: string | null;
  /** 지하철 방향 "성수방향" 등 (지하철만) */
  way: string | null;
  /** 출발 역·정류장 이름 (도보는 X) */
  startName: string | null;
  /** 도착 역·정류장 이름 (도보는 X) */
  endName: string | null;
  /** 정거장 수 (지하철·버스만) */
  stationCount: number | null;
}

export interface OdsayRouteResult {
  /** 분 단위 (totalTime은 ODsay에서 이미 분) */
  duration_minutes: number;
  /** km. ODsay totalDistance는 미터라 /1000 후 소수 1자리 */
  distance_km: number;
  /** 환승 포함 정거장 수 */
  station_count: number;
  /** 첫 출발 정거장 (도보 제외) */
  first_station: string | null;
  /** 마지막 도착 정거장 */
  last_station: string | null;
  /** 구간별 segments (지하철/버스/도보 순서대로) */
  segments: RouteSegment[];
}

interface OdsayLane {
  name?: string;
  busNo?: string;
  subwayCode?: number;
  subwayCityCode?: number;
}

interface OdsaySubPath {
  trafficType?: number; // 1=지하철, 2=버스, 3=도보
  sectionTime?: number;
  distance?: number;
  stationCount?: number;
  startName?: string;
  endName?: string;
  way?: string;
  lane?: OdsayLane[];
}

interface OdsayApiResponse {
  result?: {
    path?: Array<{
      info?: {
        totalTime?: number;
        totalDistance?: number;
        totalStationCount?: number;
        firstStartStation?: string;
        lastEndStation?: string;
      };
      subPath?: OdsaySubPath[];
    }>;
  };
  // -98 (700m 이내), -99 (검색결과 없음) 등은 error 필드 또는 result 없음
  error?: { code?: string | number; msg?: string };
}

function parseSegments(subPath: OdsaySubPath[]): RouteSegment[] {
  return subPath.map((sp): RouteSegment => {
    const kind: SegmentKind =
      sp.trafficType === 1
        ? "subway"
        : sp.trafficType === 2
          ? "bus"
          : "walk";
    const lane = sp.lane?.[0];
    const laneName =
      kind === "subway"
        ? (lane?.name ?? null)
        : kind === "bus"
          ? (lane?.busNo ?? lane?.name ?? null)
          : null;
    return {
      kind,
      sectionTime: Math.max(1, Math.round(sp.sectionTime ?? 0)),
      laneName,
      way: kind === "subway" ? (sp.way ?? null) : null,
      startName: sp.startName ?? null,
      endName: sp.endName ?? null,
      stationCount:
        kind === "walk"
          ? null
          : typeof sp.stationCount === "number"
            ? sp.stationCount
            : null,
    };
  });
}

/**
 * 좌표 2개 → 대중교통 최적 경로 시간/거리.
 * 실패 시 AppError throw. 호출자가 Haversine fallback으로 안전망.
 */
export async function fetchOdsayRoute(input: {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
}): Promise<OdsayRouteResult> {
  const apiKey = process.env.ODSAY_API_KEY;
  if (!apiKey) {
    throw new AppError(
      "EXTERNAL_API_ERROR",
      "ODSAY_API_KEY가 설정되지 않았어요.",
    );
  }

  // ODsay는 SX=경도, SY=위도 (lng/lat) 순서 — 우리 lat/lng와 매핑 주의
  // SearchPathType — 1=지하철, 2=버스, 0=전체(default).
  //   default(전체)는 강남↔시청 같은 케이스에 환승 0인 직행 버스를 1순위로 반환하므로 1로 제한.
  // OPT — 0=추천(default), 1=최소시간, 2=최소환승, 3=최소도보.
  //   default(추천)는 시간 최단을 우선해서 동일 호선 직통(2호선 강남→시청 ~18분) 대신
  //   환승 2번 짧은 경로(25분, 사용자 인지엔 더 번거로움)를 추천하는 경우 발생.
  //   2(최소환승) 사용 → 동일 호선이면 직통 우선, 다른 노선이면 환승 적은 경로.
  const params = new URLSearchParams({
    SX: String(input.origin.lng),
    SY: String(input.origin.lat),
    EX: String(input.destination.lng),
    EY: String(input.destination.lat),
    SearchPathType: "1",
    OPT: "2",
    apiKey,
  });
  const url = `${ODSAY_ENDPOINT}?${params.toString()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCHER_TIMEOUT_MS.odsay);

  // ODsay는 등록된 URI(Referer)에서만 호출 허용. server-side fetch는 default
  // Referer를 안 보내므로 명시. NODE_ENV 분기 — dev=localhost, prod=vercel URL.
  // ODsay 마이페이지 등록 URI와 정확히 일치해야 함 (포트 포함/제외 구분 주의).
  const referer =
    process.env.NODE_ENV === "production"
      ? "https://commute-reader-q.vercel.app/"
      : "http://localhost/";

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Referer: referer },
    });
    if (!res.ok) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        `ODsay HTTP ${res.status}`,
      );
    }
    const json = (await res.json()) as OdsayApiResponse;

    if (json.error) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        `ODsay: ${json.error.msg ?? json.error.code ?? "알 수 없는 오류"}`,
      );
    }

    // ODsay는 OPT=2여도 path[]를 환승 최소 순으로 정렬해주지 않음.
    // path[0]은 종종 시간 최단인 환승 3회 경로. 우리는 직접 sort:
    //   1순위: unique 노선 수 (같은 호선 연속 = 1개. 직통 = 최우선)
    //   2순위: totalTime (직통끼리는 짧은 것)
    // 예) 강남↔시청: ODsay path[0]=신분당→3호선→2호선(환승2회 40분)이지만
    //     실제 사용자가 원하는 path[4]=2호선 직통(41분)을 1순위로 끌어올림.
    const paths = json.result?.path ?? [];
    const uniqueLaneCount = (p: { subPath?: OdsaySubPath[] }): number => {
      const lanes = (p.subPath ?? [])
        .filter((sp) => sp.trafficType !== 3)
        .map((sp) => sp.lane?.[0]?.name ?? sp.lane?.[0]?.busNo ?? "")
        .filter(Boolean);
      return new Set(lanes).size;
    };
    paths.sort((a, b) => {
      const la = uniqueLaneCount(a);
      const lb = uniqueLaneCount(b);
      if (la !== lb) return la - lb;
      return (a.info?.totalTime ?? 999) - (b.info?.totalTime ?? 999);
    });
    const path = paths[0];
    const info = path?.info;
    if (!info || typeof info.totalTime !== "number") {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        "ODsay 경로 결과가 비어있어요 (700m 이내·검색 불가 등).",
      );
    }

    const segments = path.subPath ? parseSegments(path.subPath) : [];

    // duration_minutes — 지하철·버스 sectionTime만 합산 (도보·환승대기 제외).
    // 사용자 결정 2026-05-25: "지하철 사용 시간만"이 시간 박스 기준.
    // segments가 비어있으면 totalTime fallback (안전망).
    const transitMinutes = segments
      .filter((s) => s.kind !== "walk")
      .reduce((sum, s) => sum + s.sectionTime, 0);
    const durationMinutes =
      transitMinutes > 0 ? transitMinutes : Math.max(1, Math.round(info.totalTime));

    return {
      duration_minutes: durationMinutes,
      distance_km:
        Math.round(((info.totalDistance ?? 0) / 1000) * 10) / 10,
      station_count: info.totalStationCount ?? 0,
      first_station: info.firstStartStation ?? null,
      last_station: info.lastEndStation ?? null,
      segments,
    };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === "AbortError";
    if (isAbort) {
      throw new AppError(
        "EXTERNAL_API_TIMEOUT",
        "ODsay 응답이 시간 안에 오지 않았어요.",
      );
    }
    if (err instanceof AppError) throw err;
    throw new AppError("EXTERNAL_API_ERROR", "ODsay 호출 실패");
  } finally {
    clearTimeout(timer);
  }
}

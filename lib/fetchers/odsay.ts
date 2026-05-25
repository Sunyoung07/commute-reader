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
  // SearchPathType=3 — 지하철만. default(0=전체)는 시간 최단인 직행 버스를 우선 반환해
  // 강남↔시청 같은 케이스에서 2호선 18분 대신 402번 버스 21정거장 39분이 나오는 문제 차단.
  // 제품 정체성 "출퇴근 지하철"과도 일관.
  const params = new URLSearchParams({
    SX: String(input.origin.lng),
    SY: String(input.origin.lat),
    EX: String(input.destination.lng),
    EY: String(input.destination.lat),
    SearchPathType: "3",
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
      ? "https://commute-reader.vercel.app/"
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

    const path = json.result?.path?.[0];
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

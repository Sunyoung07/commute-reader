// ODsay 대중교통 길찾기 어댑터 — 좌표 2개 → 환승 포함 최적 경로 + 시간/거리.
// Endpoint: https://api.odsay.com/v1/api/searchPubTransPathT
// 무료 plan (Basic): 5인 이하 스타트업·개인·학생.
// V1 도입 동기: Haversine + 25km/h 평균 추정의 오차 ±15분 한계 해결 (송파↔종로 +21분, 인천공항 -51분).

import { AppError } from "@/lib/errors";
import { FETCHER_TIMEOUT_MS } from "@/lib/constants";

const ODSAY_ENDPOINT = "https://api.odsay.com/v1/api/searchPubTransPathT";

export interface OdsayRouteResult {
  /** 분 단위 (totalTime은 ODsay에서 이미 분) */
  duration_minutes: number;
  /** km. ODsay totalDistance는 미터라 /1000 후 소수 1자리 */
  distance_km: number;
  /** 환승 포함 정거장 수 */
  station_count: number;
}

interface OdsayApiResponse {
  result?: {
    path?: Array<{
      info?: {
        totalTime?: number;
        totalDistance?: number;
        totalStationCount?: number;
      };
    }>;
  };
  // -98 (700m 이내), -99 (검색결과 없음) 등은 error 필드 또는 result 없음
  error?: { code?: string | number; msg?: string };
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
  const params = new URLSearchParams({
    SX: String(input.origin.lng),
    SY: String(input.origin.lat),
    EX: String(input.destination.lng),
    EY: String(input.destination.lat),
    apiKey,
  });
  const url = `${ODSAY_ENDPOINT}?${params.toString()}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCHER_TIMEOUT_MS.odsay);

  try {
    const res = await fetch(url, { signal: controller.signal });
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

    return {
      duration_minutes: Math.max(1, Math.round(info.totalTime)),
      distance_km:
        Math.round(((info.totalDistance ?? 0) / 1000) * 10) / 10,
      station_count: info.totalStationCount ?? 0,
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

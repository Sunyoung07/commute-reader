// 카카오맵 어댑터 — 주소 검색 (좌표 변환).
//
// v0.2 (2026-05-25): getRouteDuration에 ODsay 우선 + Haversine fallback 도입.
//   카카오 주소 API로 좌표 변환 → ODsay로 환승 포함 정확한 시간 → 실패 시 Haversine 추정.
//   ODsay 오차 ±2~3분, Haversine 오차 ±15분.
// v0.1 (기존): 카카오 모빌리티 API 비즈니스 인증 부담 → Haversine만 사용.

import { AppError } from "@/lib/errors";
import { FETCHER_TIMEOUT_MS } from "@/lib/constants";
import { estimateTransitMinutes, haversineKm } from "@/lib/utils/distance";
import {
  fetchOdsayRoute,
  type RouteSegment,
} from "@/lib/fetchers/odsay";

const KAKAO_ADDRESS_URL =
  "https://dapi.kakao.com/v2/local/search/address.json";
const KAKAO_KEYWORD_URL = "https://dapi.kakao.com/v2/local/search/keyword.json";

export type Coordinates = {
  lat: number;
  lng: number;
  /** 표시·저장용 합성 (예: "강남역 2호선 (서울 강남구 강남대로 396)") */
  address: string;
  /** v1.13 — 자동완성 드롭다운 2행 + 노선 chip 분리 표시용. searchPlaces만 채움 */
  placeName?: string;
  roadAddress?: string;
  /** category_name (예: "교통,수송 > 지하철,전철 > 수도권 2호선") */
  categoryName?: string;
};

export type RouteResult = {
  origin: Coordinates;
  destination: Coordinates;
  duration_minutes: number;
  distance_km: number;
  /** 시간 산출 알고리즘. UI에서 신뢰도 framing 가능 */
  source: "odsay" | "haversine";
  /** ODsay 시만 — 환승 구간 상세 */
  segments?: RouteSegment[];
  /** ODsay 시만 — 첫 정거장·마지막 정거장 (도보 제외) */
  first_station?: string | null;
  last_station?: string | null;
};

function requireKakaoKey(): string {
  const key = process.env.KAKAO_REST_API_KEY;
  if (!key) {
    throw new AppError(
      "INTERNAL_ERROR",
      "KAKAO_REST_API_KEY가 설정되지 않았어요."
    );
  }
  return key;
}

/**
 * 주소 문자열 → 좌표.
 * 정확한 주소 우선 시도, 실패 시 키워드 검색으로 fallback (지명·랜드마크 등).
 */
export async function searchAddress(query: string): Promise<Coordinates> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new AppError("VALIDATION_ERROR", "주소를 입력해주세요.");
  }

  const apiKey = requireKakaoKey();
  const headers = { Authorization: `KakaoAK ${apiKey}` };

  const fetchKakao = async (url: string) => {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      FETCHER_TIMEOUT_MS.kakao
    );
    try {
      const res = await fetch(url, { signal: controller.signal, headers });
      if (!res.ok) {
        throw new AppError(
          "EXTERNAL_API_ERROR",
          `카카오 검색 실패: HTTP ${res.status}`
        );
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    // 1) 주소 검색 시도
    const addrJson = await fetchKakao(
      `${KAKAO_ADDRESS_URL}?query=${encodeURIComponent(trimmed)}`
    );
    const addrDoc = addrJson.documents?.[0];
    if (addrDoc) {
      return {
        lat: parseFloat(addrDoc.y),
        lng: parseFloat(addrDoc.x),
        address: addrDoc.address_name ?? trimmed,
      };
    }

    // 2) 주소로 못 찾으면 키워드 검색 (지명·랜드마크 등)
    const kwJson = await fetchKakao(
      `${KAKAO_KEYWORD_URL}?query=${encodeURIComponent(trimmed)}`
    );
    const kwDoc = kwJson.documents?.[0];
    if (kwDoc) {
      return {
        lat: parseFloat(kwDoc.y),
        lng: parseFloat(kwDoc.x),
        address: kwDoc.place_name ?? trimmed,
      };
    }

    throw new AppError(
      "VALIDATION_ERROR",
      `'${trimmed}' 주소를 찾을 수 없어요. 다른 표현으로 시도해보세요.`
    );
  } catch (e) {
    const isAbort = e instanceof DOMException && e.name === "AbortError";
    if (isAbort) {
      throw new AppError(
        "EXTERNAL_API_TIMEOUT",
        "주소 검색이 너무 오래 걸려요. 다시 시도해주세요."
      );
    }
    if (e instanceof AppError) throw e;
    throw new AppError("EXTERNAL_API_ERROR", "주소 검색에 실패했어요.");
  }
}

/**
 * 키워드 검색 — 자동완성용. 지명·POI·주소 모두 잡음. 최대 limit개.
 * categoryGroupCode: "SW8" 지정 시 지하철역만 (자주 사용 카테고리: BK9=은행, SW8=지하철역).
 */
export async function searchPlaces(
  query: string,
  limit = 10,
  categoryGroupCode?: string,
): Promise<Coordinates[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const apiKey = requireKakaoKey();
  const headers = { Authorization: `KakaoAK ${apiKey}` };
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    FETCHER_TIMEOUT_MS.kakao
  );

  try {
    const url = new URL(KAKAO_KEYWORD_URL);
    url.searchParams.set("query", trimmed);
    url.searchParams.set("size", String(limit));
    if (categoryGroupCode) {
      url.searchParams.set("category_group_code", categoryGroupCode);
    }
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers,
    });
    if (!res.ok) {
      throw new AppError(
        "EXTERNAL_API_ERROR",
        `카카오 검색 실패: HTTP ${res.status}`
      );
    }
    const json = (await res.json()) as {
      documents?: Array<{
        x: string;
        y: string;
        place_name?: string;
        address_name?: string;
        road_address_name?: string;
        category_name?: string;
      }>;
    };
    return (json.documents ?? []).map((d) => ({
      lat: parseFloat(d.y),
      lng: parseFloat(d.x),
      address:
        d.place_name && d.address_name
          ? `${d.place_name} (${d.address_name})`
          : d.place_name ?? d.road_address_name ?? d.address_name ?? trimmed,
      placeName: d.place_name,
      roadAddress: d.road_address_name ?? d.address_name,
      categoryName: d.category_name,
    }));
  } catch (e) {
    const isAbort = e instanceof DOMException && e.name === "AbortError";
    if (isAbort) {
      throw new AppError(
        "EXTERNAL_API_TIMEOUT",
        "검색이 너무 오래 걸려요. 다시 시도해주세요."
      );
    }
    if (e instanceof AppError) throw e;
    throw new AppError("EXTERNAL_API_ERROR", "검색에 실패했어요.");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 좌표 2개 → 시간 산출 (좌표 변환 skip).
 * 자동완성으로 이미 좌표 받은 경우 사용.
 */
export async function getRouteFromCoords(
  origin: Coordinates,
  destination: Coordinates
): Promise<RouteResult> {
  return computeRoute(origin, destination);
}

/**
 * 출발지·도착지 주소 → 좌표 변환 + 시간 산출.
 * ODsay 우선 (환승 포함 정확한 대중교통 시간) → 실패 시 Haversine fallback (직선 + 25km/h 추정).
 */
export async function getRouteDuration(
  originQuery: string,
  destinationQuery: string
): Promise<RouteResult> {
  const [origin, destination] = await Promise.all([
    searchAddress(originQuery),
    searchAddress(destinationQuery),
  ]);
  return computeRoute(origin, destination);
}

async function computeRoute(
  origin: Coordinates,
  destination: Coordinates
): Promise<RouteResult> {

  // computeRoute 내부 — 1) ODsay 우선 → 2) Haversine fallback
  try {
    const odsay = await fetchOdsayRoute({ origin, destination });
    return {
      origin,
      destination,
      duration_minutes: odsay.duration_minutes,
      distance_km: odsay.distance_km,
      source: "odsay",
      segments: odsay.segments,
      first_station: odsay.first_station,
      last_station: odsay.last_station,
    };
  } catch (err) {
    // 2) ODsay 실패 → Haversine fallback (안전망)
    // 실패 사유: ODSAY_API_KEY 미설정, 700m 이내, 검색 결과 없음, timeout 등
    console.warn(
      "[kakao-map] ODsay 실패, Haversine fallback:",
      err instanceof Error ? err.message : err,
    );
    const km = haversineKm(origin, destination);
    return {
      origin,
      destination,
      duration_minutes: estimateTransitMinutes(km),
      distance_km: Math.round(km * 10) / 10,
      source: "haversine",
    };
  }
}

// 좌표 간 거리·이동시간 계산 — pure 함수, client·server 양쪽에서 import 가능.
// kakao-map 어댑터에서 분리 (fetchers는 server-only 약속).

export type LatLng = { lat: number; lng: number };

/**
 * Haversine 공식 — 두 좌표 간 직선 거리 (km).
 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * 도시 대중교통 추정 시간 (분).
 * V1 공식: 25km/h(지하철 평균에 가깝게) + 환승·대기 +3분 (보수적). 최소 5분.
 * V2 계획: 서울 열린데이터광장 / GitHub 지하철 그래프 JSON으로 진짜 라우팅 (build-log V2 메모).
 */
export function estimateTransitMinutes(km: number): number {
  return Math.max(5, Math.round((km / 25) * 60 + 3));
}

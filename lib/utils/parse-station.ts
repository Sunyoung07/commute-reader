// 카카오 keyword API 응답 → 자동완성 드롭다운 2행 + 노선 chip용 분리.
// place_name 예: "강남역 2호선", "강남역", "신논현역 9호선"
// category_name 예: "교통,수송 > 지하철,전철 > 수도권 2호선" 또는 "... > 수도권 2호선, 신분당선"
// roadAddress 예: "서울 강남구 강남대로 396"

export interface StationDisplay {
  /** 역명만 (예: "강남역") */
  name: string;
  /** 노선 list (예: ["2호선", "신분당선"]). 빈 배열 가능. */
  lines: string[];
  /** 도로명/지번 주소 (없으면 "") */
  address: string;
}

/**
 * place_name + category_name + roadAddress → 분리 display.
 * - lines는 place_name 또는 category_name에서 추출
 * - 노선 정규식: "N호선" / "신분당선" / "공항철도" / "경의중앙선" / "수인분당선" / "분당선" / "GTX-A" 등
 */
export function parseStationDisplay(input: {
  placeName?: string;
  categoryName?: string;
  roadAddress?: string;
  fallbackAddress?: string;
}): StationDisplay {
  const pName = input.placeName ?? "";
  const cName = input.categoryName ?? "";

  // 1) place_name에서 역명 추출 (첫 토큰. "역" 포함이면 그대로, 아니면 첫 토큰)
  // "강남역 2호선" → name="강남역", remainder="2호선"
  const pTokens = pName.trim().split(/\s+/);
  const name = pTokens[0] ?? pName;
  const placeRemainder = pTokens.slice(1).join(" ");

  // 2) lines 추출 — place_name remainder + category_name 두 소스 합치기, 중복 제거
  const linePattern =
    /(\d+호선|신분당선|분당선|수인분당선|경의중앙선|공항철도|경춘선|우이신설선|김포골드라인|서해선|GTX-[A-Z]|에버라인|용인경전철|의정부경전철|인천1호선|인천2호선)/g;

  const combined = `${placeRemainder} ${cName}`.replace(/수도권\s*/g, "");
  const matches = combined.match(linePattern) ?? [];
  const lines = Array.from(new Set(matches));

  // 3) address — road_address_name 우선, fallback fallbackAddress
  const address = input.roadAddress ?? input.fallbackAddress ?? "";

  return { name, lines, address };
}

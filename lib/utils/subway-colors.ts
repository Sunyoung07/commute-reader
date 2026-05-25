// 서울 수도권 지하철 공식 노선 색·이름 정규화.
// ODsay 응답의 raw lane.name (예: "수도권 9호선(급행)") → display name + color.

export interface LaneInfo {
  /** 표시용 이름 (예: "9호선") */
  name: string;
  /** 급행·일반 구분 */
  isExpress: boolean;
  /** 공식 노선색 (hex). 없으면 fallback tang. */
  color: string;
}

// 노선명 → 공식 색 (서울교통공사 2026 기준)
const LINE_COLORS: Record<string, string> = {
  "1호선": "#0052A4",
  "2호선": "#00A84D",
  "3호선": "#EF7C1C",
  "4호선": "#00A4E3",
  "5호선": "#996CAC",
  "6호선": "#CD7C2F",
  "7호선": "#747F00",
  "8호선": "#E6186C",
  "9호선": "#BDB092",
  분당선: "#FABE00",
  신분당선: "#D4003B",
  경의중앙선: "#77C4A3",
  공항철도: "#0090D2",
  경춘선: "#178C72",
  수인분당선: "#FABE00",
  우이신설선: "#B7C452",
  김포골드라인: "#AD8605",
  서해선: "#81A93B",
  "GTX-A": "#9F6F09",
};

const FALLBACK_COLOR = "#FF5A1F"; // tang

/**
 * ODsay raw lane.name 정규화 — "수도권" 접두사 제거, "(급행)" 분리.
 */
export function normalizeLane(raw: string | null | undefined): LaneInfo {
  if (!raw) return { name: "", isExpress: false, color: FALLBACK_COLOR };

  let name = raw.replace(/^수도권\s*/, "").trim();
  let isExpress = false;

  // "(급행)", "(직행)", "급행", "직행" 패턴 분리
  const expressMatch = name.match(/\s*[(（]?\s*(급행|직행|특급)\s*[)）]?\s*$/);
  if (expressMatch) {
    isExpress = true;
    name = name.slice(0, expressMatch.index).trim();
  }

  const color = LINE_COLORS[name] ?? FALLBACK_COLOR;
  return { name, isExpress, color };
}

/**
 * 노선 chip 표시용 짧은 라벨 (예: "9호선" → "9").
 * "신분당선" 같은 비숫자 라인은 그대로.
 */
export function laneShortLabel(name: string): string {
  const match = name.match(/^(\d+)호선$/);
  return match ? match[1] : name;
}

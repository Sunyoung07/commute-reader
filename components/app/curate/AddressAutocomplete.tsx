"use client";
/* eslint-disable react-hooks/set-state-in-effect */
// debounce·outside-click·fetch가 본질적으로 effect-driven이므로 룰 disable.

// 주소·지명 자동완성 input — debounced 검색 + 드롭다운.
// 카카오 키워드 검색 API 활용.

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { parseStationDisplay } from "@/lib/utils/parse-station";
import {
  normalizeLane,
  laneShortLabel,
} from "@/lib/utils/subway-colors";

export type Place = {
  lat: number;
  lng: number;
  address: string;
  placeName?: string;
  roadAddress?: string;
  categoryName?: string;
};

interface AddressAutocompleteProps {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  onSelect: (place: Place) => void;
  placeholder?: string;
  disabled?: boolean;
  /** 카카오 category_group_code 필터 (예: "SW8" 지하철역). v1.12 — 역 한정 검색 */
  categoryGroupCode?: string;
  /** dropdown anchor 방향. 2열 grid에서 좁은 input에 dropdown이 잘리는 것 방지용. v1.13.
   *  'left' (default) — 좌측 anchor + 우측으로 펼침 (출발지 input에 적합)
   *  'right' — 우측 anchor + 좌측으로 펼침 (도착지 input에 적합)
   *  넓이는 sibling input + gap까지 합쳐서 사용 (style의 width). */
  dropdownAlign?: "left" | "right";
  /** dropdown width override. default '100%' (input 너비만). 2열 모드에서 'calc(200% + 0.5rem)' 등으로 확장. */
  dropdownWidth?: string;
}

const DEBOUNCE_MS = 300;
const MIN_QUERY_LEN = 2;

export function AddressAutocomplete({
  id,
  value,
  onChange,
  onSelect,
  placeholder,
  disabled,
  categoryGroupCode,
  dropdownAlign = "left",
  dropdownWidth,
}: AddressAutocompleteProps) {
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  // 사용자가 결과를 클릭으로 선택했는지 추적 — 그 직후 fetch 트리거 차단
  const justSelectedRef = useRef(false);

  useEffect(() => {
    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return;
    }
    const trimmed = value.trim();
    if (trimmed.length < MIN_QUERY_LEN) {
      setResults([]);
      setOpen(false);
      return;
    }
    const handle = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/places/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            q: trimmed,
            ...(categoryGroupCode ? { categoryGroupCode } : {}),
          }),
        });
        if (!res.ok) {
          setResults([]);
          return;
        }
        const json = await res.json();
        setResults(json.data ?? []);
        setOpen(true);
        setHighlighted(0);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [value, categoryGroupCode]);

  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const selectPlace = (place: Place) => {
    justSelectedRef.current = true;
    // input value는 짧은 placeName(예: "고속터미널역 9호선")만 사용.
    // 합성 address("...(서울 서초구 반포동 19-11)")는 좌표 set 후 카카오 재검색 실패하므로 input에는 넣지 않음.
    // 좌표는 onSelect로 그대로 set.
    onChange(place.placeName ?? place.address);
    onSelect(place);
    setOpen(false);
    setResults([]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const place = results[highlighted];
      if (place) selectPlace(place);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => {
          if (results.length > 0) setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
      />
      {open && (loading || results.length > 0) && (
        <div
          className="absolute top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-xl border border-divider bg-surface-card shadow-lg"
          style={{
            ...(dropdownAlign === "right" ? { right: 0 } : { left: 0 }),
            width: dropdownWidth ?? "100%",
          }}
        >
          {loading && results.length === 0 ? (
            <div className="px-3 py-3 text-meta text-text-muted">
              검색 중...
            </div>
          ) : (
            results.map((p, i) => {
              const display = parseStationDisplay({
                placeName: p.placeName,
                categoryName: p.categoryName,
                roadAddress: p.roadAddress,
                fallbackAddress: p.address,
              });
              return (
                <button
                  key={`${p.lat},${p.lng},${i}`}
                  type="button"
                  onClick={() => selectPlace(p)}
                  onMouseEnter={() => setHighlighted(i)}
                  className={`flex w-full items-center gap-2 border-b border-divider px-3 py-2.5 text-left last:border-b-0 hover:bg-surface-base ${
                    i === highlighted ? "bg-surface-base" : ""
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="truncate text-body font-semibold text-text-primary">
                      {display.name || p.address}
                    </div>
                    {display.address && (
                      <div className="truncate text-meta text-text-muted">
                        {display.address}
                      </div>
                    )}
                  </div>
                  {display.lines.length > 0 && (
                    <div className="flex shrink-0 gap-1">
                      {display.lines.slice(0, 3).map((rawLine) => {
                        const lane = normalizeLane(rawLine);
                        return (
                          <span
                            key={rawLine}
                            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-caption font-bold text-white"
                            style={{ background: lane.color }}
                            aria-hidden
                          >
                            {laneShortLabel(lane.name)}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

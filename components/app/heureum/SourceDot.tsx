"use client";

// SourceDot — URL 출처를 시각화하는 dot.
// youtube → 빨간 ▶ 글리프 (브랜드 컬러)
// 그 외 → Google favicon (브랜드 본연)
// 로드 실패 → tang ↗ glyph (fallback)
// Anchor §7.2 참조.

import { useState } from "react";
import { detectContentType } from "@/lib/utils/url";
import { faviconUrl } from "@/lib/utils/source-from-url";

interface SourceDotProps {
  url: string;
  /** 픽셀. default 22. */
  size?: number;
  className?: string;
}

export function SourceDot({ url, size = 22, className = "" }: SourceDotProps) {
  const [imgError, setImgError] = useState(false);
  const isYoutube = detectContentType(url) === "youtube";

  const baseStyle = {
    width: size,
    height: size,
  };

  // 1. YouTube — 빨간 배경 + ▶ 글리프
  if (isYoutube) {
    return (
      <span
        aria-label="YouTube"
        className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
        style={{ ...baseStyle, background: "#FF0000" }}
      >
        <PlayGlyph size={size * 0.5} />
      </span>
    );
  }

  // 2. Favicon
  const favicon = faviconUrl(url, 64);
  if (favicon && !imgError) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-divider bg-surface-card ${className}`}
        style={baseStyle}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={favicon}
          alt=""
          width={size - 6}
          height={size - 6}
          loading="lazy"
          onError={() => setImgError(true)}
          style={{ display: "block" }}
        />
      </span>
    );
  }

  // 3. Fallback — tang ↗ glyph
  return (
    <span
      aria-label="Link"
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`}
      style={{ ...baseStyle, background: "var(--tang)" }}
    >
      <ArrowGlyph size={size * 0.55} />
    </span>
  );
}

function PlayGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="#fff"
      aria-hidden="true"
    >
      <path d="M5 3v10l8-5z" />
    </svg>
  );
}

function ArrowGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 9L9 3M9 3H4.5M9 3V7.5"
        stroke="var(--paper)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

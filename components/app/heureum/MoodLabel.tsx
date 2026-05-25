"use client";

// MoodLabel — 시간대별 무드 caption ("출근길이에요 · 오전 8:14").
// SSR 시 null (mount 후 표시 — hydration mismatch 회피). 30초마다 갱신.

import { useEffect, useState } from "react";
import { moodFromDate, type Mood } from "@/lib/utils/mood";

interface MoodLabelProps {
  className?: string;
}

export function MoodLabel({ className = "" }: MoodLabelProps) {
  const [mood, setMood] = useState<Mood | null>(null);

  // SSR hydration 회피: mount 후에만 mood 결정. 30초마다 갱신.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMood(moodFromDate());
    const id = window.setInterval(() => setMood(moodFromDate()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!mood) {
    // SSR + 첫 paint: 빈 자리만 차지 (layout shift 최소화)
    return (
      <span
        className={`inline-block h-[1em] ${className}`}
        aria-hidden
      />
    );
  }

  return (
    <span
      className={`text-meta text-text-muted ${className}`}
      suppressHydrationWarning
    >
      {mood.label}
    </span>
  );
}

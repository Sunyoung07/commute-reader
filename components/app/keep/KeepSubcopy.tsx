"use client";

// Keep 페이지 헤드라인 아래 mood-aware 부제.
// MoodLabel과 같은 시간 기준 mood로 카피 전환 — "퇴근길이에요" + "이번 출근길에" 충돌 회피.
// SSR 시 mood-agnostic DEFAULT, mount 후 mood-aware로 (suppressHydrationWarning).

import { useEffect, useState } from "react";
import { moodFromDate, type Mood } from "@/lib/utils/mood";

interface KeepSubcopyProps {
  count: number;
}

const COPY: Record<Mood["kind"], { empty: string; queued: string }> = {
  morning: {
    empty: "이번 출근길 전에 가볍게 쌓아둘까요?",
    queued: "이번 출근길에 가볍게?",
  },
  evening: {
    empty: "이번 퇴근길 전에 가볍게 쌓아둘까요?",
    queued: "이번 퇴근길에 가볍게?",
  },
  weekend: {
    empty: "주말에 천천히 쌓아둘까요?",
    queued: "주말에 가볍게?",
  },
  afternoon: {
    empty: "이동 시간 전에 가볍게 쌓아둘까요?",
    queued: "다음 이동에 가볍게?",
  },
};

const DEFAULT = COPY.afternoon;

export function KeepSubcopy({ count }: KeepSubcopyProps) {
  const [mood, setMood] = useState<Mood | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMood(moodFromDate());
    const id = window.setInterval(() => setMood(moodFromDate()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const copy = mood ? COPY[mood.kind] : DEFAULT;
  const text = count === 0 ? copy.empty : copy.queued;

  return (
    <p className="text-meta text-text-muted" suppressHydrationWarning>
      {text}
    </p>
  );
}

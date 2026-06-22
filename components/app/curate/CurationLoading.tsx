// 큐레이션 생성(~30-40초) 동안의 전체화면 로딩 오버레이.
// Heureum 메타포: 흐르는 트랙 + playhead가 정거장을 통과 + 로테이팅 카피.
// Anchor §8(전환)·§9(카피 톤: -요체·청유형·경쾌) 반영.

"use client";

import { useEffect, useState } from "react";
import { Track } from "@/components/app/heureum/Track";

interface CurationLoadingProps {
  minutes: number;
  count: number;
}

const STEP_MS = 650; // playhead 정거장 통과 간격
const MSG_MS = 2800; // 카피 순환 간격

export function CurationLoading({ minutes, count }: CurationLoadingProps) {
  const stations = Math.max(1, count);
  const messages = [
    "출발 준비 중이에요",
    "콘텐츠를 정거장에 세우는 중",
    `${minutes}분에 맞춰 덜어내는 중`,
    "핵심만 남기는 중",
    "거의 도착했어요",
  ];

  const [reduced, setReduced] = useState(false);
  const [step, setStep] = useState(0);
  const [msg, setMsg] = useState(0);

  useEffect(() => {
    setReduced(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  // playhead 진행 — reduced motion이면 정지(중앙 고정)
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      setStep((s) => (s >= stations ? 0 : s + 1));
    }, STEP_MS);
    return () => clearInterval(id);
  }, [reduced, stations]);

  // 카피 순환
  useEffect(() => {
    const id = setInterval(() => {
      setMsg((m) => (m + 1) % messages.length);
    }, MSG_MS);
    return () => clearInterval(id);
  }, [messages.length]);

  const current = reduced ? Math.floor(stations / 2) : step;

  return (
    <div
      className="heureum-overlay-in fixed inset-0 z-50 flex flex-col items-center justify-center gap-7 bg-surface-base px-8"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="w-full max-w-[280px]">
        <div className="relative overflow-hidden rounded-full py-1">
          <Track items={stations} current={current} height={16} />
          {!reduced && <div className="heureum-track-flow" aria-hidden />}
        </div>
      </div>

      <div className="flex flex-col items-center gap-1.5 text-center">
        <p
          key={msg}
          className="heureum-msg-in text-lead font-semibold text-text-primary"
        >
          {messages[msg]}
        </p>
        <p
          className="text-meta text-text-muted"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          약 {minutes}분 · {count}개 비우는 중
        </p>
      </div>
    </div>
  );
}

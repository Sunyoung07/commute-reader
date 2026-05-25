"use client";

// 모든 카드 소화 후 표시되는 종료 화면.
// Heureum 시안: "방금 비웠어요 / 후련하죠?" hero + 큐 변화 박스(before→after, 점선 흔적)
// + 세션 통계 + CTA 두 개. 주간 차트는 V2 (데이터 부재).

import { useRouter } from "next/navigation";
import { Track } from "@/components/app/heureum/Track";

interface ReaderEndScreenProps {
  total: number;
  readCount: number;
  skippedCount: number;
  timeBoxMinutes: number;
  /** reader 진입 직전 큐에 있던 keep 수 (= after + 비워낸 수) */
  queueCountBefore: number;
  /** 지금 큐에 남은 keep 수 */
  queueCountAfter: number;
}

export function ReaderEndScreen({
  total,
  readCount,
  skippedCount,
  timeBoxMinutes,
  queueCountBefore,
  queueCountAfter,
}: ReaderEndScreenProps) {
  const router = useRouter();
  const emptied = readCount + skippedCount;
  // dot pile은 before 기준. cap 12 (시안 grid 가독성).
  const dotsTotal = Math.min(queueCountBefore, 12);
  const dotsEmptied = Math.min(emptied, dotsTotal);

  return (
    <div className="space-y-6">
      {/* 완료 Track */}
      <Track items={total} current={total} height={16} />

      {/* Hero */}
      <div>
        <div className="text-meta text-text-muted">방금 비웠어요</div>
        <h1
          className="mt-1 font-bold tracking-tight text-text-primary"
          style={{
            fontSize: "var(--text-hero)",
            lineHeight: 1.02,
            letterSpacing: "-1.5px",
            textWrap: "balance",
          }}
        >
          비웠어요.
        </h1>
      </div>

      {/* 큐 변화 박스 */}
      {queueCountBefore > 0 && (
        <div className="space-y-4 rounded-2xl border border-divider bg-surface-card p-5">
          <div className="text-caption font-bold uppercase tracking-[0.9px] text-text-muted">
            큐 변화
          </div>
          <div className="flex items-center gap-3">
            {/* before */}
            <div className="flex-1 text-center">
              <div
                className="font-bold leading-none text-text-muted"
                style={{
                  fontSize: "2rem",
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: "-1px",
                  textDecoration: "line-through",
                  textDecorationThickness: "2px",
                }}
              >
                {queueCountBefore}
              </div>
              <div className="mt-1 text-meta text-text-muted">들어올 때</div>
            </div>
            <div className="text-xl font-bold text-accent-fg">→</div>
            {/* after */}
            <div className="flex-1 text-center">
              <div
                className="font-bold leading-none text-accent-fg"
                style={{
                  fontSize: "2.5rem",
                  fontVariantNumeric: "tabular-nums",
                  letterSpacing: "-1.2px",
                }}
              >
                {queueCountAfter}
              </div>
              <div className="mt-1 text-meta text-text-muted">지금</div>
            </div>
          </div>

          {/* dot pile — 비워낸 자리는 점선 흔적 */}
          {dotsTotal > 0 && (
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${dotsTotal}, 1fr)` }}
              aria-hidden
            >
              {Array.from({ length: dotsTotal }).map((_, i) => {
                const isEmptied = i < dotsEmptied;
                return (
                  <div
                    key={i}
                    className="h-2.5 rounded-full transition-all"
                    style={{
                      background: isEmptied ? "transparent" : "var(--ink)",
                      border: isEmptied
                        ? "1.5px dashed var(--tang)"
                        : "none",
                      opacity: isEmptied ? 0.55 : 1,
                    }}
                  />
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between text-meta">
            <span>
              <span className="font-semibold text-accent-fg">
                −{emptied}개
              </span>{" "}
              비워냈음
            </span>
            <span className="text-text-muted">
              {queueCountAfter}개 남음
            </span>
          </div>
        </div>
      )}

      {/* 세션 통계 */}
      <div className="grid grid-cols-3 divide-x divide-divider rounded-xl border border-divider bg-surface-card py-3">
        <Stat value={timeBoxMinutes} unit="분" label="이번 세션" />
        <Stat value={total} unit="개" label="콘텐츠" />
        <Stat value={readCount} unit="개" label="다 읽음" />
      </div>

      {skippedCount > 0 && (
        <div className="text-center text-meta text-text-muted">
          스킵 {skippedCount}개
        </div>
      )}

      {/* 시안 §1099 — 큐에 남은 콘텐츠 다음 출퇴근 추천 (queueCountAfter > 0 시) */}
      {queueCountAfter > 0 && (
        <p className="text-center text-meta text-text-muted">
          큐에 {queueCountAfter}개가 남아 있어요. 다음 출퇴근에{" "}
          <span className="font-semibold text-accent-fg">
            {Math.min(4, queueCountAfter)}개
          </span>
          정도 더?
        </p>
      )}

      {/* CTA */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => router.push("/keep")}
          className="flex-1 rounded-2xl border border-divider bg-surface-card px-4 py-3.5 text-body font-semibold text-text-primary transition-opacity hover:opacity-80"
        >
          오늘은 여기까지
        </button>
        <button
          type="button"
          onClick={() => router.push("/curate")}
          className="flex-[1.2] rounded-2xl bg-accent-bg px-4 py-3.5 text-body font-bold text-text-on-accent transition-opacity hover:opacity-90"
          style={{ boxShadow: "var(--shadow-strong)" }}
        >
          한 개 더 →
        </button>
      </div>
    </div>
  );
}

function Stat({
  value,
  unit,
  label,
}: {
  value: number;
  unit: string;
  label: string;
}) {
  return (
    <div className="text-center">
      <div className="text-caption font-bold uppercase tracking-[0.5px] text-text-muted">
        {label}
      </div>
      <div className="mt-1 inline-flex items-baseline gap-0.5">
        <span
          className="font-bold leading-none text-text-primary"
          style={{
            fontSize: "1.375rem",
            fontVariantNumeric: "tabular-nums",
            letterSpacing: "-0.4px",
          }}
        >
          {value}
        </span>
        <span className="text-meta text-text-secondary">{unit}</span>
      </div>
    </div>
  );
}

// Keep 큐 상태 — 한도 임박/도달 시에만 표시.
// 평시 카운트는 페이지 헤드라인 "N개가 쌓여 있어요"가 담당.
// Heureum 톤: tang-soft + accent-fg (raw red/amber 색 X).

import { cn } from "@/lib/utils";

interface KeepStatusCounterProps {
  count: number;
  hardLimit: number;
  softWarn: number;
}

export function KeepStatusCounter({
  count,
  hardLimit,
  softWarn,
}: KeepStatusCounterProps) {
  const isHard = count >= hardLimit;
  const isSoft = !isHard && count >= softWarn;

  // 평시엔 위젯 자체를 표시하지 않음 (헤드라인이 카운트 담당)
  if (!isHard && !isSoft) return null;

  return (
    <div
      className={cn(
        "rounded-2xl border bg-accent-bg-soft px-4 py-3",
        isHard ? "border-accent-fg" : "border-divider"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-meta font-semibold text-accent-fg">
          {isHard ? "큐가 가득 찼어요" : "곧 한도예요"}
        </span>
        <span
          className="text-caption font-bold tracking-[0.5px] text-text-secondary"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {count} / {hardLimit}
        </span>
      </div>
      <p className="mt-1 text-meta text-text-secondary">
        {isHard
          ? "비워야 더 키핑할 수 있어요."
          : "다음 이동 때 가볍게 비워볼까요?"}
      </p>
    </div>
  );
}

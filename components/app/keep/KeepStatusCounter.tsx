// Keep 큐 상태 표시 — 현재 N / 한도. 12 이상 노란색, 15 이상 빨간색.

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

  return (
    <div
      className={cn(
        "rounded-md border px-3 py-2 text-sm",
        isHard && "border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100",
        isSoft && "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100",
        !isSoft && !isHard && "border-muted bg-muted/30 text-muted-foreground"
      )}
    >
      <div className="flex items-center justify-between">
        <span>큐</span>
        <span className="font-mono">
          {count} / {hardLimit}
        </span>
      </div>
      {isSoft && (
        <p className="mt-1 text-xs">
          곧 한도예요. 다음 이동 때 한 번 큐레이션을 돌려보세요.
        </p>
      )}
      {isHard && (
        <p className="mt-1 text-xs">
          큐가 가득 찼어요. 지금 큐레이션을 시작해 콘텐츠를 소화하세요.
        </p>
      )}
    </div>
  );
}

// 진행도 + 남은 시간 표시 (상단 sticky).
// Plan SC: FR-06 (진행도·남은 시간 = 완결감 트리거).

interface ReaderProgressProps {
  total: number;
  done: number;
  remainingMinutes: number;
}

export function ReaderProgress({
  total,
  done,
  remainingMinutes,
}: ReaderProgressProps) {
  const percent = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="sticky top-0 z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">
          {done} / {total} 카드 · {percent}%
        </span>
        <span className="font-medium">남은 {remainingMinutes}분</span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-foreground transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

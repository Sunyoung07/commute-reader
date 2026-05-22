"use client";

// 모든 카드 소화 후 표시되는 종료 화면.

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

interface ReaderEndScreenProps {
  total: number;
  readCount: number;
  skippedCount: number;
  timeBoxMinutes: number;
}

export function ReaderEndScreen({
  total,
  readCount,
  skippedCount,
  timeBoxMinutes,
}: ReaderEndScreenProps) {
  const router = useRouter();
  const completionRate = total > 0 ? Math.round((readCount / total) * 100) : 0;

  return (
    <div className="space-y-5 rounded-lg border bg-card px-6 py-10 text-center">
      <div className="text-4xl">🎉</div>
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">큐레이션 완료</h2>
        <p className="text-sm text-muted-foreground">
          {timeBoxMinutes}분 박스, {total}개 중 다 읽음{" "}
          <span className="font-semibold text-foreground">{readCount}</span> ·
          스킵 {skippedCount}
        </p>
        <p className="text-xs text-muted-foreground">
          완독률 {completionRate}%
        </p>
      </div>
      <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/curate")}
        >
          다시 큐레이션
        </Button>
        <Button type="button" onClick={() => router.push("/keep")}>
          Keep으로 돌아가기
        </Button>
      </div>
    </div>
  );
}

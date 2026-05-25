"use client";

// 다 읽음 / 스킵 마킹 버튼.
// read → keeps.status='archived' / skipped → keeps.status='skipped'.

import { useTransition } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { markItemReadAction } from "@/app/(app)/reader/[id]/actions";
import type { ReadStatus } from "@/lib/db/types";

interface ReadActionBarProps {
  itemId: string;
  keepId: string;
  readStatus: ReadStatus;
}

export function ReadActionBar({
  itemId,
  keepId,
  readStatus,
}: ReadActionBarProps) {
  const [isPending, startTransition] = useTransition();

  if (readStatus === "read") {
    return (
      <span className="inline-flex items-center gap-1 text-meta font-semibold text-accent-fg">
        <Check className="h-3.5 w-3.5" />
        비웠어요
      </span>
    );
  }
  if (readStatus === "skipped") {
    return (
      <span className="inline-flex items-center gap-1 text-meta text-text-muted">
        <X className="h-3.5 w-3.5" />
        건너뛰었어요
      </span>
    );
  }

  const mark = (status: "read" | "skipped") => {
    startTransition(async () => {
      const result = await markItemReadAction({
        item_id: itemId,
        keep_id: keepId,
        status,
      });
      if (result.ok) {
        toast.success(
          status === "read" ? "비웠어요." : "건너뛰었어요."
        );
      } else {
        toast.error(result.error);
      }
    });
  };

  // 모바일 hit area: Apple HIG 44px·CLAUDE.md §14 한 손 조작 기준.
  // 두 버튼을 footer 폭 전체로 분할(flex-1) → 엄지 도달 영역 최대화.
  return (
    <div className="flex w-full gap-2">
      <Button
        type="button"
        variant="outline"
        onClick={() => mark("skipped")}
        disabled={isPending}
        className="h-11 flex-1 text-sm text-text-muted"
      >
        <X className="mr-1 h-4 w-4" />
        건너뛰기
      </Button>
      <Button
        type="button"
        onClick={() => mark("read")}
        disabled={isPending}
        className="h-11 flex-1 text-sm"
      >
        <Check className="mr-1 h-4 w-4" />
        비우기
      </Button>
    </div>
  );
}

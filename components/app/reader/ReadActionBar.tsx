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
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <Check className="h-3.5 w-3.5" />
        다 읽음
      </span>
    );
  }
  if (readStatus === "skipped") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <X className="h-3.5 w-3.5" />
        스킵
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
          status === "read" ? "다 읽음 처리됐어요." : "스킵됐어요."
        );
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <div className="flex gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => mark("skipped")}
        disabled={isPending}
        className="text-muted-foreground"
      >
        <X className="mr-1 h-3.5 w-3.5" />
        스킵
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={() => mark("read")}
        disabled={isPending}
      >
        <Check className="mr-1 h-3.5 w-3.5" />
        다 읽음
      </Button>
    </div>
  );
}

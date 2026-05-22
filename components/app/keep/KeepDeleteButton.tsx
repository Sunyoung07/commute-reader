"use client";

// 큐에서 keep 제거 (soft delete, status='skipped').

import { useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removeKeepAction } from "@/app/(app)/keep/actions";

interface KeepDeleteButtonProps {
  keepId: string;
}

export function KeepDeleteButton({ keepId }: KeepDeleteButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    startTransition(async () => {
      const result = await removeKeepAction(keepId);
      if (result.ok) {
        toast.success("큐에서 삭제했어요.");
      } else {
        toast.error(result.error);
      }
    });
  };

  return (
    <Button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      variant="ghost"
      size="icon"
      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-foreground"
      aria-label="큐에서 삭제"
    >
      <X className="h-4 w-4" />
    </Button>
  );
}

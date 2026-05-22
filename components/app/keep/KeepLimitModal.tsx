"use client";

// Keep 한도 도달 시 표시되는 모달. 'archive 단축'이 아니라 '큐레이션 시작'이 default CTA.
// Design Ref: §6.1 (KEEP_LIMIT_REACHED → KeepLimitModal "지금 큐레이션 시작").

import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface KeepLimitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeepLimitModal({ open, onOpenChange }: KeepLimitModalProps) {
  const router = useRouter();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>큐가 가득 찼어요</DialogTitle>
          <DialogDescription>
            쌓아둔 콘텐츠를 먼저 소화한 뒤 다시 추가할 수 있어요. 다 읽은 것은
            자동으로 큐에서 빠집니다.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            나중에
          </Button>
          <Button onClick={() => router.push("/curate")}>
            지금 큐레이션 시작
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

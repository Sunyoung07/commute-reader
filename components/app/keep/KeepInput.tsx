"use client";

// URL paste 입력 → /api/keep POST. 한도 도달 시 KeepLimitModal 트리거.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KeepLimitModal } from "@/components/app/keep/KeepLimitModal";

interface KeepInputProps {
  limitReached: boolean;
}

export function KeepInput({ limitReached: initialLimitReached }: KeepInputProps) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [isPending, startTransition] = useTransition();
  const [modalOpen, setModalOpen] = useState(initialLimitReached);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) return;

    startTransition(async () => {
      try {
        const res = await fetch("/api/keep", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: trimmed }),
        });
        const json = await res.json();

        if (res.status === 409 && json?.error?.code === "KEEP_LIMIT_REACHED") {
          setModalOpen(true);
          return;
        }

        if (!res.ok) {
          const code = json?.error?.code;
          const message = json?.error?.message ?? "추가에 실패했어요.";
          if (code === "DUPLICATE_KEEP") {
            toast.info(message);
          } else {
            toast.error(message);
          }
          return;
        }

        // 성공
        setUrl("");
        if (json.softWarning) {
          toast.warning("곧 큐 한도예요. 다음 이동 때 한 번 돌려보세요.");
        } else {
          toast.success("Keep에 추가됐어요.");
        }
        router.refresh();
      } catch (err) {
        console.error(err);
        toast.error("네트워크 오류");
      }
    });
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://... URL 붙여넣기"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          disabled={isPending}
          required
        />
        <Button type="submit" disabled={isPending || !url.trim()}>
          {isPending ? "추가 중..." : "추가"}
        </Button>
      </form>
      <KeepLimitModal open={modalOpen} onOpenChange={setModalOpen} />
    </>
  );
}

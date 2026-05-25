"use client";

// Global error boundary — 렌더 에러 시 white screen 회피, Heureum 톤 fallback.
// Next.js App Router 규약: app/error.tsx는 자동으로 layout 안 자식 에러 catch.

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    // 에러 추적 (Sentry 등은 V2). 일단 console에만.
    console.error("[app/error]", error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-4 text-center">
      <div className="space-y-1 mb-6">
        <div className="text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
          잠시만요
        </div>
        <h1
          className="font-bold tracking-tight text-text-primary"
          style={{
            fontSize: "var(--text-display)",
            letterSpacing: "-0.5px",
            textWrap: "balance",
          }}
        >
          일시적인 오류가
          <br />
          발생했어요.
        </h1>
        <p className="mt-3 text-meta text-text-muted">
          잠시 후 다시 시도해주세요. 문제가 계속되면 다른 페이지로 이동해보세요.
        </p>
      </div>

      {error.digest ? (
        <p className="mb-4 text-caption font-mono text-text-muted">
          ref: {error.digest}
        </p>
      ) : null}

      <div className="flex w-full flex-col gap-2">
        <Button
          type="button"
          onClick={reset}
          className="w-full"
          style={{ boxShadow: "var(--shadow-strong)" }}
        >
          다시 시도
        </Button>
        <Link
          href="/keep"
          className="inline-flex h-9 w-full items-center justify-center rounded-md border border-divider bg-surface-card px-4 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-surface-soft"
        >
          Keep으로 돌아가기
        </Link>
      </div>
    </main>
  );
}

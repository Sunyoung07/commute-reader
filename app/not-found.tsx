// 404 — Next.js App Router 자동 매핑. 잘못된 path 진입 시 표시.

import Link from "next/link";

export const metadata = {
  title: "404 — 흐름",
};

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center px-4 text-center">
      <div className="space-y-1 mb-6">
        <div className="text-caption font-bold uppercase tracking-[0.9px] text-accent-fg">
          404
        </div>
        <h1
          className="font-bold tracking-tight text-text-primary"
          style={{
            fontSize: "var(--text-display)",
            letterSpacing: "-0.5px",
            textWrap: "balance",
          }}
        >
          이 정거장은
          <br />
          존재하지 않아요.
        </h1>
        <p className="mt-3 text-meta text-text-muted">
          주소를 다시 확인해주세요. 또는 키핑한 콘텐츠로 돌아가요.
        </p>
      </div>

      <Link
        href="/keep"
        className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        style={{ boxShadow: "var(--shadow-strong)" }}
      >
        Keep으로 돌아가기
      </Link>
    </main>
  );
}

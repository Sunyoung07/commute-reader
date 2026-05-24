// (auth) layout — 인증 페이지 공통. 상단 "흐름 ↗" 브랜드 wordmark 노출.

import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-divider">
        <div className="mx-auto max-w-sm px-4 py-3">
          <Link
            href="/"
            className="text-caption font-bold uppercase tracking-[1.5px] text-text-primary hover:opacity-80"
          >
            흐름 ↗
          </Link>
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}

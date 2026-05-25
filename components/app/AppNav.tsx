"use client";

// 전역 nav — 현재 path에 따라 active 표시.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/keep", label: "Keep" },
  { href: "/curate", label: "비우러 가기" },
] as const;

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav
      role="tablist"
      aria-label="주요 탭"
      className="inline-flex gap-1 rounded-full bg-surface-soft p-1 text-sm"
    >
      {items.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        const isCurate = item.href === "/curate";
        return (
          <Link
            key={item.href}
            href={item.href}
            role="tab"
            aria-selected={isActive}
            className={cn(
              "rounded-full px-4 py-1.5 text-meta transition-colors",
              isActive
                ? isCurate
                  ? "bg-accent-bg-soft text-accent-fg font-semibold shadow-soft"
                  : "bg-surface-card text-text-primary font-semibold shadow-soft"
                : "text-text-muted hover:text-text-primary"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

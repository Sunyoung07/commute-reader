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
    <nav className="flex gap-1 text-sm">
      {items.map((item) => {
        const isActive =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-full px-3 py-1.5 text-meta transition-colors",
              isActive
                ? "bg-accent-bg-soft font-semibold text-accent-fg"
                : "text-text-muted hover:bg-surface-soft hover:text-text-primary"
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

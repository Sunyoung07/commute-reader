"use client";

// 하단 고정 탭바 — keep ↔ curate 전환. 모바일 한 손 조작 우선(§13·§14).
// Reader(/reader/*)에서는 몰입 독서를 위해 숨김(자체 ReadActionBar가 하단 담당).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, TrainFront } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/keep", label: "Keep", Icon: Bookmark },
  { href: "/curate", label: "비우러 가기", Icon: TrainFront },
] as const;

export function AppNav() {
  const pathname = usePathname();

  // Reader는 몰입 독서 — 탭바·스페이서 모두 숨김(죽은 여백 방지).
  if (pathname.startsWith("/reader")) return null;

  return (
    <>
      {/* 고정 탭바 높이만큼 콘텐츠 하단 여백 확보 (flow) */}
      <div
        aria-hidden
        className="h-[calc(64px+env(safe-area-inset-bottom))]"
      />
      <nav
        role="tablist"
        aria-label="주요 탭"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface-base/95 backdrop-blur pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex max-w-md">
          {items.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const isCurate = item.href === "/curate";
            const { Icon } = item;
            return (
              <Link
                key={item.href}
                href={item.href}
                role="tab"
                aria-selected={isActive}
                className={cn(
                  "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 py-2 transition-colors",
                  isActive
                    ? isCurate
                      ? "text-accent-fg"
                      : "text-text-primary"
                    : "text-text-muted hover:text-text-primary"
                )}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={isActive ? 2.4 : 2}
                  aria-hidden
                />
                <span
                  className={cn("text-meta", isActive && "font-semibold")}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

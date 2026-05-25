// Heureum design system: Pretendard Variable 폰트가 sans-serif 기본 (globals.css에서 import).
// Geist는 더 이상 사용 안 함. Geist_Mono는 code block용으로 유지.

import type { Metadata, Viewport } from "next";
import { Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "흐름 — 출퇴근 콘텐츠 비움",
  description:
    "키핑한 콘텐츠를 출퇴근 시간에 맞춰 동적 압축률로 큐레이션해주는 모바일 친화 서비스.",
};

// 모바일 first — iOS Safari focus zoom 회피.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#F5F1E6",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}

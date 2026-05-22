"use client";

// 결과 미니뷰 지도 — 출발/도착 마커 + 직선 (read-only).
// 카카오맵 JS SDK (autoload=false) 사용. NEXT_PUBLIC_KAKAO_JS_KEY 필요.

import { useEffect, useRef } from "react";
import Script from "next/script";

interface MiniMapProps {
  origin: { lat: number; lng: number; address: string };
  destination: { lat: number; lng: number; address: string };
}

// 카카오맵 SDK 전역 타입 — V1 단순화 (precise types는 V2)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type KakaoMaps = any;

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
  }
}

export function MiniMap({ origin, destination }: MiniMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const jsKey = process.env.NEXT_PUBLIC_KAKAO_JS_KEY;

  useEffect(() => {
    if (typeof window === "undefined") return;

    let mounted = true;

    const initMap = () => {
      if (!mounted || !mapRef.current) return;
      const kakao = window.kakao;
      if (!kakao?.maps) return;

      kakao.maps.load(() => {
        if (!mounted || !mapRef.current) return;
        mapRef.current.innerHTML = ""; // StrictMode double-effect 대비

        const map = new kakao.maps.Map(mapRef.current, {
          center: new kakao.maps.LatLng(
            (origin.lat + destination.lat) / 2,
            (origin.lng + destination.lng) / 2
          ),
          level: 7,
          draggable: false,
          scrollwheel: false,
          zoomable: false,
        });

        // 출발/도착 마커
        new kakao.maps.Marker({
          map,
          position: new kakao.maps.LatLng(origin.lat, origin.lng),
          title: `출발: ${origin.address}`,
        });
        new kakao.maps.Marker({
          map,
          position: new kakao.maps.LatLng(destination.lat, destination.lng),
          title: `도착: ${destination.address}`,
        });

        // 두 점 직선 (점선)
        new kakao.maps.Polyline({
          map,
          path: [
            new kakao.maps.LatLng(origin.lat, origin.lng),
            new kakao.maps.LatLng(destination.lat, destination.lng),
          ],
          strokeWeight: 3,
          strokeColor: "#171717",
          strokeOpacity: 0.7,
          strokeStyle: "dash",
        });

        // 두 점이 모두 보이도록 bounds fit
        const bounds = new kakao.maps.LatLngBounds();
        bounds.extend(new kakao.maps.LatLng(origin.lat, origin.lng));
        bounds.extend(new kakao.maps.LatLng(destination.lat, destination.lng));
        map.setBounds(bounds);
      });
    };

    // SDK 이미 로드됐으면 즉시, 아니면 polling
    if (window.kakao?.maps) {
      initMap();
    } else {
      const interval = setInterval(() => {
        if (window.kakao?.maps) {
          clearInterval(interval);
          initMap();
        }
      }, 100);
      // 안전장치: 10초 timeout
      const timeout = setTimeout(() => clearInterval(interval), 10_000);
      return () => {
        mounted = false;
        clearInterval(interval);
        clearTimeout(timeout);
      };
    }

    return () => {
      mounted = false;
    };
  }, [
    origin.lat,
    origin.lng,
    origin.address,
    destination.lat,
    destination.lng,
    destination.address,
  ]);

  if (!jsKey) {
    return (
      <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
        지도 표시를 위해{" "}
        <code className="rounded bg-muted px-1">NEXT_PUBLIC_KAKAO_JS_KEY</code>
        가 필요해요. (.env.local 추가 + dev server 재시작)
      </div>
    );
  }

  return (
    <>
      <Script
        src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${jsKey}&autoload=false`}
        strategy="afterInteractive"
      />
      <div
        ref={mapRef}
        className="h-44 w-full overflow-hidden rounded-md border bg-muted/20"
        aria-label={`${origin.address}에서 ${destination.address}까지 경로 지도`}
      />
    </>
  );
}

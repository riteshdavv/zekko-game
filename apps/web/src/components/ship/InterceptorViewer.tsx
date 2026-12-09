"use client";

import dynamic from "next/dynamic";

const InterceptorCanvas = dynamic(
  () => import("./InterceptorCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-[#E7CBA8]">
        Loading Zekko...
      </div>
    ),
  }
);

export default function InterceptorViewer() {
  return (
    <div className="relative h-[min(72vh,760px)] min-h-[460px] w-full overflow-hidden rounded-2xl border border-[#413044] bg-[#151019]">
      <InterceptorCanvas />
    </div>
  );
}

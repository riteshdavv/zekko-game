"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";

const Scene04LaunchSequence = dynamic(
  () => import("@/components/Scene04LaunchSequence"),
  {
    ssr: false,
    loading: () => (
      <main
        style={{
          height: "100svh",
          display: "grid",
          placeItems: "center",
          background: "#0B080D",
          color: "#F2EDE8",
          fontFamily: "sans-serif",
          letterSpacing: ".18em",
          fontSize: 12,
        }}
      >
        INITIALIZING FLIGHT SYSTEMS...
      </main>
    ),
  },
);

const MODE_ROUTES: Record<string, string> = {
  "bug-hunt": "/duel",
  "code-survival": "/survival",
  "debug-duel": "/duel",
  "boss-fight": "/boss",
  "co-op-rescue": "/coop",
};

function Scene04Route() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "debug-duel";
  return (
    <Scene04LaunchSequence
      selectedMode={mode}
      onLaunchComplete={(modeId) => router.push(MODE_ROUTES[modeId] ?? "/hangar")}
    />
  );
}

export default function Scene04Page() {
  return (
    <Suspense
      fallback={
        <main style={{ height: "100svh", display: "grid", placeItems: "center", background: "#0B080D", color: "#F2EDE8" }}>
          PREPARING LAUNCH...
        </main>
      }
    >
      <Scene04Route />
    </Suspense>
  );
}

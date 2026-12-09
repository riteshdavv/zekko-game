"use client";

import dynamic from "next/dynamic";

const Scene02ShipAwakens = dynamic(
  () => import("@/components/Scene02ShipAwakens"),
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

export default function Scene02Page() {
  return <Scene02ShipAwakens />;
}

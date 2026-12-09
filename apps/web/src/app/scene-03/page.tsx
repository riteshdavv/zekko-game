"use client";

import dynamic from "next/dynamic";

const Scene03FiveGateways = dynamic(
  () => import("@/components/Scene03FiveGateways"),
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
        INITIALIZING ARENA NETWORK...
      </main>
    ),
  },
);

export default function Scene03Page() {
  return <Scene03FiveGateways />;
}

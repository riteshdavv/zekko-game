"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

const Scene05FindingYourRival = dynamic(
  () => import("@/components/Scene05FindingYourRival"),
  {
    ssr: false,
    loading: () => <main style={{ height: "100svh", background: "#0B080D" }} />,
  },
);

export default function Scene05Page() {
  const router = useRouter();

  return (
    <Scene05FindingYourRival
      playerName="YOU"
      playerLevel={12}
      rivalName="RIVAL"
      rivalLevel={13}
      language="TYPESCRIPT"
      difficulty="INTERMEDIATE"
      matchDuration="10:00"
      onEnterDuel={() => {
        router.push("/duel");
      }}
    />
  );
}

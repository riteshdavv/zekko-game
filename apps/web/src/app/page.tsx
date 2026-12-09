"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import SpacecraftWhooshTransition from "@/components/SpacecraftWhooshTransition";

const Scene01HangarReveal = dynamic(
  () => import("@/components/Scene01HangarReveal"),
  { ssr: false, loading: () => <main style={{ height: "100svh", background: "#0B080D" }} /> },
);

const Scene02ShipAwakens = dynamic(
  () => import("@/components/Scene02ShipAwakens"),
  { ssr: false, loading: () => <main style={{ height: "100svh", background: "#0B080D" }} /> },
);

const Scene03FiveGateways = dynamic(
  () => import("@/components/Scene03FiveGateways"),
  { ssr: false, loading: () => <main style={{ height: "100svh", background: "#0B080D" }} /> },
);

const Scene04LaunchSequence = dynamic(
  () => import("@/components/Scene04LaunchSequence"),
  { ssr: false, loading: () => <main style={{ height: "100svh", background: "#0B080D" }} /> },
);

const Scene05FindingYourRival = dynamic(
  () => import("@/components/Scene05FindingYourRival"),
  { ssr: false, loading: () => <main style={{ height: "100svh", background: "#0B080D" }} /> },
);

type FlowScene = 1 | 2 | 3 | 4 | 5;

const MODE_ROUTES: Record<string, string> = {
  "bug-hunt": "/duel",
  "code-survival": "/survival",
  "debug-duel": "/duel",
  "boss-fight": "/boss",
  "co-op-rescue": "/coop",
};

export default function HomePage() {
  const router = useRouter();
  const [scene, setScene] = useState<FlowScene>(1);
  const [selectedMode, setSelectedMode] = useState("debug-duel");
  const [whooshTrigger, setWhooshTrigger] = useState(0);
  const pendingSceneRef = useRef<FlowScene | null>(null);

  useEffect(() => {
    void import("@/components/Scene02ShipAwakens");
    void import("@/components/Scene03FiveGateways");
    void import("@/components/Scene04LaunchSequence");
    void import("@/components/Scene05FindingYourRival");
  }, []);

  const requestSceneChange = useCallback((next: FlowScene) => {
    pendingSceneRef.current = next;
    setWhooshTrigger((v) => v + 1);
  }, []);

  const handleWhooshMidpoint = useCallback(() => {
    const next = pendingSceneRef.current;
    if (next) setScene(next);
  }, []);

  return (
    <div className="relative min-h-[100svh] overflow-hidden bg-[#0B080D]">
      {scene === 1 && <Scene01HangarReveal onContinue={() => setScene(2)} />}

      {scene === 2 && (
        <Scene02ShipAwakens seamless onContinue={() => setScene(3)} />
      )}

      {scene === 3 && (
        <Scene03FiveGateways
          onSelectMode={(mode) => {
            setSelectedMode(mode);
            setScene(4);
          }}
          onOpenCampaign={() => router.push("/campaign")}
          onOpenCommunity={() => router.push("/community")}
        />
      )}

      {scene === 4 && (
        <Scene04LaunchSequence
          selectedMode={selectedMode}
          onLaunchComplete={(mode) => {
            if (mode === "debug-duel") {
              requestSceneChange(5);
            } else {
              router.push(MODE_ROUTES[mode] ?? "/hangar");
            }
          }}
        />
      )}

      {scene === 5 && (
        <Scene05FindingYourRival
          playerName="YOU"
          playerLevel={12}
          rivalName="RIVAL"
          rivalLevel={13}
          language="TYPESCRIPT"
          difficulty="INTERMEDIATE"
          matchDuration="10:00"
          onBack={() => requestSceneChange(3)}
          onEnterDuel={() => router.push("/duel")}
        />
      )}

      <SpacecraftWhooshTransition
        trigger={whooshTrigger}
        direction="left-to-right"
        duration={0.95}
        onMidpoint={handleWhooshMidpoint}
      />
    </div>
  );
}

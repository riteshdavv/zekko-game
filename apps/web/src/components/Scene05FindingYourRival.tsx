"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sparkles, Stars, useGLTF } from "@react-three/drei";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import gsap from "gsap";
import type { DuelMatchState, DuelQueueMode } from "@zekko/shared";
import { getDuelSocket } from "@/lib/socket";
import { useAuthStore } from "@/store/useAuthStore";

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";
const C = {
  midnight: "#151019",
  shadow: "#0B080D",
  aubergine: "#302333",
  raised: "#413044",
  coral: "#FF6B67",
  coralHot: "#FF8A7F",
  champagne: "#E7CBA8",
  ivory: "#F2EDE8",
  mauve: "#B8AAB8",
  muted: "#796B7B",
};

type LightRef = MutableRefObject<THREE.PointLight | null>;
type GroupRef = MutableRefObject<THREE.Group | null>;
type ModeId = "debug-duel";

export type Scene05FindingYourRivalProps = {
  playerName?: string;
  playerLevel?: number;
  rivalName?: string;
  rivalLevel?: number;
  language?: string;
  difficulty?: string;
  matchDuration?: string;
  /** Called when the player chooses to enter the Debug Duel arena. */
  onEnterDuel?: (mode: ModeId) => void;
  onBack?: () => void;
};

function createShipClone(source: THREE.Group, isRival: boolean) {
  const clone = source.clone(true);
  clone.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const updated = materials.map((original) => {
      const material = original.clone();
      if (isRival && (material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        const standard = material as THREE.MeshStandardMaterial;
        standard.color.lerp(new THREE.Color(C.champagne), 0.055);
        const partName = mesh.name.toLowerCase();
        if (partName.includes("light") || partName.includes("engine") || partName.includes("core") || partName.includes("emissive")) {
          standard.emissive.set(C.champagne);
          standard.emissiveIntensity = Math.max(0.42, standard.emissiveIntensity);
        }
      }
      return material;
    });
    mesh.material = Array.isArray(mesh.material) ? updated : updated[0];
  });
  return clone;
}

function InterceptorShip({
  shipRef,
  isRival = false,
  leftLightRef,
  rightLightRef,
}: {
  shipRef: GroupRef;
  isRival?: boolean;
  leftLightRef: LightRef;
  rightLightRef: LightRef;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const model = useMemo(() => createShipClone(scene, isRival), [scene, isRival]);

  return (
    <group ref={shipRef} position={isRival ? [21, 0, 96] : [0, 0, 112]} scale={isRival ? 0.001 : 1}>
      <primitive object={model} position={[0, 1.72, 0]} />
      <pointLight ref={leftLightRef} position={[-2.35, 1.7, -7.1]} color={isRival ? C.champagne : C.coral} intensity={isRival ? 0 : 7} distance={19} decay={2} />
      <pointLight ref={rightLightRef} position={[2.35, 1.7, -7.1]} color={isRival ? C.champagne : C.coral} intensity={isRival ? 0 : 7} distance={19} decay={2} />
      {[-2.35, 2.35].map((x, index) => (
        <group key={`engine-plume-${index}`} position={[x, 1.6, -6.9]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.38, 4.8, 28, 1, true]} />
            <meshBasicMaterial color={isRival ? C.champagne : C.coral} transparent opacity={isRival ? 0.13 : 0.19} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function RivalWarp({
  groupRef,
  materialRef,
  lightRef,
}: {
  groupRef: GroupRef;
  materialRef: MutableRefObject<THREE.MeshBasicMaterial | null>;
  lightRef: LightRef;
}) {
  return (
    <group ref={groupRef} position={[17, 2.9, 109]} scale={0.001}>
      <mesh>
        <torusGeometry args={[7.2, 0.2, 16, 128]} />
        <meshBasicMaterial ref={materialRef} color={C.coral} transparent opacity={0} toneMapped={false} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[6.35, 0.075, 10, 128]} />
        <meshBasicMaterial color={C.champagne} transparent opacity={0.72} toneMapped={false} />
      </mesh>
      <mesh>
        <ringGeometry args={[4.7, 5.35, 96]} />
        <meshBasicMaterial color={C.coralHot} transparent opacity={0.15} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0, 1.2]} color={C.coral} intensity={0} distance={30} decay={2} />
    </group>
  );
}

function SpaceEnvironment() {
  const debris = useMemo(() => Array.from({ length: 28 }, (_, index) => {
    const angle = (index / 28) * Math.PI * 2;
    const radius = 24 + (index % 5) * 6;
    return {
      position: [Math.cos(angle) * radius, ((index % 5) - 2) * 3.3, 140 + Math.sin(angle) * 38] as [number, number, number],
      scale: 0.35 + (index % 4) * 0.25,
      rotation: [index * 0.31, index * 0.53, index * 0.17] as [number, number, number],
    };
  }), []);

  return (
    <group>
      <group position={[0, 0, 128]}>
        <Stars radius={190} depth={155} count={1600} factor={3.1} saturation={0.16} fade speed={0.18} />
        <Sparkles count={145} scale={[92, 48, 110]} size={1.5} speed={0.16} opacity={0.38} color={C.champagne} />
      </group>
      <mesh position={[40, 24, 242]}>
        <sphereGeometry args={[27, 48, 48]} />
        <meshStandardMaterial color="#3B263B" emissive="#6B304E" emissiveIntensity={0.24} roughness={0.98} metalness={0.02} />
      </mesh>
      <mesh position={[40, 24, 242]} scale={[1.035, 1.035, 1.035]}>
        <sphereGeometry args={[1, 48, 48]} />
        <meshBasicMaterial color={C.coral} transparent opacity={0.055} side={THREE.BackSide} toneMapped={false} />
      </mesh>
      {debris.map((item, index) => (
        <mesh key={`debris-${index}`} position={item.position} rotation={item.rotation} scale={item.scale}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={index % 3 === 0 ? "#4A3348" : "#241B2A"} metalness={0.54} roughness={0.86} />
        </mesh>
      ))}
      <pointLight position={[22, 12, 158]} color={C.coral} intensity={7.5} distance={90} decay={2} />
    </group>
  );
}

function MatchLighting() {
  return (
    <>
      <ambientLight intensity={0.52} color="#C1A6B8" />
      <hemisphereLight args={[C.champagne, C.midnight, 0.92]} />
      <directionalLight position={[-14, 20, 92]} intensity={2.4} color={C.ivory} />
      <pointLight position={[-13, 5, 116]} intensity={15} distance={48} color={C.coral} decay={2} />
      <pointLight position={[14, 6, 118]} intensity={12} distance={44} color={C.champagne} decay={2} />
    </>
  );
}

function CameraDirector({
  started,
  playerShipRef,
  rivalShipRef,
  warpRef,
  warpMaterialRef,
  warpLightRef,
  playerLeftLightRef,
  playerRightLightRef,
  rivalLeftLightRef,
  rivalRightLightRef,
  timelineRef,
  searchRef,
  playerCardRef,
  rivalCardRef,
  matchCardRef,
  statusRef,
  rivalFoundRef,
  onComplete,
}: {
  started: boolean;
  playerShipRef: GroupRef;
  rivalShipRef: GroupRef;
  warpRef: GroupRef;
  warpMaterialRef: MutableRefObject<THREE.MeshBasicMaterial | null>;
  warpLightRef: LightRef;
  playerLeftLightRef: LightRef;
  playerRightLightRef: LightRef;
  rivalLeftLightRef: LightRef;
  rivalRightLightRef: LightRef;
  timelineRef: MutableRefObject<gsap.core.Timeline | null>;
  searchRef: MutableRefObject<HTMLDivElement | null>;
  playerCardRef: MutableRefObject<HTMLDivElement | null>;
  rivalCardRef: MutableRefObject<HTMLDivElement | null>;
  matchCardRef: MutableRefObject<HTMLDivElement | null>;
  statusRef: MutableRefObject<HTMLDivElement | null>;
  rivalFoundRef: MutableRefObject<boolean>;
  onComplete: () => void;
}) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 1.8, 126));

  useFrame(() => {
    camera.lookAt(lookTarget.current);
  });

  useEffect(() => {
    const player = playerShipRef.current;
    const rival = rivalShipRef.current;
    const warp = warpRef.current;
    if (!player || !rival || !warp) return;

    camera.position.set(0, 5.7, 88);
    lookTarget.current.set(0, 1.8, 126);
    camera.lookAt(lookTarget.current);

    player.position.set(0, 0, 112);
    player.rotation.set(0, 0, 0);
    player.scale.setScalar(1);
    rival.position.set(21, 0, 96);
    rival.rotation.set(0, 0, 0);
    rival.scale.setScalar(0.001);
    warp.position.set(17, 2.9, 109);
    warp.rotation.set(0, 0, 0);
    warp.scale.setScalar(0.001);
    if (warpMaterialRef.current) warpMaterialRef.current.opacity = 0;
    if (warpLightRef.current) warpLightRef.current.intensity = 0;
    [rivalLeftLightRef.current, rivalRightLightRef.current].forEach((light) => light && (light.intensity = 0));
    [playerLeftLightRef.current, playerRightLightRef.current].forEach((light) => light && (light.intensity = 7));

    if (searchRef.current) gsap.set(searchRef.current, { autoAlpha: 0, y: 16 });
    if (playerCardRef.current) gsap.set(playerCardRef.current, { autoAlpha: 0, x: -18 });
    if (rivalCardRef.current) gsap.set(rivalCardRef.current, { autoAlpha: 0, x: 18 });
    if (matchCardRef.current) gsap.set(matchCardRef.current, { autoAlpha: 0, y: 22 });
    if (statusRef.current) statusRef.current.textContent = started ? "RANKED MATCHMAKING · SEARCHING PILOTS" : "FLIGHT SYSTEMS NOMINAL · READY FOR MATCHMAKING";

    if (!started) return;

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete,
    });
    timelineRef.current = tl;

    if (searchRef.current) tl.to(searchRef.current, { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" }, 0.05);

    // The player settles into the left flight lane while the camera widens.
    tl.to(player.position, { x: -7.6, z: 116, duration: 2.55, ease: "power2.inOut" }, 0.45);
    tl.to(camera.position, { x: 0, y: 8.2, z: 84, duration: 2.8, ease: "power2.inOut" }, 0);
    tl.to(lookTarget.current, { x: 0, y: 2.25, z: 124, duration: 2.8, ease: "power2.inOut" }, 0);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "PLAYER LOCKED · PILOT IDENTIFIED"; }, [], 0.9);
    if (playerCardRef.current) tl.to(playerCardRef.current, { autoAlpha: 1, x: 0, duration: 0.65, ease: "power3.out" }, 0.85);

    // Pause here in Searching state until the real rival is matched via Socket.IO!
    tl.call(() => {
      if (!rivalFoundRef.current) {
        tl.pause();
      }
    }, [], 2.1);

    // An unregistered contact opens a coral energy signature on the right.
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "UNREGISTERED CONTACT · SIGNAL ACQUIRED"; }, [], 2.15);
    tl.to(warp.scale, { x: 1, y: 1, z: 1, duration: 0.9, ease: "back.out(1.35)" }, 2.15);
    tl.to(warp.rotation, { z: Math.PI * 2, duration: 2.6, ease: "power1.out" }, 2.15);
    if (warpMaterialRef.current) {
      tl.to(warpMaterialRef.current, { opacity: 0.92, duration: 0.55, ease: "power2.out" }, 2.15);
      tl.to(warpMaterialRef.current, { opacity: 0, duration: 0.9, ease: "power2.in" }, 5.05);
    }
    if (warpLightRef.current) {
      tl.to(warpLightRef.current, { intensity: 28, duration: 0.55, ease: "power3.out" }, 2.15);
      tl.to(warpLightRef.current, { intensity: 0, duration: 1, ease: "power2.in" }, 5.0);
    }

    // The rival emerges from the warp and eases into the parallel right lane.
    tl.to(rival.scale, { x: 1, y: 1, z: 1, duration: 0.75, ease: "power3.out" }, 2.65);
    tl.to(rival.position, { x: 7.6, y: 0, z: 116, duration: 3, ease: "power3.out" }, 2.65);
    tl.to(rival.rotation, { y: -0.035, duration: 1.4, yoyo: true, repeat: 1, ease: "sine.inOut" }, 3.25);
    if (rivalLeftLightRef.current) tl.to(rivalLeftLightRef.current, { intensity: 18, duration: 0.9, ease: "power3.out" }, 3.05);
    if (rivalRightLightRef.current) tl.to(rivalRightLightRef.current, { intensity: 18, duration: 0.9, ease: "power3.out" }, 3.2);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "RIVAL SIGNAL STABILIZED · PILOT IDENTIFIED"; }, [], 4.4);

    // Balanced face-off composition; the two pilot cards settle into place.
    tl.to(camera.position, { x: 0, y: 9.4, z: 86, duration: 2.8, ease: "power2.inOut" }, 4.25);
    tl.to(lookTarget.current, { x: 0, y: 2.15, z: 123, duration: 2.8, ease: "power2.inOut" }, 4.25);
    if (playerCardRef.current) tl.to(playerCardRef.current, { autoAlpha: 1, x: 0, duration: 0.4 }, 4.65);
    if (rivalCardRef.current) tl.to(rivalCardRef.current, { autoAlpha: 1, x: 0, duration: 0.7, ease: "power3.out" }, 4.75);
    if (searchRef.current) tl.to(searchRef.current, { autoAlpha: 0, y: -12, duration: 0.45, ease: "power2.in" }, 5.2);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "CHALLENGE PARAMETERS SYNCHRONIZING"; }, [], 5.35);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "MATCH FOUND · BOTH PILOTS READY"; }, [], 7.2);
    if (matchCardRef.current) tl.to(matchCardRef.current, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, 7.25);
    tl.to({}, { duration: 0.55 }, 8.1);

    return () => {
      tl.kill();
      if (timelineRef.current === tl) timelineRef.current = null;
      [searchRef.current, playerCardRef.current, rivalCardRef.current, matchCardRef.current].forEach((element) => element && gsap.killTweensOf(element));
    };
  }, [
    started,
    camera,
    playerShipRef,
    rivalShipRef,
    warpRef,
    warpMaterialRef,
    warpLightRef,
    playerLeftLightRef,
    playerRightLightRef,
    rivalLeftLightRef,
    rivalRightLightRef,
    timelineRef,
    searchRef,
    playerCardRef,
    rivalCardRef,
    matchCardRef,
    statusRef,
    onComplete,
  ]);

  return null;
}

function SceneLoading() {
  return (
    <Html center>
      <div className="whitespace-nowrap text-[10px] tracking-[.24em] text-[#E7CBA8]">INITIALIZING RIVAL TRACKING…</div>
    </Html>
  );
}

export default function Scene05FindingYourRival({
  playerName = "YOU",
  playerLevel = 12,
  rivalName = "RIVAL",
  rivalLevel = 13,
  language = "TYPESCRIPT",
  difficulty = "INTERMEDIATE",
  matchDuration = "10:00",
  onEnterDuel,
  onBack,
}: Scene05FindingYourRivalProps) {
  const router = useRouter();
  const { token, user } = useAuthStore();
  const [started, setStarted] = useState(false);
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [handoffRequested, setHandoffRequested] = useState(false);
  const [queueMode, setQueueMode] = useState<DuelQueueMode>("CLASSIC_DUEL");
  const [foundMatch, setFoundMatch] = useState<DuelMatchState | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState("");
  const [matchError, setMatchError] = useState<string | null>(null);
  const rivalFoundRef = useRef(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const playerShipRef = useRef<THREE.Group>(null);
  const rivalShipRef = useRef<THREE.Group>(null);
  const warpRef = useRef<THREE.Group>(null);
  const warpMaterialRef = useRef<THREE.MeshBasicMaterial>(null);
  const warpLightRef = useRef<THREE.PointLight>(null);
  const playerLeftLightRef = useRef<THREE.PointLight>(null);
  const playerRightLightRef = useRef<THREE.PointLight>(null);
  const rivalLeftLightRef = useRef<THREE.PointLight>(null);
  const rivalRightLightRef = useRef<THREE.PointLight>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const playerCardRef = useRef<HTMLDivElement>(null);
  const rivalCardRef = useRef<HTMLDivElement>(null);
  const matchCardRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const handleSequenceComplete = useCallback(() => setSequenceComplete(true), []);

  useEffect(() => {
    if (!token) return;
    const socket = getDuelSocket(token);

    const onInvite = (data: { code: string }) => setInviteCode(data.code);
    const onError = (data: { message: string }) => setMatchError(data.message);
    const onMatchFound = (match: DuelMatchState) => {
      sessionStorage.setItem(`zekko_match_${match.matchId}`, JSON.stringify(match));
      setFoundMatch(match);
      setMatchError(null);
      rivalFoundRef.current = true;
      setStarted(true);
      // Resume the timeline from the 2.1s searching pause so the rival warp + ship arrival plays!
      requestAnimationFrame(() => {
        timelineRef.current?.play();
      });
    };

    socket.on("duel:invite_created", onInvite);
    socket.on("duel:error", onError);
    socket.on("duel:match_found", onMatchFound);

    return () => {
      socket.off("duel:invite_created", onInvite);
      socket.off("duel:error", onError);
      socket.off("duel:match_found", onMatchFound);
    };
  }, [token]);

  const startMatchmaking = useCallback(() => {
    if (!token || !user) {
      router.push("/login");
      return;
    }
    if (started) return;
    setMatchError(null);
    setFoundMatch(null);
    rivalFoundRef.current = false;
    setSequenceComplete(false);
    setHandoffRequested(false);
    setStarted(true);
    getDuelSocket(token).emit("duel:join_queue", { queueMode });
  }, [started, token, user, queueMode, router]);

  const cancelMatchmaking = useCallback(() => {
    if (token) {
      getDuelSocket(token).emit("duel:leave_queue");
    }
    timelineRef.current?.kill();
    rivalFoundRef.current = false;
    setFoundMatch(null);
    setStarted(false);
    setSequenceComplete(false);
  }, [token]);

  const createInvite = useCallback(() => {
    if (!token || !user) {
      router.push("/login");
      return;
    }
    setMatchError(null);
    if (!started) {
      rivalFoundRef.current = false;
      setStarted(true);
    }
    getDuelSocket(token).emit("duel:create_invite", { queueMode });
  }, [token, user, queueMode, started, router]);

  const acceptInvite = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!token || !user) {
        router.push("/login");
        return;
      }
      if (!joinCode.trim()) return;
      setMatchError(null);
      if (!started) {
        rivalFoundRef.current = false;
        setStarted(true);
      }
      getDuelSocket(token).emit("duel:join_invite", { code: joinCode.trim().toUpperCase() });
    },
    [token, user, joinCode, started, router],
  );

  const handleReplay = useCallback(() => {
    timelineRef.current?.kill();
    rivalFoundRef.current = false;
    setFoundMatch(null);
    setStarted(false);
    setSequenceComplete(false);
    setHandoffRequested(false);
  }, []);

  const handleEnterDuel = useCallback(() => {
    setHandoffRequested(true);
    if (foundMatch) {
      router.push(`/arena/${foundMatch.matchId}`);
      return;
    }
    onEnterDuel?.("debug-duel");
  }, [foundMatch, router, onEnterDuel]);

  const mePlayer = foundMatch?.players.find((p) => p.userId === user?.id) ?? foundMatch?.players[0];
  const rivalPlayer = foundMatch?.players.find((p) => p.userId !== mePlayer?.userId);
  const displayPlayerName = mePlayer?.username ?? user?.username ?? playerName;
  const displayPlayerLevel = mePlayer?.level ?? user?.level ?? playerLevel;
  const displayRivalName = rivalPlayer?.username ?? rivalName;
  const displayRivalLevel = rivalPlayer?.level ?? rivalLevel;
  const displayDifficulty = foundMatch?.challenge.difficulty ?? difficulty;
  const displayDuration = foundMatch
    ? `${Math.floor(foundMatch.challenge.timeLimitSeconds / 60)}:00`
    : matchDuration;

  return (
    <main className="relative h-[100svh] min-h-[680px] w-full overflow-hidden bg-[#0B080D] text-[#F2EDE8]">
      <Canvas
        camera={{ position: [0, 5.7, 88], fov: 42, near: 0.1, far: 500 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        shadows
      >
        <color attach="background" args={[C.shadow]} />
        <fog attach="fog" args={[C.shadow, 145, 330]} />
        <MatchLighting />
        <SpaceEnvironment />
        <Suspense fallback={<SceneLoading />}>
          <InterceptorShip shipRef={playerShipRef} leftLightRef={playerLeftLightRef} rightLightRef={playerRightLightRef} />
          <InterceptorShip shipRef={rivalShipRef} isRival leftLightRef={rivalLeftLightRef} rightLightRef={rivalRightLightRef} />
          <RivalWarp groupRef={warpRef} materialRef={warpMaterialRef} lightRef={warpLightRef} />
          <CameraDirector
            started={started}
            playerShipRef={playerShipRef}
            rivalShipRef={rivalShipRef}
            warpRef={warpRef}
            warpMaterialRef={warpMaterialRef}
            warpLightRef={warpLightRef}
            playerLeftLightRef={playerLeftLightRef}
            playerRightLightRef={playerRightLightRef}
            rivalLeftLightRef={rivalLeftLightRef}
            rivalRightLightRef={rivalRightLightRef}
            timelineRef={timelineRef}
            searchRef={searchRef}
            playerCardRef={playerCardRef}
            rivalCardRef={rivalCardRef}
            matchCardRef={matchCardRef}
            statusRef={statusRef}
            rivalFoundRef={rivalFoundRef}
            onComplete={handleSequenceComplete}
          />
        </Suspense>
      </Canvas>

      <header className="pointer-events-none absolute left-5 right-5 top-5 z-20 flex items-start justify-between gap-4 md:left-9 md:right-9 md:top-8">
        <div>
          <div className="text-[8px] font-bold tracking-[.3em] text-[#FF6B67]">ZEKKO / FLIGHT SYSTEMS</div>
          <div className="mt-2 text-[9px] tracking-[.17em] text-[#B8AAB8]">05 — FINDING YOUR RIVAL</div>
        </div>
        <div className="max-w-[48vw] text-right">
          <div className="text-[8px] tracking-[.2em] text-[#E7CBA8]">RANKED · 1V1 DEBUG DUEL</div>
          <div ref={statusRef} className="mt-2 text-[7px] tracking-[.13em] text-[#B8AAB8]">FLIGHT SYSTEMS NOMINAL · READY FOR MATCHMAKING</div>
        </div>
      </header>

      <div ref={searchRef} className="pointer-events-auto absolute inset-x-4 top-[12%] z-20 mx-auto w-fit max-w-md rounded-2xl border border-[#FF6B67]/30 bg-[#151019]/75 px-6 py-3.5 text-center shadow-[0_0_34px_rgba(255,107,103,.16)] opacity-0 backdrop-blur-xl">
        <div className="text-[8px] font-bold tracking-[.28em] text-[#FF6B67]">RANKED MATCHMAKING</div>
        <div className="mt-1.5 text-lg font-semibold tracking-[-.03em] text-[#F2EDE8] md:text-2xl">Finding your rival<span className="animate-pulse text-[#FF6B67]">…</span></div>
        <div className="mt-1 text-[7px] tracking-[.18em] text-[#B8AAB8]">WAITING FOR LIVE OPPONENT IN {queueMode.replace("_", " ")}</div>

        {!foundMatch && (
          <div className="mt-3 flex flex-col items-center gap-2 border-t border-[#413044] pt-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={createInvite}
                className="rounded-full border border-[#E7CBA8]/35 bg-[#302333]/80 px-3 py-1 text-[8px] font-semibold tracking-[.14em] text-[#E7CBA8] hover:border-[#FF6B67]"
              >
                {inviteCode ? `INVITE CODE: ${inviteCode}` : "CHALLENGE A FRIEND"}
              </button>
              <button
                type="button"
                onClick={cancelMatchmaking}
                className="rounded-full border border-[#413044] px-3 py-1 text-[8px] tracking-[.14em] text-[#B8AAB8] hover:text-[#F2EDE8]"
              >
                CANCEL
              </button>
            </div>
            <form onSubmit={acceptInvite} className="flex items-center gap-1.5">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="FRIEND CODE"
                className="w-28 rounded-full border border-[#413044] bg-[#0B080D] px-3 py-1 font-mono text-[9px] uppercase text-[#F2EDE8] outline-none focus:border-[#FF6B67]"
              />
              <button
                type="submit"
                className="rounded-full bg-[#FF6B67] px-3 py-1 text-[8px] font-bold tracking-[.12em] text-[#0B080D]"
              >
                JOIN
              </button>
            </form>
            {matchError && <div className="text-[9px] text-[#FF6B67]">{matchError}</div>}
          </div>
        )}
      </div>

      <div ref={playerCardRef} className="pointer-events-none absolute left-5 top-[31%] z-20 w-[min(245px,34vw)] rounded-xl border border-[#FF6B67]/35 bg-[#151019]/65 p-4 opacity-0 shadow-[0_18px_55px_rgba(0,0,0,.28)] backdrop-blur-xl md:left-10">
        <div className="flex items-center justify-between text-[7px] tracking-[.2em] text-[#FF6B67]"><span>YOUR SHIP</span><span>01 / PILOT</span></div>
        <div className="mt-2 text-lg font-semibold text-[#F2EDE8]">{displayPlayerName}</div>
        <div className="mt-1 text-[8px] tracking-[.14em] text-[#B8AAB8]">PILOT · LEVEL {displayPlayerLevel}</div>
        <div className="mt-3 flex items-center gap-2 text-[8px] tracking-[.15em] text-[#E7CBA8]"><span className="h-1.5 w-1.5 rounded-full bg-[#E7CBA8] shadow-[0_0_10px_#E7CBA8]" /> READY</div>
      </div>

      <div ref={rivalCardRef} className="pointer-events-none absolute right-5 top-[31%] z-20 w-[min(245px,34vw)] rounded-xl border border-[#E7CBA8]/35 bg-[#151019]/65 p-4 text-right opacity-0 shadow-[0_18px_55px_rgba(0,0,0,.28)] backdrop-blur-xl md:right-10">
        <div className="flex items-center justify-between text-[7px] tracking-[.2em] text-[#E7CBA8]"><span>02 / PILOT</span><span>RIVAL SHIP</span></div>
        <div className="mt-2 text-lg font-semibold text-[#F2EDE8]">{displayRivalName}</div>
        <div className="mt-1 text-[8px] tracking-[.14em] text-[#B8AAB8]">PILOT · LEVEL {displayRivalLevel}</div>
        <div className="mt-3 flex items-center justify-end gap-2 text-[8px] tracking-[.15em] text-[#E7CBA8]"><span className="h-1.5 w-1.5 rounded-full bg-[#E7CBA8] shadow-[0_0_10px_#E7CBA8]" /> READY</div>
      </div>

      {!started && (
        <div className="absolute inset-x-4 bottom-8 z-30 mx-auto flex justify-center md:bottom-10">
          <div className="w-full max-w-xl rounded-2xl border border-[#E7CBA8]/20 bg-[#151019]/78 p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,.42)] backdrop-blur-2xl md:p-8">
            <div className="text-[8px] tracking-[.28em] text-[#FF6B67]">FLIGHT SYSTEMS NOMINAL</div>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-.05em] text-[#F2EDE8] md:text-4xl">Ready to find your rival?</h1>
            <p className="mx-auto mt-3 max-w-lg text-[11px] leading-relaxed text-[#B8AAB8]">Your Interceptor is clear of the hangar. Enter ranked matchmaking to find another developer for the same debugging challenge.</p>
            <div className="mt-4 flex justify-center gap-2">
              {(["CLASSIC_DUEL", "COPILOT_DUEL"] as DuelQueueMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setQueueMode(m)}
                  className={`rounded-full border px-3.5 py-1.5 text-[8px] font-bold tracking-[.14em] transition ${
                    queueMode === m
                      ? "border-[#FF6B67] bg-[#FF6B67]/20 text-[#FF6B67]"
                      : "border-[#413044] text-[#B8AAB8] hover:text-[#F2EDE8]"
                  }`}
                >
                  {m === "CLASSIC_DUEL" ? "CLASSIC DUEL" : "CO-PILOT DUEL"}
                </button>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={startMatchmaking} className="rounded-full bg-[#FF6B67] px-6 py-3 text-[9px] font-extrabold tracking-[.14em] text-[#0B080D] shadow-[0_0_28px_rgba(255,107,103,.24)] transition hover:bg-[#FF8A7F]">
                {user ? "FIND YOUR RIVAL →" : "SIGN IN TO MATCHMAKE →"}
              </button>
              {onBack && <button type="button" onClick={onBack} className="rounded-full border border-[#E7CBA8]/30 px-5 py-3 text-[9px] tracking-[.14em] text-[#F2EDE8] transition hover:bg-white/5">BACK</button>}
            </div>
          </div>
        </div>
      )}

      <div ref={matchCardRef} className="pointer-events-none absolute inset-x-4 bottom-6 z-30 mx-auto w-[min(760px,calc(100%-32px))] translate-y-5 rounded-2xl border border-[#E7CBA8]/25 bg-[#151019]/84 p-5 opacity-0 shadow-[0_26px_90px_rgba(0,0,0,.5)] backdrop-blur-2xl md:bottom-8 md:p-6">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-[8px] font-bold tracking-[.28em] text-[#FF6B67]">MATCH FOUND · BOTH PILOTS READY</div>
            <div className="mt-2 text-2xl font-semibold tracking-[-.045em] text-[#F2EDE8] md:text-3xl">
              {foundMatch ? `Mission: ${foundMatch.challenge.title}` : "Your rival is locked in."}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[8px] tracking-[.14em] text-[#B8AAB8]">
              <span><b className="text-[#E7CBA8]">LANGUAGE</b> {language}</span>
              <span><b className="text-[#E7CBA8]">DIFFICULTY</b> {displayDifficulty}</span>
              <span><b className="text-[#E7CBA8]">TIME</b> {displayDuration}</span>
              <span><b className="text-[#E7CBA8]">FORMAT</b> {queueMode.replace("_", " ")}</span>
            </div>
          </div>
          <button type="button" onClick={handleEnterDuel} className="pointer-events-auto shrink-0 rounded-full bg-[#FF6B67] px-6 py-3 text-[9px] font-extrabold tracking-[.13em] text-[#0B080D] shadow-[0_0_28px_rgba(255,107,103,.22)] transition hover:bg-[#FF8A7F]">ENTER DEBUG DUEL ARENA →</button>
        </div>
        {handoffRequested && <div className="mt-4 text-[8px] tracking-[.17em] text-[#E7CBA8]">DUEL ARENA HANDOFF REQUESTED</div>}
      </div>

      <div className="pointer-events-none absolute bottom-4 right-5 z-20 text-right text-[7px] tracking-[.18em] text-[#B8AAB8]/75 md:bottom-7 md:right-9">ZEKKO FLIGHT SYSTEMS <span className="mx-2 text-[#FF6B67]">/</span> SCENE 05</div>

      {started && sequenceComplete && (
        <button type="button" onClick={handleReplay} className="absolute right-5 top-20 z-30 rounded-full border border-[#E7CBA8]/25 bg-[#151019]/72 px-4 py-2 text-[8px] tracking-[.13em] text-[#E7CBA8] backdrop-blur-xl hover:bg-[#302333]">REPLAY MATCH INTRO ↻</button>
      )}
    </main>
  );
}

useGLTF.preload(MODEL_URL);

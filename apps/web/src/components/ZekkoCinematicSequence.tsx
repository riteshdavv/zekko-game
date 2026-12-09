"use client";

/**
 * ZEKKO — PHASE 1 CINEMATIC SEQUENCE
 * Scenes 01–04 combined into one persistent R3F Canvas and one GSAP master timeline.
 *
 * Scene 01: The Hangar Reveal
 * Scene 02: The Ship Awakens
 * Scene 03: The Five Gateways
 * Scene 04: Launch Sequence
 *
 * Important continuity decisions:
 * - One Canvas remains mounted for the entire sequence.
 * - One hangar, one Interceptor instance, one camera, one master timeline.
 * - No full-screen black curtain/fade between scenes.
 * - Gateway selection pauses the timeline; selecting LAUNCH resumes the same timeline.
 * - The existing GLB is used without requiring Blender edits or new assets.
 */

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sparkles, Stars, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";
const FONT = 'var(--font-press-start-2p), "Space Grotesk", Inter, sans-serif';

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

type GatewayId =
  | "bug-hunt"
  | "code-survival"
  | "debug-duel"
  | "boss-fight"
  | "co-op-rescue";

type ModeData = {
  id: GatewayId;
  number: string;
  name: string;
  kicker: string;
  description: string;
  objective: string;
  accent: string;
  position: [number, number, number];
  rotation: number;
  motif: "bug" | "shield" | "duel" | "boss" | "team";
};

const MODES: ModeData[] = [
  {
    id: "bug-hunt",
    number: "01",
    name: "BUG HUNT",
    kicker: "INVESTIGATE · ISOLATE · FIX",
    description: "Track down a hidden defect, inspect the evidence and repair the underlying cause.",
    objective: "FIND THE ROOT CAUSE",
    accent: C.coral,
    position: [-15.2, 0.52, -13.6],
    rotation: 0.12,
    motif: "bug",
  },
  {
    id: "code-survival",
    number: "02",
    name: "CODE SURVIVAL",
    kicker: "ADAPT · DEBUG · SURVIVE",
    description: "Clear successive debugging rounds. Every incorrect patch costs a life; keep solving to survive.",
    objective: "PROTECT YOUR LIVES",
    accent: C.champagne,
    position: [-7.65, 0.52, -18.4],
    rotation: 0.055,
    motif: "shield",
  },
  {
    id: "debug-duel",
    number: "03",
    name: "1V1 DEBUG DUEL",
    kicker: "OUTFIX YOUR RIVAL",
    description: "Race another developer through the same broken project. The first fully validated fix wins.",
    objective: "FIRST VALID FIX WINS",
    accent: C.coral,
    position: [0, 0.52, -20.4],
    rotation: 0,
    motif: "duel",
  },
  {
    id: "boss-fight",
    number: "04",
    name: "BOSS FIGHT",
    kicker: "TRACE · REPAIR · RESTORE",
    description: "Debug a larger application with multiple interacting failures and restore its critical systems.",
    objective: "RESTORE EVERY SUBSYSTEM",
    accent: C.champagne,
    position: [7.65, 0.52, -18.4],
    rotation: -0.055,
    motif: "boss",
  },
  {
    id: "co-op-rescue",
    number: "05",
    name: "CO-OP RESCUE",
    kicker: "COORDINATE · REPAIR · RESCUE",
    description: "Join other developers, divide the investigation and bring a failing service back online.",
    objective: "RESTORE THE SERVICE",
    accent: C.coralHot,
    position: [15.2, 0.52, -13.6],
    rotation: -0.12,
    motif: "team",
  },
];

const DEFAULT_MODE: GatewayId = "debug-duel";

type ShipSystems = {
  status: THREE.MeshStandardMaterial[];
  nose: THREE.MeshStandardMaterial[];
  canards: THREE.MeshStandardMaterial[];
  wing: THREE.MeshStandardMaterial[];
  tail: THREE.MeshStandardMaterial[];
  engineRings: THREE.MeshStandardMaterial[];
  engineCores: THREE.MeshStandardMaterial[];
};

type GatewayMotion = {
  root: THREE.Group | null;
  field: THREE.MeshBasicMaterial | null;
  arch: THREE.MeshStandardMaterial | null;
  halo: THREE.MeshBasicMaterial | null;
  light: THREE.PointLight | null;
};

type MasterDirectorProps = {
  replayKey: number;
  timelineRef: MutableRefObject<gsap.core.Timeline | null>;
  shipRef: MutableRefObject<THREE.Group | null>;
  leftDoorRef: MutableRefObject<THREE.Group | null>;
  rightDoorRef: MutableRefObject<THREE.Group | null>;
  clampRefs: MutableRefObject<(THREE.Group | null)[]>;
  engineRefs: MutableRefObject<(THREE.Group | null)[]>;
  flareMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
  runwayMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
  gatewayRefs: MutableRefObject<GatewayMotion[]>;
  systems: ShipSystems;
  cockpitLightRef: MutableRefObject<THREE.PointLight | null>;
  engineLeftLightRef: MutableRefObject<THREE.PointLight | null>;
  engineRightLightRef: MutableRefObject<THREE.PointLight | null>;
  sweepLightRef: MutableRefObject<THREE.PointLight | null>;
  brandRef: RefObject<HTMLDivElement | null>;
  taglineRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  statusRef: RefObject<HTMLDivElement | null>;
  powerPanelRef: RefObject<HTMLDivElement | null>;
  powerProgressRef: RefObject<HTMLDivElement | null>;
  powerPercentRef: RefObject<HTMLSpanElement | null>;
  modePickerRef: RefObject<HTMLDivElement | null>;
  launchPanelRef: RefObject<HTMLDivElement | null>;
  launchTitleRef: RefObject<HTMLDivElement | null>;
  launchSubtitleRef: RefObject<HTMLDivElement | null>;
  speedRef: RefObject<HTMLDivElement | null>;
  launchProgressRef: RefObject<HTMLDivElement | null>;
  onGatewayReady: () => void;
  onComplete: () => void;
};

function Beam({
  position,
  size,
  color = C.aubergine,
  emissive = C.shadow,
  emissiveIntensity = 0.04,
  metalness = 0.72,
  roughness = 0.38,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  metalness?: number;
  roughness?: number;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function LightStrip({
  position,
  size,
  color = C.coral,
  opacity = 0.82,
  materialRef,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  opacity?: number;
  materialRef?: (material: THREE.MeshBasicMaterial | null) => void;
}) {
  const localRef = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => {
    materialRef?.(localRef.current);
  }, [materialRef]);
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial
        ref={localRef}
        color={color}
        transparent
        opacity={opacity}
        toneMapped={false}
      />
    </mesh>
  );
}

function HangarArchitecture({
  leftDoorRef,
  rightDoorRef,
  runwayMaterials,
}: {
  leftDoorRef: MutableRefObject<THREE.Group | null>;
  rightDoorRef: MutableRefObject<THREE.Group | null>;
  runwayMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
}) {
  const roofXs = [-27, -18, -9, 0, 9, 18, 27];
  const sideXs = [-28, -19, 19, 28];
  const runwaySegments = [-24, -17, -10, -3, 4, 11, 18, 25, 32, 39];

  const setRunwayMaterial = useCallback(
    (index: number) => (material: THREE.MeshBasicMaterial | null) => {
      runwayMaterials.current[index] = material;
    },
    [runwayMaterials],
  );

  return (
    <group>
      {/* A single continuous floor keeps all four acts in the same physical world. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.13, 6]} receiveShadow>
        <planeGeometry args={[150, 230]} />
        <meshPhysicalMaterial
          color="#1B1420"
          metalness={0.66}
          roughness={0.3}
          clearcoat={0.52}
          clearcoatRoughness={0.22}
        />
      </mesh>

      {/* Side walls, repeating structural ribs and maintenance walkways. */}
      {sideXs.map((x) => (
        <group key={`side-wall-${x}`}>
          <Beam position={[x, 9, 1]} size={[1.35, 18, 70]} color="#211923" />
          <Beam position={[x * 0.985, 16.55, 1]} size={[1.9, 0.65, 70]} color="#3A293C" />
          <LightStrip position={[x > 0 ? x - 0.73 : x + 0.73, 13.1, 1]} size={[0.05, 0.09, 60]} color={C.coral} opacity={0.65} />
        </group>
      ))}
      {[-26, -9, 9, 27].map((z) => (
        <group key={`depth-rib-${z}`}>
          {[-24.5, 24.5].map((x) => (
            <group key={`${x}-${z}`}>
              <Beam position={[x, 8.6, z]} size={[1.4, 17.2, 1.5]} color="#38283B" />
              <Beam position={[x, 15.9, z]} size={[2.2, 0.5, 2.2]} color="#604052" />
            </group>
          ))}
        </group>
      ))}
      {roofXs.map((x) => (
        <group key={`roof-truss-${x}`}>
          <Beam position={[x, 18.15, 1]} size={[0.8, 0.8, 70]} color="#302333" />
          <LightStrip position={[x, 17.65, 4]} size={[0.1, 0.035, 30]} color={x === 0 ? C.champagne : C.coral} opacity={0.55} />
        </group>
      ))}
      {[-27, -11, 5, 21, 35].map((z) => (
        <Beam key={`cross-truss-${z}`} position={[0, 18.1, z]} size={[58, 0.72, 0.9]} color="#3B2A3D" />
      ))}
      {[-1, 1].map((side) => (
        <group key={`walkway-${side}`}>
          <Beam position={[side * 22.2, 6.2, 0]} size={[5.2, 0.35, 53]} color="#493448" />
          {[-25, 0, 25].map((z) => (
            <Beam key={z} position={[side * 22.2, 7.1, z]} size={[5.1, 0.12, 0.18]} color="#765064" />
          ))}
        </group>
      ))}
      {[-18, -14, 14, 18].map((x) => (
        <LightStrip key={`floor-guide-${x}`} position={[x, -0.045, 2]} size={[0.055, 0.025, 58]} color={C.coral} opacity={0.58} />
      ))}

      {/* Rear observation window: the backdrop stays visible during the reveal. */}
      <Beam position={[-23.5, 8.5, -31]} size={[1.5, 17, 1.7]} color="#4A3046" />
      <Beam position={[23.5, 8.5, -31]} size={[1.5, 17, 1.7]} color="#4A3046" />
      <Beam position={[0, 17, -31]} size={[48.5, 1.3, 1.8]} color="#4A3046" />
      <Beam position={[0, 0.5, -31]} size={[48.5, 0.75, 1.8]} color="#4A3046" />
      <LightStrip position={[-22.55, 8.5, -30]} size={[0.12, 15.5, 0.12]} />
      <LightStrip position={[22.55, 8.5, -30]} size={[0.12, 15.5, 0.12]} />
      <LightStrip position={[0, 16.25, -30]} size={[44, 0.12, 0.12]} color={C.champagne} />

      {/* Main launch-door frame at the +Z end of the hangar. */}
      <Beam position={[-14, 8.4, 33.5]} size={[1.7, 17, 2]} color="#4A3046" />
      <Beam position={[14, 8.4, 33.5]} size={[1.7, 17, 2]} color="#4A3046" />
      <Beam position={[0, 17, 33.5]} size={[29, 1.5, 2]} color="#604052" />
      <Beam position={[0, 0.5, 33.5]} size={[29, 0.9, 2]} color="#604052" />
      <LightStrip position={[-13.05, 8.4, 32.4]} size={[0.12, 15.2, 0.12]} color={C.coral} />
      <LightStrip position={[13.05, 8.4, 32.4]} size={[0.12, 15.2, 0.12]} color={C.coral} />
      <LightStrip position={[0, 16.2, 32.4]} size={[25, 0.12, 0.12]} color={C.champagne} />

      {/* The doors are present from frame one and open later in the master timeline. */}
      <group ref={leftDoorRef} position={[-6.25, 8.35, 33.7]}>
        <Beam position={[0, 0, 0]} size={[13, 15.8, 0.85]} color="#291F2D" metalness={0.82} roughness={0.3} />
        <Beam position={[5.7, 0, -0.48]} size={[0.16, 14.8, 0.12]} color="#604052" />
        <LightStrip position={[5.9, 0, -0.53]} size={[0.08, 14.2, 0.07]} color={C.coral} />
        <Beam position={[0, 0, 0.5]} size={[11.5, 0.28, 0.12]} color="#493448" />
      </group>
      <group ref={rightDoorRef} position={[6.25, 8.35, 33.7]}>
        <Beam position={[0, 0, 0]} size={[13, 15.8, 0.85]} color="#291F2D" metalness={0.82} roughness={0.3} />
        <Beam position={[-5.7, 0, -0.48]} size={[0.16, 14.8, 0.12]} color="#604052" />
        <LightStrip position={[-5.9, 0, -0.53]} size={[0.08, 14.2, 0.07]} color={C.coral} />
        <Beam position={[0, 0, 0.5]} size={[11.5, 0.28, 0.12]} color="#493448" />
      </group>

      {/* Runway light segments are animated sequentially on launch. */}
      {[-8.5, 8.5].map((x) => (
        <group key={`runway-rail-${x}`}>
          <Beam position={[x, 0.05, 18]} size={[0.42, 0.12, 90]} color="#4B3448" metalness={0.84} />
          <LightStrip position={[x, 0.13, 18]} size={[0.08, 0.035, 88]} color={C.coral} opacity={0.3} />
        </group>
      ))}
      {runwaySegments.map((z, index) => (
        <group key={`runway-segment-${z}`}>
          <LightStrip
            position={[-5.8, 0.08, z]}
            size={[0.5, 0.07, 1.9]}
            color={C.coral}
            opacity={0.12}
            materialRef={setRunwayMaterial(index * 2)}
          />
          <LightStrip
            position={[5.8, 0.08, z]}
            size={[0.5, 0.07, 1.9]}
            color={C.champagne}
            opacity={0.12}
            materialRef={setRunwayMaterial(index * 2 + 1)}
          />
        </group>
      ))}
      {[-12.5, 12.5].map((x) => (
        <LightStrip key={`door-warning-${x}`} position={[x, 0.025, 31.6]} size={[0.3, 0.035, 3.2]} color={C.coral} opacity={0.65} />
      ))}
    </group>
  );
}

function DockingPlatform() {
  return (
    <group>
      <mesh position={[0, 0.28, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[11.4, 11.8, 0.56, 128]} />
        <meshStandardMaterial color="#2A1E30" metalness={0.84} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.575, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[10.85, 0.075, 10, 160]} />
        <meshBasicMaterial color={C.coral} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.582, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[9.7, 0.035, 8, 160]} />
        <meshBasicMaterial color={C.champagne} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.59, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.9, 8.02, 128]} />
        <meshBasicMaterial color="#8B596F" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.cos(angle) * 10.3, 0.62, Math.sin(angle) * 10.3]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[0.95, 0.055, 0.16]} />
            <meshBasicMaterial color={index % 3 === 0 ? C.champagne : C.coral} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

function DockingClamps({ clampRefs }: { clampRefs: MutableRefObject<(THREE.Group | null)[]> }) {
  const positions: [number, number, number][] = [
    [-7.4, 0.5, -4.4],
    [7.4, 0.5, -4.4],
    [-7.4, 0.5, 4.3],
    [7.4, 0.5, 4.3],
  ];
  return (
    <group>
      {positions.map((position, index) => (
        <group key={index} ref={(node) => { clampRefs.current[index] = node; }} position={position}>
          <Beam position={[0, 0.45, 0]} size={[1.45, 0.9, 1.55]} color="#493448" />
          <Beam position={[0, 1.1, 0]} size={[0.9, 0.35, 0.9]} color="#765064" />
          <Beam position={[0, 1.55, 0]} size={[0.34, 0.65, 0.34]} color="#604052" />
          <mesh position={[0, 1.9, 0]}>
            <sphereGeometry args={[0.26, 16, 16]} />
            <meshBasicMaterial color={C.coral} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LaunchTunnel() {
  return (
    <group>
      {[47, 62, 78, 96].map((z, index) => (
        <group key={z} position={[0, 8.8, z]}>
          <mesh>
            <torusGeometry args={[11.7 - index * 0.25, 0.24, 14, 100]} />
            <meshStandardMaterial
              color="#493448"
              metalness={0.8}
              roughness={0.28}
              emissive={C.coral}
              emissiveIntensity={index === 0 ? 0.28 : 0.12}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[10.95 - index * 0.25, 0.055, 8, 100]} />
            <meshBasicMaterial color={index % 2 === 0 ? C.coral : C.champagne} toneMapped={false} />
          </mesh>
          {[-1, 1].map((side) => (
            <Beam key={side} position={[side * 11.4, -4.2, 0]} size={[0.32, 8.4, 0.45]} color="#302333" />
          ))}
        </group>
      ))}
      {[-9, 9].map((x) => (
        <Beam key={x} position={[x, 0.18, 71]} size={[0.38, 0.36, 62]} color="#4A3046" />
      ))}
    </group>
  );
}

function SpaceBackdrop() {
  return (
    <group>
      <mesh position={[7, 8, -59]}>
        <sphereGeometry args={[18, 64, 64]} />
        <meshStandardMaterial color="#492B48" emissive="#6D304F" emissiveIntensity={0.32} roughness={0.95} metalness={0.08} />
      </mesh>
      <mesh position={[7, 8, -59]} scale={18.35}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color={C.coral} transparent opacity={0.055} side={THREE.BackSide} />
      </mesh>
      <Stars radius={190} depth={150} count={3200} factor={4} saturation={0.12} fade speed={0.25} />
      <mesh position={[31, 28, 132]}>
        <sphereGeometry args={[21, 48, 48]} />
        <meshStandardMaterial color="#4B3448" roughness={0.92} emissive="#5E283F" emissiveIntensity={0.16} />
      </mesh>
      <mesh position={[26, 28, 130]}>
        <sphereGeometry args={[21.3, 48, 48]} />
        <meshBasicMaterial color={C.coralHot} transparent opacity={0.09} side={THREE.BackSide} />
      </mesh>
      <pointLight position={[14, 37, 114]} intensity={70} distance={110} color={C.champagne} />
      <Sparkles count={220} scale={[70, 32, 150]} position={[0, 12, 68]} size={2.1} speed={0.22} opacity={0.58} color={C.champagne} />
    </group>
  );
}

function HangarLighting() {
  return (
    <>
      <ambientLight intensity={0.48} color="#B59CAD" />
      <hemisphereLight args={[C.champagne, C.midnight, 0.86]} />
      <directionalLight
        position={[7, 19, 12]}
        intensity={3.2}
        color={C.ivory}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />
      <spotLight position={[0, 23, 5]} angle={0.6} penumbra={0.78} intensity={5.3} distance={76} color={C.champagne} castShadow />
      <pointLight position={[-18, 8, 7]} intensity={28} distance={36} color={C.coral} />
      <pointLight position={[18, 8, -8]} intensity={20} distance={34} color="#B75A7A" />
      <pointLight position={[0, 12, 33]} intensity={15} distance={35} color={C.coral} />
    </>
  );
}

function GatewaySigil({ motif, accent }: { motif: ModeData["motif"]; accent: string }) {
  const bright = useMemo(() => new THREE.MeshStandardMaterial({
    color: C.ivory,
    metalness: 0.5,
    roughness: 0.28,
    emissive: accent,
    emissiveIntensity: 0.9,
  }), [accent]);
  const shaded = useMemo(() => new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.42,
    roughness: 0.35,
    emissive: accent,
    emissiveIntensity: 0.5,
  }), [accent]);
  useEffect(() => () => { bright.dispose(); shaded.dispose(); }, [bright, shaded]);

  if (motif === "bug") {
    return (
      <group position={[0, 3.55, 0.4]}>
        <mesh material={bright} scale={[0.42, 0.62, 0.28]}><icosahedronGeometry args={[1, 1]} /></mesh>
        <mesh position={[0, 0.72, 0]} material={shaded} scale={[0.25, 0.25, 0.22]}><sphereGeometry args={[1, 16, 16]} /></mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            {[-0.35, 0, 0.35].map((offset) => (
              <mesh key={offset} position={[side * (0.48 + Math.abs(offset) * 0.28), offset, 0]} rotation={[0, 0, side * -0.48]} material={shaded}>
                <cylinderGeometry args={[0.045, 0.045, 0.62, 8]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    );
  }
  if (motif === "shield") {
    return (
      <group position={[0, 3.55, 0.4]}>
        <mesh material={shaded} rotation={[0, 0, Math.PI / 4]} scale={[0.95, 1.12, 0.22]}><octahedronGeometry args={[1, 0]} /></mesh>
        <mesh material={bright} scale={[0.48, 0.62, 0.24]}><icosahedronGeometry args={[1, 0]} /></mesh>
      </group>
    );
  }
  if (motif === "duel") {
    return (
      <group position={[0, 3.55, 0.4]}>
        <mesh material={bright} rotation={[0, 0, 0.68]} position={[-0.18, 0, 0]}><boxGeometry args={[0.16, 1.7, 0.16]} /></mesh>
        <mesh material={shaded} rotation={[0, 0, -0.68]} position={[0.18, 0, 0]}><boxGeometry args={[0.16, 1.7, 0.16]} /></mesh>
        <mesh material={bright}><octahedronGeometry args={[0.42, 1]} /></mesh>
      </group>
    );
  }
  if (motif === "boss") {
    return (
      <group position={[0, 3.55, 0.4]}>
        {[0.82, 0.58, 0.34].map((radius, index) => (
          <mesh key={radius} material={index === 1 ? bright : shaded} rotation={[0, 0, index * 0.6]}>
            <torusGeometry args={[radius, 0.07, 10, 48]} />
          </mesh>
        ))}
        <mesh material={bright} scale={0.23}><icosahedronGeometry args={[1, 1]} /></mesh>
      </group>
    );
  }
  return (
    <group position={[0, 3.55, 0.4]}>
      {[[-0.62, -0.25, 0], [0.62, -0.25, 0], [0, 0.72, 0]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} material={i === 1 ? bright : shaded}>
          <icosahedronGeometry args={[0.32, 1]} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, -0.04]} rotation={[0, 0, Math.PI / 2]} material={bright}><cylinderGeometry args={[0.035, 0.035, 1.55, 8]} /></mesh>
      <mesh position={[-0.31, 0.24, -0.04]} rotation={[0, 0, -0.95]} material={bright}><cylinderGeometry args={[0.035, 0.035, 1.22, 8]} /></mesh>
      <mesh position={[0.31, 0.24, -0.04]} rotation={[0, 0, 0.95]} material={bright}><cylinderGeometry args={[0.035, 0.035, 1.22, 8]} /></mesh>
    </group>
  );
}

function Gateway({ data, motion }: { data: ModeData; motion: GatewayMotion }) {
  const innerRingRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (innerRingRef.current) innerRingRef.current.rotation.z += delta * 0.28;
    if (outerRingRef.current) outerRingRef.current.rotation.z -= delta * 0.14;
  });

  return (
    <group
      ref={(node) => { motion.root = node; }}
      position={data.position}
      rotation={[0, data.rotation, 0]}
      scale={0.001}
    >
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.15, 3.45, 0.36, 8]} />
        <meshStandardMaterial color="#241A29" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.55, 2.85, 0.16, 8]} />
        <meshStandardMaterial color="#302333" metalness={0.82} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.515, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.72, 0.05, 8, 64]} />
        <meshBasicMaterial ref={(node) => { motion.halo = node; }} color={data.accent} transparent opacity={0.08} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.12, 2.18, 8]} />
        <meshBasicMaterial color={C.champagne} transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.35, -0.06]}>
        <circleGeometry args={[2.05, 48]} />
        <meshBasicMaterial
          ref={(node) => { motion.field = node; }}
          color={data.accent}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 3.35, -0.02]}>
        <circleGeometry args={[1.82, 48]} />
        <meshBasicMaterial color={C.aubergine} transparent opacity={0.32} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 2.25, 3.1, 0.18]} rotation={[0, 0, side * 0.1]}>
          <Beam position={[0, 0, 0]} size={[0.42, 5.6, 0.72]} color="#302333" emissive={data.accent} emissiveIntensity={0.08} />
          <Beam position={[-side * 0.22, 0, 0.22]} size={[0.07, 4.9, 0.08]} color={data.accent} emissive={data.accent} emissiveIntensity={1.6} />
          <Beam position={[side * 0.12, -2.1, 0]} size={[0.56, 1.2, 0.92]} color="#241A29" />
        </group>
      ))}
      <group position={[0, 6.15, 0.2]}>
        <Beam position={[0, 0, 0]} size={[3.6, 0.34, 0.76]} color="#413044" emissive={data.accent} emissiveIntensity={0.1} />
        <Beam position={[0, 0.36, 0.05]} size={[1.4, 0.38, 0.62]} color="#302333" emissive={C.champagne} emissiveIntensity={0.12} />
        <Beam position={[-1.45, 0.28, 0]} size={[0.9, 0.14, 0.45]} color="#493448" />
        <Beam position={[1.45, 0.28, 0]} size={[0.9, 0.14, 0.45]} color="#493448" />
      </group>
      <mesh position={[0, 3.35, 0.18]}>
        <torusGeometry args={[2.18, 0.15, 16, 48]} />
        <meshStandardMaterial
          ref={(node) => { motion.arch = node; }}
          color="#413044"
          metalness={0.85}
          roughness={0.25}
          emissive={data.accent}
          emissiveIntensity={0.08}
        />
      </mesh>
      <mesh ref={outerRingRef} position={[0, 3.35, 0.28]}>
        <torusGeometry args={[1.95, 0.035, 8, 12]} />
        <meshBasicMaterial color={C.champagne} transparent opacity={0.65} toneMapped={false} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 3.35, 0.32]}>
        <torusGeometry args={[1.76, 0.04, 8, 8]} />
        <meshBasicMaterial color={data.accent} transparent opacity={0.75} toneMapped={false} />
      </mesh>
      <GatewaySigil motif={data.motif} accent={data.accent} />
      {[-0.44, 0, 0.44].map((x, index) => (
        <mesh key={index} position={[x, 6.72, 0.36]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshBasicMaterial color={index === 1 ? C.ivory : data.accent} toneMapped={false} />
        </mesh>
      ))}
      <pointLight
        ref={(node) => { motion.light = node; }}
        position={[0, 3.35, 1.35]}
        color={data.accent}
        intensity={0}
        distance={12}
        decay={2}
      />
      <Sparkles count={42} position={[0, 3.3, 0.3]} scale={[4.2, 5.6, 0.75]} size={1.4} speed={0.12} opacity={0.38} color={data.accent} />
    </group>
  );
}

function GatewayArray({ motionRefs }: { motionRefs: MutableRefObject<GatewayMotion[]> }) {
  return (
    <group>
      {MODES.map((mode, index) => (
        <Gateway key={mode.id} data={mode} motion={motionRefs.current[index]} />
      ))}
    </group>
  );
}

function InterceptorRig({
  shipRef,
  engineRefs,
  flareMaterials,
  cockpitLightRef,
  engineLeftLightRef,
  engineRightLightRef,
  onReady,
}: {
  shipRef: MutableRefObject<THREE.Group | null>;
  engineRefs: MutableRefObject<(THREE.Group | null)[]>;
  flareMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
  cockpitLightRef: MutableRefObject<THREE.PointLight | null>;
  engineLeftLightRef: MutableRefObject<THREE.PointLight | null>;
  engineRightLightRef: MutableRefObject<THREE.PointLight | null>;
  onReady: (systems: ShipSystems) => void;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    const systems: ShipSystems = {
      status: [], nose: [], canards: [], wing: [], tail: [], engineRings: [], engineCores: [],
    };
    clone.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const cloned = Array.isArray(mesh.material)
        ? mesh.material.map((material) => material.clone())
        : mesh.material.clone();
      mesh.material = cloned;
      const materials = Array.isArray(cloned) ? cloned : [cloned];
      const emissive = materials.filter(
        (material): material is THREE.MeshStandardMaterial =>
          (material as THREE.MeshStandardMaterial).isMeshStandardMaterial === true,
      );
      const name = mesh.name;
      emissive.forEach((material) => { material.emissiveIntensity = 0.015; });
      if (name.includes("62_Status_Lamp")) systems.status.push(...emissive);
      if (name.includes("70_Nose_Sensor") || name.includes("71_Nose_Sensor")) systems.nose.push(...emissive);
      if (name.includes("21_Canard") && name.includes("Light")) systems.canards.push(...emissive);
      if (name.includes("Wing_") && name.includes("Light")) systems.wing.push(...emissive);
      if (name.includes("Tail_Fin") && name.includes("Coral_Edge")) systems.tail.push(...emissive);
      if (name.includes("Emissive_Ring")) systems.engineRings.push(...emissive);
      if (name.includes("Engine") && name.includes("Core")) systems.engineCores.push(...emissive);
    });
    return { model: clone, systems };
  }, [scene]);

  useEffect(() => { onReady(prepared.systems); }, [onReady, prepared.systems]);

  return (
    <group ref={shipRef}>
      {/* Existing model axes: nose +Z; approximately 13 × 3.5 × 13 units. */}
      <primitive object={prepared.model} position={[0, 1.72, 0]} />
      {[-2.35, 2.35].map((x, index) => (
        <group key={`engine-housing-${index}`} position={[x, 1.6, -6.35]}>
          <mesh>
            <torusGeometry args={[0.75, 0.095, 10, 40]} />
            <meshBasicMaterial color={C.coral} transparent opacity={0.12} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.14]}>
            <cylinderGeometry args={[0.49, 0.61, 0.2, 32]} />
            <meshStandardMaterial color="#211923" metalness={0.88} roughness={0.24} emissive={C.coral} emissiveIntensity={0.1} />
          </mesh>
        </group>
      ))}
      {/* These lights are children of the ship rig, so they travel with the GLB during launch. */}
      <pointLight ref={cockpitLightRef} position={[0, 3.1, 3.2]} intensity={0} color={C.champagne} distance={9} />
      <pointLight ref={engineLeftLightRef} position={[-2.35, 1.7, -7.1]} intensity={0} color={C.coral} distance={20} />
      <pointLight ref={engineRightLightRef} position={[2.35, 1.7, -7.1]} intensity={0} color={C.coral} distance={20} />
      <group>
        {[-2.35, 2.35].map((x, index) => (
          <group
            key={`engine-exhaust-${index}`}
            ref={(node) => { engineRefs.current[index] = node; }}
            position={[x, 1.6, -6.85]}
            scale={0.015}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.55, 5.8, 32, 1, true]} />
              <meshBasicMaterial
                ref={(node) => { flareMaterials.current[index] = node; }}
                color={C.coral}
                transparent
                opacity={0}
                side={THREE.DoubleSide}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <pointLight color={C.coral} intensity={0} distance={13} decay={2} />
          </group>
        ))}
      </group>
    </group>
  );
}

function LaunchParticles() {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.z += delta * 0.006;
    group.current.position.z = 84 + Math.sin(state.clock.elapsedTime * 0.22) * 1.8;
  });
  return (
    <group ref={group} position={[0, 9, 84]}>
      <Sparkles count={260} scale={[34, 22, 84]} size={2.5} speed={0.8} opacity={0.72} color={C.ivory} />
      <Sparkles count={85} scale={[18, 12, 55]} size={3.2} speed={1.2} opacity={0.76} color={C.coral} />
    </group>
  );
}

function powerSignals(
  timeline: gsap.core.Timeline,
  materials: THREE.MeshStandardMaterial[],
  intensity: number,
  start: number,
  duration = 0.55,
  stagger = 0.055,
) {
  materials.forEach((material, index) => {
    timeline.to(material, { emissiveIntensity: intensity, duration, ease: "power2.out" }, start + index * stagger);
  });
}

function MasterDirector(props: MasterDirectorProps) {
  const { camera } = useThree();
  const {
    timelineRef, shipRef, leftDoorRef, rightDoorRef, clampRefs, engineRefs,
    flareMaterials, runwayMaterials, gatewayRefs, systems, replayKey,
    cockpitLightRef, engineLeftLightRef, engineRightLightRef, sweepLightRef,
    brandRef, taglineRef, stageRef, statusRef, powerPanelRef, powerProgressRef,
    powerPercentRef, modePickerRef, launchPanelRef, launchTitleRef,
    launchSubtitleRef, speedRef, launchProgressRef, onGatewayReady, onComplete,
  } = props;
  const lookTarget = useRef(new THREE.Vector3(0, 4.2, -2));
  const speedProxy = useRef({ value: 0 });

  useFrame(() => {
    camera.lookAt(lookTarget.current);
    if (speedRef.current) {
      speedRef.current.textContent = `${Math.round(speedProxy.current.value).toString().padStart(3, "0")} KM/H`;
    }
  });

  useEffect(() => {

    // Reset all animated state before creating one uninterrupted master timeline.
    camera.position.set(0, 19, 70);
    lookTarget.current.set(0, 4.2, -2);
    camera.lookAt(lookTarget.current);
    if (shipRef.current) {
      shipRef.current.position.set(0, 0, 0);
      shipRef.current.rotation.set(0, 0, 0);
      shipRef.current.scale.setScalar(1);
    }
    // Doors begin partially retracted so they do not occlude the ship in the opening camera shot.
    if (leftDoorRef.current) leftDoorRef.current.position.x = -15.4;
    if (rightDoorRef.current) rightDoorRef.current.position.x = 15.4;
    clampRefs.current.forEach((clamp, index) => {
      if (!clamp) return;
      const positions: [number, number, number][] = [
        [-7.4, 0.5, -4.4], [7.4, 0.5, -4.4], [-7.4, 0.5, 4.3], [7.4, 0.5, 4.3],
      ];
      clamp.position.set(...positions[index]);
      clamp.rotation.set(0, 0, 0);
      clamp.scale.setScalar(1);
    });
    engineRefs.current.forEach((engine) => engine?.scale.setScalar(0.015));
    flareMaterials.current.forEach((material) => { if (material) material.opacity = 0; });
    runwayMaterials.current.forEach((material) => { if (material) material.opacity = 0.12; });
    gatewayRefs.current.forEach((motion) => {
      motion.root?.scale.setScalar(0.001);
      if (motion.field) motion.field.opacity = 0;
      if (motion.halo) motion.halo.opacity = 0.08;
      if (motion.arch) motion.arch.emissiveIntensity = 0.04;
      if (motion.light) motion.light.intensity = 0;
    });
    const allShipMaterials = [
      ...systems.status, ...systems.nose, ...systems.canards, ...systems.wing,
      ...systems.tail, ...systems.engineRings, ...systems.engineCores,
    ];
    allShipMaterials.forEach((material) => { material.emissiveIntensity = 0.015; });
    if (cockpitLightRef.current) cockpitLightRef.current.intensity = 0;
    if (engineLeftLightRef.current) engineLeftLightRef.current.intensity = 0;
    if (engineRightLightRef.current) engineRightLightRef.current.intensity = 0;
    if (sweepLightRef.current) sweepLightRef.current.intensity = 0;
    if (powerPanelRef.current) gsap.set(powerPanelRef.current, { autoAlpha: 0, x: 24 });
    if (brandRef.current) gsap.set(brandRef.current, { autoAlpha: 0, y: 18 });
    if (taglineRef.current) gsap.set(taglineRef.current, { autoAlpha: 0, y: 12 });
    if (modePickerRef.current) gsap.set(modePickerRef.current, { autoAlpha: 0, y: 24 });
    if (launchPanelRef.current) gsap.set(launchPanelRef.current, { autoAlpha: 0, y: 16 });
    if (launchTitleRef.current) gsap.set(launchTitleRef.current, { autoAlpha: 0, y: 18 });
    if (launchSubtitleRef.current) gsap.set(launchSubtitleRef.current, { autoAlpha: 0, y: 10 });
    if (powerProgressRef.current) gsap.set(powerProgressRef.current, { scaleX: 0, transformOrigin: "left center" });
    if (launchProgressRef.current) gsap.set(launchProgressRef.current, { scaleX: 0, transformOrigin: "left center" });
    if (powerPercentRef.current) powerPercentRef.current.textContent = "00";
    if (stageRef.current) stageRef.current.textContent = "01 / HANGAR REVEAL";
    if (statusRef.current) statusRef.current.textContent = "HANGAR SYSTEMS STANDBY";
    speedProxy.current.value = 0;

    const tl = gsap.timeline({ defaults: { ease: "power2.inOut" }, onComplete });
    timelineRef.current = tl;

    // -----------------------------------------------------------------------
    // SCENE 01 — THE HANGAR REVEAL (0.00–3.90s)
    // The world is visible immediately; only typography animates in.
    // -----------------------------------------------------------------------
    tl.to(camera.position, { x: 0, y: 13.5, z: 44, duration: 2.35, ease: "power2.out" }, 0);
    tl.to(lookTarget.current, { x: 0, y: 4.2, z: -2, duration: 2.35, ease: "power2.out" }, 0);
    tl.to(camera.position, { x: 7.6, y: 5.4, z: 17.5, duration: 1.55, ease: "power2.inOut" }, 2.15);
    tl.to(lookTarget.current, { x: 0, y: 1.45, z: 0.5, duration: 1.55, ease: "power2.inOut" }, 2.15);
    if (brandRef.current) {
      tl.to(brandRef.current, { autoAlpha: 1, y: 0, duration: 0.75, ease: "power3.out" }, 2.25);
      tl.to(brandRef.current, { autoAlpha: 0, y: -10, duration: 0.55, ease: "power2.in" }, 3.55);
    }
    if (taglineRef.current) {
      tl.to(taglineRef.current, { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" }, 2.78);
      tl.to(taglineRef.current, { autoAlpha: 0, y: -8, duration: 0.5, ease: "power2.in" }, 3.62);
    }
    tl.call(() => { if (stageRef.current) stageRef.current.textContent = "02 / THE SHIP AWAKENS"; }, [], 3.86);

    // -----------------------------------------------------------------------
    // SCENE 02 — THE SHIP AWAKENS (3.90–16.35s)
    // Same ship, same hangar, same Canvas. Power systems activate in layers.
    // -----------------------------------------------------------------------
    const awaken = 3.9;
    if (powerPanelRef.current) tl.to(powerPanelRef.current, { autoAlpha: 1, x: 0, duration: 0.7, ease: "power3.out" }, awaken + 0.4);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "AUXILIARY BUS ONLINE"; }, [], awaken + 0.9);
    powerSignals(tl, systems.status, 0.75, awaken + 1.0, 0.45, 0.12);
    powerSignals(tl, systems.nose, 1.45, awaken + 1.45, 0.5, 0.04);

    tl.to(camera.position, { x: 4.25, y: 4.15, z: 11.8, duration: 2.25, ease: "power2.inOut" }, awaken + 1.55);
    tl.to(lookTarget.current, { x: 0, y: 2.5, z: 2.45, duration: 2.25, ease: "power2.inOut" }, awaken + 1.55);
    if (cockpitLightRef.current) tl.to(cockpitLightRef.current, { intensity: 4.2, duration: 1.15, ease: "power2.out" }, awaken + 2.35);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "AVIONICS INITIALIZED"; }, [], awaken + 2.55);

    tl.to(camera.position, { x: 14.6, y: 3.75, z: 1.6, duration: 2.05, ease: "power2.inOut" }, awaken + 3.75);
    tl.to(lookTarget.current, { x: 0, y: 1.7, z: 0.2, duration: 2.05, ease: "power2.inOut" }, awaken + 3.75);
    if (sweepLightRef.current) {
      tl.set(sweepLightRef.current.position, { x: -8, y: 4.4, z: 0.8 }, awaken + 3.75);
      tl.set(sweepLightRef.current, { intensity: 42 }, awaken + 3.75);
      tl.to(sweepLightRef.current.position, { x: 8, duration: 1.8, ease: "sine.inOut" }, awaken + 3.75);
      tl.to(sweepLightRef.current, { intensity: 0, duration: 0.3 }, awaken + 5.45);
    }
    powerSignals(tl, systems.canards, 1.0, awaken + 3.8, 0.36, 0.06);
    powerSignals(tl, systems.wing, 1.35, awaken + 4.05, 0.5, 0.14);
    powerSignals(tl, systems.tail, 0.9, awaken + 4.75, 0.45, 0.12);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "FLIGHT CONTROL ONLINE"; }, [], awaken + 4.8);

    tl.to(camera.position, { x: 1.8, y: 4.2, z: -14.7, duration: 2.05, ease: "power2.inOut" }, awaken + 5.75);
    tl.to(lookTarget.current, { x: 0, y: 1.85, z: -5.4, duration: 2.05, ease: "power2.inOut" }, awaken + 5.75);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "REACTOR PRE-CHARGE"; }, [], awaken + 6.1);
    powerSignals(tl, systems.engineRings, 1.55, awaken + 6.35, 0.6, 0.2);
    if (engineRightLightRef.current) tl.to(engineRightLightRef.current, { intensity: 24, duration: 0.85, ease: "power3.out" }, awaken + 7.05);
    powerSignals(tl, systems.engineCores.slice(0, 1), 2.4, awaken + 7.05, 0.75, 0);
    if (engineLeftLightRef.current) tl.to(engineLeftLightRef.current, { intensity: 24, duration: 0.85, ease: "power3.out" }, awaken + 7.65);
    powerSignals(tl, systems.engineCores.slice(1), 2.4, awaken + 7.65, 0.75, 0);
    powerSignals(tl, systems.engineRings, 2.05, awaken + 8.25, 0.65, 0.08);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "TWIN REACTORS ONLINE"; }, [], awaken + 8.25);

    tl.to(camera.position, { x: 8.4, y: 6.0, z: 19.5, duration: 2.35, ease: "power3.inOut" }, awaken + 8.9);
    tl.to(lookTarget.current, { x: 0, y: 1.45, z: 0.5, duration: 2.35, ease: "power3.inOut" }, awaken + 8.9);
    const powerCounter = { value: 0 };
    tl.to(powerCounter, {
      value: 100,
      duration: 2.2,
      ease: "power2.out",
      onUpdate: () => { if (powerPercentRef.current) powerPercentRef.current.textContent = String(Math.round(powerCounter.value)).padStart(2, "0"); },
    }, awaken + 9.0);
    if (powerProgressRef.current) tl.to(powerProgressRef.current, { scaleX: 1, duration: 2.2, ease: "power2.out" }, awaken + 9.0);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "ALL FLIGHT SYSTEMS ONLINE"; }, [], awaken + 11.05);
    if (powerPanelRef.current) tl.to(powerPanelRef.current, { autoAlpha: 0, x: 18, duration: 0.6, ease: "power2.in" }, awaken + 11.85);
    tl.call(() => { if (stageRef.current) stageRef.current.textContent = "03 / THE FIVE GATEWAYS"; }, [], awaken + 12.35);

    // -----------------------------------------------------------------------
    // SCENE 03 — THE FIVE GATEWAYS (16.35–23.10s)
    // Physical gateway objects assemble in the existing hangar behind the ship.
    // The player chooses a mode; the master timeline pauses at the selection.
    // -----------------------------------------------------------------------
    const gateways = 16.35;
    tl.to(camera.position, { x: 0, y: 11.8, z: 43.5, duration: 5.15, ease: "power3.inOut" }, gateways + 0.45);
    tl.to(lookTarget.current, { x: 0, y: 4.25, z: -8.8, duration: 5.15, ease: "power3.inOut" }, gateways + 0.45);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "SCANNING ARENA NETWORK"; }, [], gateways + 1.0);
    const revealStarts = [1.45, 2.08, 2.71, 3.34, 3.97];
    gatewayRefs.current.forEach((motion, index) => {
      const at = gateways + revealStarts[index];
      if (motion.root) tl.to(motion.root.scale, { x: 1.48, y: 1.48, z: 1.48, duration: 0.95, ease: "back.out(1.45)" }, at);
      if (motion.field) tl.to(motion.field, { opacity: 0.28, duration: 0.9, ease: "power2.out" }, at + 0.18);
      if (motion.arch) tl.to(motion.arch, { emissiveIntensity: 0.95, duration: 0.75, ease: "power2.out" }, at + 0.12);
      if (motion.halo) tl.to(motion.halo, { opacity: 0.92, duration: 0.7, ease: "power2.out" }, at + 0.25);
      if (motion.light) tl.to(motion.light, { intensity: 13, duration: 0.8, ease: "power2.out" }, at + 0.2);
    });
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "FIVE GATEWAYS ONLINE · SELECT YOUR MODE"; }, [], gateways + 5.05);
    if (modePickerRef.current) tl.to(modePickerRef.current, { autoAlpha: 1, y: 0, duration: 0.85, ease: "power3.out" }, gateways + 5.75);
    tl.addPause(gateways + 6.75, onGatewayReady);

    // -----------------------------------------------------------------------
    // SCENE 04 — LAUNCH SEQUENCE (resumes after a mode is selected)
    // Orbit around the still-docked ship to face the launch doors. No cut/fade.
    // -----------------------------------------------------------------------
    const launch = gateways + 6.75;
    tl.call(() => { if (stageRef.current) stageRef.current.textContent = "04 / LAUNCH SEQUENCE"; }, [], launch + 0.02);
    if (modePickerRef.current) tl.to(modePickerRef.current, { autoAlpha: 0, y: 20, duration: 0.55, ease: "power2.in" }, launch + 0.02);
    if (launchPanelRef.current) tl.to(launchPanelRef.current, { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" }, launch + 0.18);
    if (launchTitleRef.current) tl.to(launchTitleRef.current, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" }, launch + 0.28);
    if (launchSubtitleRef.current) tl.to(launchSubtitleRef.current, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, launch + 0.58);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "ROUTE LOCKED · ORBITING TO LAUNCH VECTOR"; }, [], launch + 0.3);

    // Continuous overhead crane move: rise above the hangar roof, travel over
    // the Interceptor, then descend behind it into the launch vector. This is
    // deliberately one camera path, not a cut between two camera setups.
    const cameraPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 11.8, 43.5),
      new THREE.Vector3(0, 25.5, 43.5),
      new THREE.Vector3(0, 28.5, 12),
      new THREE.Vector3(0, 24.5, -15),
      new THREE.Vector3(0, 6.8, -26),
    ]);
    const targetPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 4.25, -8.8),
      new THREE.Vector3(0, 2.8, -2),
      new THREE.Vector3(0, 2.2, 9),
      new THREE.Vector3(0, 2.0, 22),
      new THREE.Vector3(0, 2.0, 31),
    ]);
    const crane = { progress: 0 };
    tl.to(crane, {
      progress: 1,
      duration: 3.7,
      ease: "power2.inOut",
      onUpdate: () => {
        camera.position.copy(cameraPath.getPoint(crane.progress));
        lookTarget.current.copy(targetPath.getPoint(crane.progress));
      },
    }, launch + 0.15);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "DOCKING CLAMPS RELEASED"; }, [], launch + 2.2);

    clampRefs.current.forEach((clamp, index) => {
      if (!clamp) return;
      const side = clamp.position.x < 0 ? -1 : 1;
      const front = clamp.position.z > 0 ? 1 : -1;
      tl.to(clamp.position, {
        x: side * 9.8,
        y: -0.2,
        z: clamp.position.z + front * 1.35,
        duration: 1.15,
        ease: "power3.in",
      }, launch + 2.05 + index * 0.08);
      tl.to(clamp.rotation, { z: side * -0.28, duration: 0.8, ease: "power2.inOut" }, launch + 2.08 + index * 0.08);
      tl.to(clamp.scale, { y: 0.12, duration: 0.45, ease: "power2.in" }, launch + 3.02 + index * 0.04);
    });

    if (leftDoorRef.current) tl.to(leftDoorRef.current.position, { x: -21.2, duration: 1.65, ease: "power3.inOut" }, launch + 3.0);
    if (rightDoorRef.current) tl.to(rightDoorRef.current.position, { x: 21.2, duration: 1.65, ease: "power3.inOut" }, launch + 3.0);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "LAUNCH CORRIDOR OPEN"; }, [], launch + 4.5);

    runwayMaterials.current.forEach((material, index) => {
      if (!material) return;
      tl.to(material, { opacity: 1, duration: 0.24, ease: "power1.out" }, launch + 3.55 + Math.floor(index / 2) * 0.13);
    });

    // Reactor plume and a small mechanical vibration; ship stays docked until ignition.
    engineRefs.current.forEach((engine, index) => {
      if (engine) tl.to(engine.scale, { x: 1, y: 1, z: 1, duration: 0.92, ease: "power2.out" }, launch + 4.65 + index * 0.16);
    });
    flareMaterials.current.forEach((material, index) => {
      if (material) tl.to(material, { opacity: 0.66, duration: 0.9, ease: "power2.out" }, launch + 4.74 + index * 0.14);
    });
    if (engineLeftLightRef.current) tl.to(engineLeftLightRef.current, { intensity: 34, duration: 0.75, ease: "power3.out" }, launch + 4.65);
    if (engineRightLightRef.current) tl.to(engineRightLightRef.current, { intensity: 34, duration: 0.75, ease: "power3.out" }, launch + 4.8);
    if (shipRef.current) tl.to(shipRef.current.rotation, { x: -0.018, duration: 0.24, yoyo: true, repeat: 3, ease: "sine.inOut" }, launch + 5.35);
    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "REACTORS ONLINE · THRUSTERS STABLE"; }, [], launch + 5.85);

    // Ship leaves the platform and passes through the open launch door.
    if (shipRef.current) tl.to(shipRef.current.position, { z: 35, duration: 3.0, ease: "power2.in" }, launch + 6.0);
    tl.to(camera.position, { x: 13, y: 8.2, z: 12, duration: 2.95, ease: "power2.inOut" }, launch + 6.0);
    tl.to(lookTarget.current, { x: 0, y: 2.1, z: 53, duration: 2.95, ease: "power2.inOut" }, launch + 6.0);
    tl.to(speedProxy.current, { value: 420, duration: 3.0, ease: "power2.in" }, launch + 6.0);
    if (launchProgressRef.current) tl.to(launchProgressRef.current, { scaleX: 0.36, duration: 3.0, ease: "power1.inOut" }, launch + 6.0);

    // Side sweep into a true rear chase angle.
    if (shipRef.current) tl.to(shipRef.current.position, { z: 50, duration: 1.18, ease: "power2.in" }, launch + 8.85);
    tl.to(camera.position, { x: 0, y: 5.8, z: 26, duration: 1.3, ease: "power3.inOut" }, launch + 8.85);
    tl.to(lookTarget.current, { x: 0, y: 1.9, z: 63, duration: 1.3, ease: "power2.inOut" }, launch + 8.85);
    tl.to(speedProxy.current, { value: 780, duration: 1.18, ease: "power2.in" }, launch + 8.85);
    if (launchProgressRef.current) tl.to(launchProgressRef.current, { scaleX: 0.56, duration: 1.18, ease: "power1.inOut" }, launch + 8.85);

    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "ATMOSPHERIC EXIT · FULL THRUST"; }, [], launch + 10.05);
    if (shipRef.current) tl.to(shipRef.current.position, { z: 112, duration: 3.15, ease: "power2.in" }, launch + 10.05);
    tl.to(camera.position, { x: 0, y: 5.7, z: 88, duration: 3.15, ease: "power2.in" }, launch + 10.05);
    tl.to(lookTarget.current, { x: 0, y: 1.8, z: 126, duration: 3.15, ease: "power2.in" }, launch + 10.05);
    tl.to(speedProxy.current, { value: 1680, duration: 3.15, ease: "power2.in" }, launch + 10.05);
    if (launchProgressRef.current) tl.to(launchProgressRef.current, { scaleX: 1, duration: 3.15, ease: "power1.inOut" }, launch + 10.05);

    tl.call(() => { if (statusRef.current) statusRef.current.textContent = "LAUNCH COMPLETE · MISSION ROUTE ESTABLISHED"; }, [], launch + 13.22);
    if (launchTitleRef.current) tl.to(launchTitleRef.current, { autoAlpha: 0.7, duration: 0.4 }, launch + 13.2);
    if (launchSubtitleRef.current) tl.to(launchSubtitleRef.current, { autoAlpha: 1, duration: 0.4 }, launch + 13.2);
    tl.to({}, { duration: 0.75 }, launch + 13.3);

    return () => {
      tl.kill();
      if (timelineRef.current === tl) timelineRef.current = null;
      [brandRef.current, taglineRef.current, powerPanelRef.current, modePickerRef.current, launchPanelRef.current, launchTitleRef.current, launchSubtitleRef.current].forEach((element) => {
        if (element) gsap.killTweensOf(element);
      });
    };
  }, [
    camera,
    replayKey,
    timelineRef,
    shipRef,
    leftDoorRef,
    rightDoorRef,
    clampRefs,
    engineRefs,
    flareMaterials,
    runwayMaterials,
    gatewayRefs,
    systems,
    cockpitLightRef,
    engineLeftLightRef,
    engineRightLightRef,
    sweepLightRef,
    brandRef,
    taglineRef,
    stageRef,
    statusRef,
    powerPanelRef,
    powerProgressRef,
    powerPercentRef,
    modePickerRef,
    launchPanelRef,
    launchTitleRef,
    launchSubtitleRef,
    speedRef,
    launchProgressRef,
    onGatewayReady,
    onComplete,
  ]);

  return null;
}

function LoadingFallback() {
  return (
    <Html center>
      <div style={{ color: C.champagne, fontSize: 10, letterSpacing: ".22em", whiteSpace: "nowrap" }}>
        INITIALIZING FLIGHT SYSTEMS…
      </div>
    </Html>
  );
}

export type ZekkoCinematicSequenceProps = {
  initialMode?: GatewayId;
  onModeSelect?: (mode: GatewayId) => void;
  onLaunchComplete?: (mode: GatewayId) => void;
  onReplay?: () => void;
};

export default function ZekkoCinematicSequence({
  initialMode = DEFAULT_MODE,
  onModeSelect,
  onLaunchComplete,
  onReplay,
}: ZekkoCinematicSequenceProps) {
  const [replayKey, setReplayKey] = useState(0);
  const [selectedMode, setSelectedMode] = useState<GatewayId>(initialMode);
  const [gatewayReady, setGatewayReady] = useState(false);
  const [launchComplete, setLaunchComplete] = useState(false);
  const [shipSystems, setShipSystems] = useState<ShipSystems | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const shipRef = useRef<THREE.Group>(null);
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const clampRefs = useRef<(THREE.Group | null)[]>([]);
  const engineRefs = useRef<(THREE.Group | null)[]>([]);
  const flareMaterials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const runwayMaterials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const gatewayRefs = useRef<GatewayMotion[]>(MODES.map(() => ({ root: null, field: null, arch: null, halo: null, light: null })));
  const cockpitLightRef = useRef<THREE.PointLight>(null);
  const engineLeftLightRef = useRef<THREE.PointLight>(null);
  const engineRightLightRef = useRef<THREE.PointLight>(null);
  const sweepLightRef = useRef<THREE.PointLight>(null);

  const brandRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const powerPanelRef = useRef<HTMLDivElement>(null);
  const powerProgressRef = useRef<HTMLDivElement>(null);
  const powerPercentRef = useRef<HTMLSpanElement>(null);
  const modePickerRef = useRef<HTMLDivElement>(null);
  const launchPanelRef = useRef<HTMLDivElement>(null);
  const launchTitleRef = useRef<HTMLDivElement>(null);
  const launchSubtitleRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef<HTMLDivElement>(null);
  const launchProgressRef = useRef<HTMLDivElement>(null);

  const handleSystemsReady = useCallback((systems: ShipSystems) => setShipSystems(systems), []);
  const handleGatewayReady = useCallback(() => setGatewayReady(true), []);
  const handleComplete = useCallback(() => setLaunchComplete(true), []);

  useEffect(() => {
    if (!gatewayReady) return;
    gatewayRefs.current.forEach((motion, index) => {
      const active = MODES[index].id === selectedMode;
      if (motion.root) {
        gsap.to(motion.root.scale, {
          x: active ? 1.62 : 1.42,
          y: active ? 1.62 : 1.42,
          z: active ? 1.62 : 1.42,
          duration: 0.38,
          ease: "power2.out",
          overwrite: true,
        });
      }
      if (motion.field) {
        gsap.to(motion.field, { opacity: active ? 0.42 : 0.13, duration: 0.38, overwrite: true });
      }
      if (motion.light) {
        gsap.to(motion.light, { intensity: active ? 18 : 5.5, duration: 0.38, overwrite: true });
      }
    });
  }, [selectedMode, gatewayReady]);

  const selectMode = useCallback((mode: GatewayId) => {
    setSelectedMode(mode);
    onModeSelect?.(mode);
  }, [onModeSelect]);

  const beginLaunch = useCallback(() => {
    if (!gatewayReady) return;
    setIsLaunching(true);
    setGatewayReady(false);
    timelineRef.current?.play();
  }, [gatewayReady]);

  const replay = useCallback(() => {
    timelineRef.current?.kill();
    timelineRef.current = null;
    setGatewayReady(false);
    setLaunchComplete(false);
    setIsLaunching(false);
    setSelectedMode(initialMode);
    setReplayKey((value) => value + 1);
    onReplay?.();
  }, [initialMode, onReplay]);

  useEffect(() => {
    return () => {
      timelineRef.current?.kill();
    };
  }, []);

  return (
    <main className="relative h-[100svh] min-h-[680px] w-full overflow-hidden bg-[#0B080D] text-[#F2EDE8]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 19, 70], fov: 42, near: 0.1, far: 320 }}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={[C.midnight]} />
        <fog attach="fog" args={[C.midnight, 58, 205]} />
        <HangarLighting />
        <SpaceBackdrop />
        <HangarArchitecture leftDoorRef={leftDoorRef} rightDoorRef={rightDoorRef} runwayMaterials={runwayMaterials} />
        <DockingPlatform />
        <DockingClamps clampRefs={clampRefs} />
        <LaunchTunnel />
        <Sparkles count={120} scale={[44, 14, 58]} size={1.4} speed={0.12} opacity={0.28} color={C.coral} />
        <LaunchParticles />
        <GatewayArray motionRefs={gatewayRefs} />
        <pointLight ref={sweepLightRef} position={[-8, 4.4, 0.8]} intensity={0} color={C.champagne} distance={22} />
        <Suspense fallback={<LoadingFallback />}>
          <InterceptorRig
            shipRef={shipRef}
            engineRefs={engineRefs}
            flareMaterials={flareMaterials}
            cockpitLightRef={cockpitLightRef}
            engineLeftLightRef={engineLeftLightRef}
            engineRightLightRef={engineRightLightRef}
            onReady={handleSystemsReady}
          />
          {shipSystems && (
            <MasterDirector
              replayKey={replayKey}
              timelineRef={timelineRef}
              shipRef={shipRef}
              leftDoorRef={leftDoorRef}
              rightDoorRef={rightDoorRef}
              clampRefs={clampRefs}
              engineRefs={engineRefs}
              flareMaterials={flareMaterials}
              runwayMaterials={runwayMaterials}
              gatewayRefs={gatewayRefs}
              systems={shipSystems}
              cockpitLightRef={cockpitLightRef}
              engineLeftLightRef={engineLeftLightRef}
              engineRightLightRef={engineRightLightRef}
              sweepLightRef={sweepLightRef}
              brandRef={brandRef}
              taglineRef={taglineRef}
              stageRef={stageRef}
              statusRef={statusRef}
              powerPanelRef={powerPanelRef}
              powerProgressRef={powerProgressRef}
              powerPercentRef={powerPercentRef}
              modePickerRef={modePickerRef}
              launchPanelRef={launchPanelRef}
              launchTitleRef={launchTitleRef}
              launchSubtitleRef={launchSubtitleRef}
              speedRef={speedRef}
              launchProgressRef={launchProgressRef}
              onGatewayReady={handleGatewayReady}
              onComplete={handleComplete}
            />
          )}
        </Suspense>
      </Canvas>

      {/* Persistent DOM HUD: no black curtain, no per-scene Canvas remount. */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-6 md:p-9">
        <div>
          <div className="text-lg font-black tracking-[.34em] text-[#F2EDE8] md:text-xl">ZEKKO</div>
          <div className="mt-1 text-[8px] tracking-[.24em] text-[#E7CBA8]">THE COMPETITIVE DEBUGGING UNIVERSE</div>
          <div ref={stageRef} className="mt-3 text-[8px] font-semibold tracking-[.2em] text-[#FF6B67]">01 / HANGAR REVEAL</div>
        </div>
        <div className="text-right">
          <div className="text-[8px] tracking-[.22em] text-[#B8AAB8]">FLIGHT SYSTEMS</div>
          <div className="mt-2 flex items-center justify-end gap-2 text-[9px] tracking-[.14em] text-[#F2EDE8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B67] shadow-[0_0_12px_#FF6B67]" />
            <span ref={statusRef}>HANGAR SYSTEMS STANDBY</span>
          </div>
        </div>
      </header>

      <div ref={brandRef} className="pointer-events-none absolute inset-x-0 top-[16%] z-10 text-center opacity-0" style={{ fontFamily: FONT }}>
        <div className="text-[clamp(34px,7vw,82px)] tracking-[.16em] text-[#F2EDE8] [text-shadow:0_8px_24px_rgba(0,0,0,.8),0_0_48px_rgba(255,107,103,.42)]">ZEKKO</div>
      </div>
      <div ref={taglineRef} className="pointer-events-none absolute inset-x-0 top-[29%] z-10 text-center text-[9px] tracking-[.34em] text-[#E7CBA8] opacity-0 md:text-[11px]">
        DEBUG · DUEL · DOMINATE
      </div>

      {/* Ship awakening readout */}
      <div ref={powerPanelRef} className="pointer-events-none absolute right-6 top-[22%] z-20 w-[min(290px,36vw)] translate-x-6 rounded-xl border border-[#E7CBA8]/20 bg-[#151019]/65 p-4 opacity-0 shadow-[0_18px_55px_rgba(0,0,0,.3)] backdrop-blur-xl md:right-10">
        <div className="flex items-center justify-between text-[8px] tracking-[.2em] text-[#B8AAB8]">
          <span>INTERCEPTOR / FLIGHT SYSTEMS</span>
          <span className="text-[#FF6B67]">ONLINE</span>
        </div>
        <div className="mt-4 flex items-end justify-between">
          <div className="text-[9px] tracking-[.14em] text-[#E7CBA8]">REACTOR POWER</div>
          <div className="font-mono text-2xl tabular-nums text-[#F2EDE8]"><span ref={powerPercentRef}>00</span><span className="text-sm text-[#B8AAB8]">%</span></div>
        </div>
        <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-[#E7CBA8]/15">
          <div ref={powerProgressRef} className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#E7CBA8] to-[#FF6B67] shadow-[0_0_14px_rgba(255,107,103,.75)]" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-[8px] tracking-[.12em] text-[#B8AAB8]">
          <span>01 · AUXILIARY BUS</span><span className="text-right text-[#E7CBA8]">READY</span>
          <span>02 · AVIONICS</span><span className="text-right text-[#E7CBA8]">READY</span>
          <span>03 · FLIGHT CONTROL</span><span className="text-right text-[#E7CBA8]">READY</span>
          <span>04 · TWIN REACTORS</span><span className="text-right text-[#FF6B67]">CHARGED</span>
        </div>
      </div>

      {/* Mode selection appears after the five physical gates are revealed. */}
      <div ref={modePickerRef} style={{ pointerEvents: gatewayReady ? "auto" : "none" }} className="absolute inset-x-0 bottom-7 z-30 mx-auto w-[min(1160px,calc(100%-32px))] translate-y-6 opacity-0 md:bottom-9">
        <div className="mb-3 flex items-end justify-between gap-4">
          <div>
            <div className="text-[8px] tracking-[.26em] text-[#FF6B67]">CHOOSE YOUR ARENA</div>
            <div className="mt-1 text-xl font-semibold tracking-[-.03em] text-[#F2EDE8] md:text-2xl">Five ways to prove your skill.</div>
          </div>
          <div className="hidden text-right text-[8px] tracking-[.16em] text-[#B8AAB8] sm:block">SELECT A GATEWAY TO CONFIGURE YOUR MISSION</div>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
          {MODES.map((mode) => {
            const selected = selectedMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => selectMode(mode.id)}
                className={`group rounded-lg border p-3 text-left backdrop-blur-xl transition-all duration-200 ${selected ? "border-[#FF6B67]/85 bg-[#302333]/90 shadow-[0_0_26px_rgba(255,107,103,.16)]" : "border-[#E7CBA8]/15 bg-[#151019]/75 hover:border-[#E7CBA8]/45 hover:bg-[#302333]/85"}`}
                aria-pressed={selected}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] text-[#B8AAB8]">{mode.number}</span>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: selected ? C.coral : mode.accent, boxShadow: `0 0 10px ${mode.accent}` }} />
                </div>
                <div className="mt-2 text-[9px] font-bold tracking-[.11em] text-[#F2EDE8]">{mode.name}</div>
                <div className="mt-1 text-[7px] leading-relaxed tracking-[.08em] text-[#B8AAB8]">{mode.kicker}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-lg border border-[#E7CBA8]/15 bg-[#151019]/78 px-4 py-3 backdrop-blur-xl sm:flex-row sm:items-center">
          <div>
            <div className="text-[8px] tracking-[.2em] text-[#E7CBA8]">{MODES.find((mode) => mode.id === selectedMode)?.objective}</div>
            <div className="mt-1 max-w-2xl text-[10px] leading-relaxed text-[#B8AAB8]">{MODES.find((mode) => mode.id === selectedMode)?.description}</div>
          </div>
          <button
            type="button"
            onClick={beginLaunch}
            disabled={!gatewayReady || isLaunching}
            className="shrink-0 rounded-full bg-[#FF6B67] px-6 py-3 text-[9px] font-extrabold tracking-[.16em] text-[#0B080D] shadow-[0_0_28px_rgba(255,107,103,.24)] transition hover:bg-[#FF8A7F] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLaunching ? "LAUNCHING…" : "LAUNCH SELECTED MODE →"}
          </button>
        </div>
      </div>

      {/* Launch HUD becomes active as the camera turns toward the exit. */}
      <div ref={launchPanelRef} className="pointer-events-none absolute bottom-8 left-6 z-20 max-w-[min(560px,70vw)] translate-y-4 opacity-0 md:bottom-10 md:left-10">
        <div ref={launchTitleRef} className="translate-y-4 opacity-0">
          <div className="text-[8px] font-bold tracking-[.28em] text-[#FF6B67]">DEPARTURE SEQUENCE</div>
          <div className="mt-2 text-[clamp(28px,4.5vw,56px)] font-semibold leading-[.94] tracking-[-.055em] text-[#F2EDE8]">LAUNCH SEQUENCE</div>
        </div>
        <div ref={launchSubtitleRef} className="mt-3 translate-y-2 text-[9px] tracking-[.15em] text-[#E7CBA8] opacity-0">
          DESTINATION CONFIRMED · FLIGHT VECTOR ESTABLISHED
        </div>
        <div className="mt-5 flex items-center gap-4 text-[8px] tracking-[.16em] text-[#B8AAB8]">
          <span>VELOCITY</span>
          <span ref={speedRef} className="font-mono text-sm tabular-nums text-[#E7CBA8]">000 KM/H</span>
        </div>
        <div className="mt-2 h-[2px] w-[min(430px,65vw)] overflow-hidden bg-[#E7CBA8]/15">
          <div ref={launchProgressRef} className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#E7CBA8] to-[#FF6B67] shadow-[0_0_12px_#FF6B67]" />
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-5 right-6 z-20 text-right text-[7px] tracking-[.18em] text-[#B8AAB8]/75 md:bottom-8 md:right-10">
        ZEKKO FLIGHT SYSTEMS <span className="mx-2 text-[#FF6B67]">/</span> CINEMATIC SEQUENCE 01–04
      </div>

      {launchComplete && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0B080D]/25 p-5 backdrop-blur-[3px]">
          <div className="w-full max-w-md border border-[#E7CBA8]/25 bg-[#151019]/90 p-7 text-center shadow-[0_28px_100px_rgba(0,0,0,.55)] backdrop-blur-2xl">
            <div className="text-[8px] tracking-[.26em] text-[#FF6B67]">FLIGHT SYSTEMS NOMINAL</div>
            <div className="mt-3 text-3xl font-semibold tracking-[-.045em] text-[#F2EDE8]">Launch complete.</div>
            <div className="mt-3 text-[11px] leading-relaxed text-[#B8AAB8]">
              Interceptor is clear of the hangar. Mission route established for {MODES.find((mode) => mode.id === selectedMode)?.name}.
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchComplete?.(selectedMode)}
                className="rounded-full bg-[#FF6B67] px-5 py-3 text-[9px] font-extrabold tracking-[.14em] text-[#0B080D]"
              >
                ENTER {MODES.find((mode) => mode.id === selectedMode)?.name} ↗
              </button>
              <button
                type="button"
                onClick={replay}
                className="rounded-full border border-[#E7CBA8]/30 bg-transparent px-5 py-3 text-[9px] tracking-[.14em] text-[#F2EDE8]"
              >
                REPLAY SEQUENCE ↻
              </button>
            </div>
          </div>
        </div>
      )}

      {!launchComplete && (
        <button
          type="button"
          onClick={replay}
          className="absolute right-6 top-[88px] z-30 rounded-full border border-[#E7CBA8]/20 bg-[#151019]/45 px-3 py-2 text-[7px] tracking-[.16em] text-[#F2EDE8]/80 backdrop-blur-lg transition hover:border-[#FF6B67]/70 hover:text-[#F2EDE8] md:right-9"
        >
          RESTART SEQUENCE ↻
        </button>
      )}
    </main>
  );
}

useGLTF.preload(MODEL_URL);

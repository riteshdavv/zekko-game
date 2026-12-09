"use client";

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
import { Sparkles, Stars, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";

type ModeId = "bug-hunt" | "code-survival" | "debug-duel" | "boss-fight" | "co-op-rescue";

type ModeData = {
  id: ModeId;
  name: string;
  subtitle: string;
  mission: string;
  code: string;
};

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";

const COLORS = {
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

const MODES: Record<ModeId, ModeData> = {
  "bug-hunt": {
    id: "bug-hunt",
    name: "BUG HUNT",
    subtitle: "INVESTIGATE · ISOLATE · FIX",
    mission: "FIND THE ROOT CAUSE",
    code: "MODE 01 / INVESTIGATION",
  },
  "code-survival": {
    id: "code-survival",
    name: "CODE SURVIVAL",
    subtitle: "ADAPT · DEBUG · SURVIVE",
    mission: "PROTECT YOUR LIVES",
    code: "MODE 02 / SURVIVAL",
  },
  "debug-duel": {
    id: "debug-duel",
    name: "1V1 DEBUG DUEL",
    subtitle: "OUTFIX YOUR RIVAL",
    mission: "FIRST VALID FIX WINS",
    code: "MODE 03 / RANKED COMPETITION",
  },
  "boss-fight": {
    id: "boss-fight",
    name: "BOSS FIGHT",
    subtitle: "TRACE · REPAIR · RESTORE",
    mission: "RESTORE EVERY SUBSYSTEM",
    code: "MODE 04 / SYSTEM RECOVERY",
  },
  "co-op-rescue": {
    id: "co-op-rescue",
    name: "CO-OP RESCUE",
    subtitle: "COORDINATE · REPAIR · RESCUE",
    mission: "RESTORE THE SERVICE",
    code: "MODE 05 / TEAM OPERATION",
  },
};

function normalizeMode(value?: string): ModeData {
  const normalized = (value ?? "debug-duel").toLowerCase() as ModeId;
  return MODES[normalized] ?? MODES["debug-duel"];
}

type TimelineRef = MutableRefObject<gsap.core.Timeline | null>;
type GroupRef = MutableRefObject<THREE.Group | null>;
type MaterialRef = MutableRefObject<THREE.MeshBasicMaterial | null>;

type DirectorProps = {
  replayKey: number;
  timelineRef: TimelineRef;
  shipRef: GroupRef;
  leftDoorRef: GroupRef;
  rightDoorRef: GroupRef;
  clampRefs: MutableRefObject<(THREE.Group | null)[]>;
  engineRefs: MutableRefObject<(THREE.Group | null)[]>;
  runwayMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
  flareMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
  curtainRef: RefObject<HTMLDivElement | null>;
  titleRef: RefObject<HTMLDivElement | null>;
  subtitleRef: RefObject<HTMLDivElement | null>;
  statusRef: RefObject<HTMLDivElement | null>;
  speedRef: RefObject<HTMLDivElement | null>;
  progressRef: RefObject<HTMLDivElement | null>;
  onComplete: () => void;
};

function Beam({
  position,
  size,
  color = COLORS.aubergine,
  metalness = 0.7,
  roughness = 0.4,
  emissive = COLORS.shadow,
  emissiveIntensity = 0.04,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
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
  color = COLORS.coral,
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
      <meshBasicMaterial ref={localRef} color={color} transparent opacity={opacity} toneMapped={false} />
    </mesh>
  );
}

function HangarArchitecture({
  leftDoorRef,
  rightDoorRef,
  runwayMaterials,
}: {
  leftDoorRef: GroupRef;
  rightDoorRef: GroupRef;
  runwayMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
}) {
  const sideXs = [-27, -19, 19, 27];
  const roofXs = [-27, -18, -9, 0, 9, 18, 27];
  const runwaySegments = [-24, -17, -10, -3, 4, 11, 18, 25, 32, 39];

  const setRunwayMaterial = useCallback(
    (index: number) => (material: THREE.MeshBasicMaterial | null) => {
      runwayMaterials.current[index] = material;
    },
    [runwayMaterials],
  );

  return (
    <group>
      {/* Reflective hangar floor */}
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

      {/* Side walls and ribs */}
      {sideXs.map((x) => (
        <group key={`wall-${x}`}>
          <Beam position={[x, 9, 1]} size={[1.35, 18, 70]} color="#211923" />
          <Beam position={[x * 0.985, 16.55, 1]} size={[1.9, 0.65, 70]} color="#3A293C" />
          <LightStrip
            position={[x > 0 ? x - 0.73 : x + 0.73, 13.1, 1]}
            size={[0.05, 0.09, 60]}
            color={COLORS.coral}
            opacity={0.65}
          />
        </group>
      ))}

      {/* Repeating vertical supports */}
      {[-26, -9, 9, 27].map((z) => (
        <group key={`support-${z}`}>
          {[-24.5, 24.5].map((x) => (
            <group key={`${x}-${z}`}>
              <Beam position={[x, 8.6, z]} size={[1.4, 17.2, 1.5]} color="#38283B" />
              <Beam position={[x, 15.9, z]} size={[2.2, 0.5, 2.2]} color="#604052" />
            </group>
          ))}
        </group>
      ))}

      {/* Overhead trusses */}
      {roofXs.map((x) => (
        <group key={`roof-${x}`}>
          <Beam position={[x, 18.15, 1]} size={[0.8, 0.8, 70]} color="#302333" />
          <LightStrip
            position={[x, 17.65, 4]}
            size={[0.1, 0.035, 30]}
            color={x === 0 ? COLORS.champagne : COLORS.coral}
            opacity={0.55}
          />
        </group>
      ))}
      {[-27, -11, 5, 21, 35].map((z) => (
        <Beam key={`cross-${z}`} position={[0, 18.1, z]} size={[58, 0.72, 0.9]} color="#3B2A3D" />
      ))}

      {/* Observation frame and launch door assembly at the positive-Z end */}
      <Beam position={[-14, 8.4, 33.5]} size={[1.7, 17, 2]} color="#4A3046" />
      <Beam position={[14, 8.4, 33.5]} size={[1.7, 17, 2]} color="#4A3046" />
      <Beam position={[0, 17, 33.5]} size={[29, 1.5, 2]} color="#604052" />
      <Beam position={[0, 0.5, 33.5]} size={[29, 0.9, 2]} color="#604052" />
      <LightStrip position={[-13.05, 8.4, 32.4]} size={[0.12, 15.2, 0.12]} color={COLORS.coral} />
      <LightStrip position={[13.05, 8.4, 32.4]} size={[0.12, 15.2, 0.12]} color={COLORS.coral} />
      <LightStrip position={[0, 16.2, 32.4]} size={[25, 0.12, 0.12]} color={COLORS.champagne} />

      {/* Sliding blast doors. Each panel is a separate animated group. */}
      <group ref={leftDoorRef} position={[-6.25, 8.35, 33.7]}>
        <Beam position={[0, 0, 0]} size={[13, 15.8, 0.85]} color="#291F2D" metalness={0.82} roughness={0.3} />
        <Beam position={[5.7, 0, -0.48]} size={[0.16, 14.8, 0.12]} color="#604052" />
        <LightStrip position={[5.9, 0, -0.53]} size={[0.08, 14.2, 0.07]} color={COLORS.coral} />
        <Beam position={[0, 0, 0.5]} size={[11.5, 0.28, 0.12]} color="#493448" />
      </group>
      <group ref={rightDoorRef} position={[6.25, 8.35, 33.7]}>
        <Beam position={[0, 0, 0]} size={[13, 15.8, 0.85]} color="#291F2D" metalness={0.82} roughness={0.3} />
        <Beam position={[-5.7, 0, -0.48]} size={[0.16, 14.8, 0.12]} color="#604052" />
        <LightStrip position={[-5.9, 0, -0.53]} size={[0.08, 14.2, 0.07]} color={COLORS.coral} />
        <Beam position={[0, 0, 0.5]} size={[11.5, 0.28, 0.12]} color="#493448" />
      </group>

      {/* Launch rails and sequenced runway lights */}
      {[-8.5, 8.5].map((x) => (
        <group key={`rail-${x}`}>
          <Beam position={[x, 0.05, 18]} size={[0.42, 0.12, 90]} color="#4B3448" metalness={0.84} />
          <LightStrip position={[x, 0.13, 18]} size={[0.08, 0.035, 88]} color={COLORS.coral} opacity={0.38} />
        </group>
      ))}
      {runwaySegments.map((z, index) => (
        <group key={`runway-segment-${z}`}>
          <LightStrip
            position={[-5.8, 0.08, z]}
            size={[0.5, 0.07, 1.9]}
            color={COLORS.coral}
            opacity={0.12}
            materialRef={setRunwayMaterial(index * 2)}
          />
          <LightStrip
            position={[5.8, 0.08, z]}
            size={[0.5, 0.07, 1.9]}
            color={COLORS.champagne}
            opacity={0.12}
            materialRef={setRunwayMaterial(index * 2 + 1)}
          />
        </group>
      ))}

      {/* Recessed warning strips at floor level */}
      {[-12.5, 12.5].map((x) => (
        <LightStrip key={`warning-${x}`} position={[x, 0.025, 31.6]} size={[0.3, 0.035, 3.2]} color={COLORS.coral} opacity={0.65} />
      ))}
    </group>
  );
}

function DockingPlatform() {
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[11.4, 11.8, 0.5, 128]} />
        <meshStandardMaterial color="#2A1E30" metalness={0.84} roughness={0.29} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[10.65, 10.65, 0.055, 128]} />
        <meshBasicMaterial color={COLORS.champagne} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.565, 0]}>
        <cylinderGeometry args={[10.15, 10.15, 0.035, 128]} />
        <meshBasicMaterial color="#3B2B40" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.59, 0]}>
        <ringGeometry args={[8.9, 9.05, 128]} />
        <meshBasicMaterial color={COLORS.coral} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      {Array.from({ length: 24 }, (_, index) => {
        const angle = (index / 24) * Math.PI * 2;
        return (
          <mesh key={`platform-marker-${index}`} position={[Math.cos(angle) * 10.9, 0.56, Math.sin(angle) * 10.9]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[0.8, 0.035, 0.16]} />
            <meshBasicMaterial color={index % 3 === 0 ? COLORS.champagne : COLORS.coral} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}

function DockingClamps({ clampRefs }: { clampRefs: MutableRefObject<(THREE.Group | null)[]> }) {
  const clampPositions: [number, number, number][] = [
    [-7.4, 0.5, -4.4],
    [7.4, 0.5, -4.4],
    [-7.4, 0.5, 4.3],
    [7.4, 0.5, 4.3],
  ];

  return (
    <group>
      {clampPositions.map((position, index) => (
        <group key={`clamp-${index}`} ref={(node) => { clampRefs.current[index] = node; }} position={position}>
          <Beam position={[0, 0.45, 0]} size={[1.45, 0.9, 1.55]} color="#493448" />
          <Beam position={[0, 1.1, 0]} size={[0.9, 0.35, 0.9]} color="#765064" />
          <Beam position={[0, 1.55, 0]} size={[0.34, 0.65, 0.34]} color="#604052" />
          <mesh position={[0, 1.9, 0]}>
            <sphereGeometry args={[0.26, 16, 16]} />
            <meshBasicMaterial color={COLORS.coral} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LaunchTunnel() {
  const rings = [47, 62, 78, 96];
  return (
    <group>
      {rings.map((z, index) => (
        <group key={`tunnel-ring-${z}`} position={[0, 8.8, z]}>
          <mesh>
            <torusGeometry args={[11.7 - index * 0.25, 0.24, 14, 100]} />
            <meshStandardMaterial
              color="#493448"
              metalness={0.8}
              roughness={0.28}
              emissive={COLORS.coral}
              emissiveIntensity={index === 0 ? 0.28 : 0.12}
            />
          </mesh>
          <mesh>
            <torusGeometry args={[10.95 - index * 0.25, 0.055, 8, 100]} />
            <meshBasicMaterial color={index % 2 === 0 ? COLORS.coral : COLORS.champagne} toneMapped={false} />
          </mesh>
          {[-1, 1].map((side) => (
            <Beam key={`tunnel-support-${side}`} position={[side * 11.4, -4.2, 0]} size={[0.32, 8.4, 0.45]} color="#302333" />
          ))}
        </group>
      ))}
      {[-9, 9].map((x) => (
        <Beam key={`tunnel-rail-${x}`} position={[x, 0.18, 71]} size={[0.38, 0.36, 62]} color="#4A3046" />
      ))}
    </group>
  );
}

function SpaceBackdrop() {
  return (
    <group>
      <Stars radius={190} depth={150} count={4200} factor={4.2} saturation={0} fade speed={0.32} />
      <mesh position={[31, 28, 132]}>
        <sphereGeometry args={[21, 48, 48]} />
        <meshStandardMaterial color="#4B3448" roughness={0.92} emissive="#5E283F" emissiveIntensity={0.16} />
      </mesh>
      <mesh position={[26, 28, 130]}>
        <sphereGeometry args={[21.3, 48, 48]} />
        <meshBasicMaterial color="#FF8A7F" transparent opacity={0.09} side={THREE.BackSide} />
      </mesh>
      <pointLight position={[14, 37, 114]} intensity={90} distance={110} color={COLORS.champagne} />
      <Sparkles count={180} scale={[70, 32, 100]} size={2.2} speed={0.25} opacity={0.62} color={COLORS.champagne} position={[0, 12, 94]} />
    </group>
  );
}

function HangarLighting() {
  return (
    <>
      <ambientLight intensity={0.48} color="#B59CAD" />
      <hemisphereLight args={["#E7CBA8", "#151019", 0.86]} />
      <directionalLight
        position={[7, 19, 12]}
        intensity={3.2}
        color={COLORS.ivory}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
      />
      <spotLight position={[0, 23, 5]} angle={0.6} penumbra={0.78} intensity={5.3} distance={76} color={COLORS.champagne} castShadow />
      <pointLight position={[-18, 8, 7]} intensity={28} distance={36} color={COLORS.coral} />
      <pointLight position={[18, 8, -8]} intensity={20} distance={34} color="#B75A7A" />
      <pointLight position={[0, 12, 33]} intensity={15} distance={35} color={COLORS.coral} />
    </>
  );
}

function Interceptor({
  shipRef,
  engineRefs,
  flareMaterials,
}: {
  shipRef: GroupRef;
  engineRefs: MutableRefObject<(THREE.Group | null)[]>;
  flareMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.material = Array.isArray(mesh.material)
        ? mesh.material.map((material) => material.clone())
        : mesh.material.clone();
    });
    return clone;
  }, [scene]);

  return (
    <group ref={shipRef}>
      <primitive object={model} position={[0, 1.72, 0]} />
      {/* Added engine glow elements are independent of the GLB geometry. */}
      {[-2.35, 2.35].map((x, index) => (
        <group key={`engine-effect-${index}`} position={[x, 1.6, -6.35]}>
          <mesh>
            <torusGeometry args={[0.75, 0.095, 10, 40]} />
            <meshBasicMaterial color={COLORS.coral} transparent opacity={0.12} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.14]}>
            <cylinderGeometry args={[0.49, 0.61, 0.2, 32]} />
            <meshStandardMaterial color="#211923" metalness={0.88} roughness={0.24} emissive={COLORS.coral} emissiveIntensity={0.1} />
          </mesh>
        </group>
      ))}
      <EngineExhaust engineRefs={engineRefs} flareMaterials={flareMaterials} />
    </group>
  );
}

function EngineExhaust({ engineRefs, flareMaterials }: {
  engineRefs: MutableRefObject<(THREE.Group | null)[]>;
  flareMaterials: MutableRefObject<(THREE.MeshBasicMaterial | null)[]>;
}) {
  return (
    <group>
      {[-2.35, 2.35].map((x, index) => (
        <group
          key={`exhaust-${index}`}
          ref={(node) => { engineRefs.current[index] = node; }}
          position={[x, 1.6, -6.85]}
          scale={0.015}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.55, 5.8, 32, 1, true]} />
            <meshBasicMaterial
              ref={(node) => { flareMaterials.current[index] = node; }}
              color={COLORS.coral}
              transparent
              opacity={0}
              side={THREE.DoubleSide}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <pointLight color={COLORS.coral} intensity={0} distance={13} decay={2} />
        </group>
      ))}
    </group>
  );
}

function LaunchParticles() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.z += delta * 0.006;
    ref.current.position.z = 84 + Math.sin(state.clock.elapsedTime * 0.22) * 1.8;
  });
  return (
    <group ref={ref} position={[0, 9, 84]}>
      <Sparkles count={260} scale={[34, 22, 84]} size={2.5} speed={0.8} opacity={0.75} color={COLORS.ivory} />
      <Sparkles count={85} scale={[18, 12, 55]} size={3.2} speed={1.2} opacity={0.8} color={COLORS.coral} />
    </group>
  );
}

function CameraDirector({
  replayKey,
  timelineRef,
  shipRef,
  leftDoorRef,
  rightDoorRef,
  clampRefs,
  engineRefs,
  runwayMaterials,
  flareMaterials,
  curtainRef,
  titleRef,
  subtitleRef,
  statusRef,
  speedRef,
  progressRef,
  onComplete,
}: DirectorProps) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 4.25, -8.8));
  const speedProxy = useRef({ value: 0 });

  useFrame(() => {
    camera.lookAt(lookTarget.current);
    if (speedRef.current) {
      speedRef.current.textContent = `${Math.round(speedProxy.current.value).toString().padStart(3, "0")} KM/H`;
    }
  });

  useEffect(() => {
    if (!shipRef.current) return;

    // Scene 03's final camera composition. The ship begins fully docked.
    camera.position.set(0, 11.8, 43.5);
    lookTarget.current.set(0, 4.25, -8.8);
    camera.lookAt(lookTarget.current);
    shipRef.current.position.set(0, 0, 0);
    shipRef.current.rotation.set(0, 0, 0);

    // Door panels begin partially retracted so Scene 03's wide view remains unobstructed.
    if (leftDoorRef.current) leftDoorRef.current.position.x = -15.4;
    if (rightDoorRef.current) rightDoorRef.current.position.x = 15.4;
    clampRefs.current.forEach((clamp) => {
      if (clamp) {
        clamp.position.set(clamp.position.x < 0 ? -7.4 : 7.4, 0.5, clamp.position.z < 0 ? -4.4 : 4.3);
        clamp.rotation.set(0, 0, 0);
        clamp.scale.setScalar(1);
      }
    });
    engineRefs.current.forEach((engine) => {
      if (engine) engine.scale.setScalar(0.015);
    });
    flareMaterials.current.forEach((material) => {
      if (material) material.opacity = 0;
    });
    runwayMaterials.current.forEach((material) => {
      if (material) material.opacity = 0.12;
    });
    speedProxy.current.value = 0;

    if (curtainRef.current) gsap.set(curtainRef.current, { autoAlpha: 1 });
    if (titleRef.current) gsap.set(titleRef.current, { autoAlpha: 0, y: 18 });
    if (subtitleRef.current) gsap.set(subtitleRef.current, { autoAlpha: 0, y: 12 });
    if (statusRef.current) statusRef.current.textContent = "ROUTE LOCKED · FLIGHT SYSTEMS STANDBY";
    if (progressRef.current) gsap.set(progressRef.current, { scaleX: 0, transformOrigin: "left center" });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete,
    });
    timelineRef.current = tl;

    // 0.00–1.50 — Bridge from Scene 03, lock the selected destination.
    if (curtainRef.current) tl.to(curtainRef.current, { autoAlpha: 0, duration: 0.72, ease: "power1.out" }, 0.08);
    if (titleRef.current) tl.to(titleRef.current, { autoAlpha: 1, y: 0, duration: 0.75, ease: "power3.out" }, 0.38);
    if (subtitleRef.current) tl.to(subtitleRef.current, { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" }, 0.72);
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "DESTINATION CONFIRMED · ROUTE MAPPED";
    }, [], 1.1);

    // 1.45–3.15 — Docking clamps retract out and down.
    clampRefs.current.forEach((clamp, index) => {
      if (!clamp) return;
      const side = clamp.position.x < 0 ? -1 : 1;
      const front = clamp.position.z > 0 ? 1 : -1;
      tl.to(
        clamp.position,
        { x: side * 9.8, y: -0.2, z: clamp.position.z + front * 1.35, duration: 1.15, ease: "power3.in" },
        1.55 + index * 0.1,
      );
      tl.to(clamp.rotation, { z: side * -0.28, duration: 0.8, ease: "power2.inOut" }, 1.58 + index * 0.1);
      tl.to(clamp.scale, { y: 0.12, duration: 0.45, ease: "power2.in" }, 2.55 + index * 0.06);
    });
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "DOCKING CLAMPS RELEASED";
    }, [], 2.8);

    // 2.30–4.35 — Blast doors slide into their side housings.
    if (leftDoorRef.current) {
      tl.to(leftDoorRef.current.position, { x: -21.2, duration: 1.65, ease: "power3.inOut" }, 2.55);
    }
    if (rightDoorRef.current) {
      tl.to(rightDoorRef.current.position, { x: 21.2, duration: 1.65, ease: "power3.inOut" }, 2.55);
    }
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "LAUNCH CORRIDOR OPEN";
    }, [], 4.02);

    // 3.45–5.50 — Runway lights ignite sequentially toward the exit.
    runwayMaterials.current.forEach((material, index) => {
      if (!material) return;
      tl.to(material, { opacity: 1, duration: 0.24, ease: "power1.out" }, 3.45 + Math.floor(index / 2) * 0.13);
    });

    // 4.50–6.25 — Reactors charge; the ship remains docked until full ignition.
    engineRefs.current.forEach((engine, index) => {
      if (engine) {
        tl.to(engine.scale, { x: 1, y: 1, z: 1, duration: 0.92, ease: "power2.out" }, 4.62 + index * 0.16);
      }
    });
    flareMaterials.current.forEach((material, index) => {
      if (material) {
        tl.to(material, { opacity: 0.66, duration: 0.9, ease: "power2.out" }, 4.74 + index * 0.14);
      }
    });
    tl.to(shipRef.current.rotation, { x: -0.018, duration: 0.24, yoyo: true, repeat: 3, ease: "sine.inOut" }, 5.45);
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "REACTORS ONLINE · THRUSTERS STABLE";
    }, [], 5.82);

    // 6.00–9.00 — The Interceptor taxis through the hangar doors.
    tl.to(shipRef.current.position, { z: 35, duration: 3.0, ease: "power2.in" }, 6.0);
    tl.to(camera.position, { x: 13, y: 8.2, z: 52, duration: 2.95, ease: "power2.inOut" }, 6.0);
    tl.to(lookTarget.current, { x: 0, y: 2.1, z: 35, duration: 2.95, ease: "power2.inOut" }, 6.0);
    tl.to(speedProxy.current, { value: 420, duration: 3.0, ease: "power2.in" }, 6.0);
    if (progressRef.current) tl.to(progressRef.current, { scaleX: 0.36, duration: 3.0, ease: "power1.inOut" }, 6.0);

    // 8.85–10.15 — Camera sweeps around the port side into a rear chase position.
    tl.to(shipRef.current.position, { z: 50, duration: 1.18, ease: "power2.in" }, 8.85);
    tl.to(camera.position, { x: 0, y: 5.8, z: 26, duration: 1.3, ease: "power3.inOut" }, 8.85);
    tl.to(lookTarget.current, { x: 0, y: 1.9, z: 63, duration: 1.3, ease: "power2.inOut" }, 8.85);
    tl.to(speedProxy.current, { value: 780, duration: 1.18, ease: "power2.in" }, 8.85);
    if (progressRef.current) tl.to(progressRef.current, { scaleX: 0.56, duration: 1.18, ease: "power1.inOut" }, 8.85);

    // 10.05–13.25 — Rear chase shot into open space.
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "ATMOSPHERIC EXIT · FULL THRUST";
    }, [], 10.05);
    tl.to(shipRef.current.position, { z: 112, duration: 3.15, ease: "power2.in" }, 10.05);
    tl.to(camera.position, { x: 0, y: 5.7, z: 88, duration: 3.15, ease: "power2.in" }, 10.05);
    tl.to(lookTarget.current, { x: 0, y: 1.8, z: 126, duration: 3.15, ease: "power2.in" }, 10.05);
    tl.to(speedProxy.current, { value: 1680, duration: 3.15, ease: "power2.in" }, 10.05);
    if (progressRef.current) tl.to(progressRef.current, { scaleX: 1, duration: 3.15, ease: "power1.inOut" }, 10.05);

    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "LAUNCH COMPLETE · MISSION ROUTE ESTABLISHED";
    }, [], 13.22);
    if (titleRef.current) tl.to(titleRef.current, { autoAlpha: 0.55, duration: 0.4 }, 13.2);
    if (subtitleRef.current) tl.to(subtitleRef.current, { autoAlpha: 1, duration: 0.4 }, 13.2);
    tl.to({}, { duration: 0.7 }, 13.3);

    return () => {
      tl.kill();
      [curtainRef.current, titleRef.current, subtitleRef.current].forEach((element) => {
        if (element) gsap.killTweensOf(element);
      });
      if (timelineRef.current === tl) timelineRef.current = null;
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
    runwayMaterials,
    flareMaterials,
    curtainRef,
    titleRef,
    subtitleRef,
    statusRef,
    speedRef,
    progressRef,
    onComplete,
  ]);

  return null;
}

export type Scene04LaunchSequenceProps = {
  selectedMode?: string;
  onLaunchComplete?: (modeId: ModeId) => void;
};

export default function Scene04LaunchSequence({
  selectedMode = "debug-duel",
  onLaunchComplete,
}: Scene04LaunchSequenceProps) {
  const mode = useMemo(() => normalizeMode(selectedMode), [selectedMode]);
  const [replayKey, setReplayKey] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const shipRef = useRef<THREE.Group>(null);
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const clampRefs = useRef<(THREE.Group | null)[]>([]);
  const engineRefs = useRef<(THREE.Group | null)[]>([]);
  const runwayMaterials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const flareMaterials = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const curtainRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const speedRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const handleComplete = useCallback(() => setIsComplete(true), []);
  const handleReplay = useCallback(() => {
    setIsComplete(false);
    setReplayKey((value) => value + 1);
  }, []);
  const handleSkip = useCallback(() => {
    timelineRef.current?.progress(1);
  }, []);
  const handleContinue = useCallback(() => {
    onLaunchComplete?.(mode.id);
  }, [mode.id, onLaunchComplete]);

  return (
    <main
      style={{
        position: "relative",
        width: "100%",
        height: "100svh",
        minHeight: 680,
        overflow: "hidden",
        background: COLORS.shadow,
        color: COLORS.ivory,
        fontFamily: 'Inter, "Segoe UI", sans-serif',
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [0, 11.8, 43.5], fov: 42, near: 0.1, far: 260 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[COLORS.midnight]} />
        <fog attach="fog" args={[COLORS.midnight, 58, 190]} />
        <HangarLighting />
        <SpaceBackdrop />
        <HangarArchitecture
          leftDoorRef={leftDoorRef}
          rightDoorRef={rightDoorRef}
          runwayMaterials={runwayMaterials}
        />
        <DockingPlatform />
        <DockingClamps clampRefs={clampRefs} />
        <LaunchTunnel />
        <Sparkles count={110} scale={[44, 14, 58]} size={1.4} speed={0.12} opacity={0.3} color={COLORS.coral} />
        <LaunchParticles />
        <Suspense fallback={null}>
          <Interceptor shipRef={shipRef} engineRefs={engineRefs} flareMaterials={flareMaterials} />
          <CameraDirector
            replayKey={replayKey}
            timelineRef={timelineRef}
            shipRef={shipRef}
            leftDoorRef={leftDoorRef}
            rightDoorRef={rightDoorRef}
            clampRefs={clampRefs}
            engineRefs={engineRefs}
            runwayMaterials={runwayMaterials}
            flareMaterials={flareMaterials}
            curtainRef={curtainRef}
            titleRef={titleRef}
            subtitleRef={subtitleRef}
            statusRef={statusRef}
            speedRef={speedRef}
            progressRef={progressRef}
            onComplete={handleComplete}
          />
        </Suspense>
      </Canvas>

      {/* Cinematic overlays are real DOM UI, not baked into the 3D scene. */}
      <div
        ref={curtainRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, zIndex: 5, background: COLORS.shadow, pointerEvents: "none" }}
      />

      <header
        style={{
          position: "absolute",
          zIndex: 6,
          top: 28,
          left: 34,
          right: 34,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 20,
          pointerEvents: "none",
        }}
      >
        <div>
          <div style={{ fontSize: 19, fontWeight: 800, letterSpacing: ".28em" }}>ZEKKO</div>
          <div style={{ marginTop: 6, fontSize: 9, letterSpacing: ".24em", color: COLORS.champagne }}>FLIGHT OPERATIONS / 04</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: COLORS.coral, fontSize: 9, letterSpacing: ".2em" }}>DESTINATION LOCKED</div>
          <div style={{ marginTop: 6, fontSize: 13, fontWeight: 700, letterSpacing: ".12em" }}>{mode.name}</div>
          <div style={{ marginTop: 5, color: COLORS.mauve, fontSize: 9, letterSpacing: ".12em" }}>{mode.code}</div>
        </div>
      </header>

      <div
        ref={titleRef}
        style={{
          position: "absolute",
          zIndex: 6,
          left: 36,
          bottom: 112,
          maxWidth: "min(560px, 65vw)",
          opacity: 0,
          pointerEvents: "none",
          textShadow: "0 8px 34px rgba(0,0,0,.65)",
        }}
      >
        <div style={{ color: COLORS.coral, fontSize: 10, fontWeight: 700, letterSpacing: ".26em" }}>DEPARTURE SEQUENCE</div>
        <div style={{ marginTop: 10, fontSize: "clamp(28px, 4.5vw, 56px)", fontWeight: 760, lineHeight: 0.98, letterSpacing: "-.045em" }}>
          LAUNCH
          <br />
          SEQUENCE
        </div>
        <div ref={subtitleRef} style={{ marginTop: 13, color: COLORS.champagne, fontSize: 11, letterSpacing: ".16em", opacity: 0 }}>
          {mode.mission} · {mode.subtitle}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          zIndex: 6,
          left: 36,
          right: 36,
          bottom: 34,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 18,
          pointerEvents: "none",
        }}
      >
        <div>
          <div style={{ color: COLORS.mauve, fontSize: 9, letterSpacing: ".18em" }}>FLIGHT STATUS</div>
          <div ref={statusRef} style={{ marginTop: 6, color: COLORS.ivory, fontSize: 10, fontWeight: 650, letterSpacing: ".13em" }}>
            ROUTE LOCKED · FLIGHT SYSTEMS STANDBY
          </div>
        </div>
        <div style={{ minWidth: 150, textAlign: "right" }}>
          <div style={{ color: COLORS.mauve, fontSize: 9, letterSpacing: ".18em" }}>VELOCITY</div>
          <div ref={speedRef} style={{ marginTop: 6, color: COLORS.champagne, fontSize: 15, fontVariantNumeric: "tabular-nums", letterSpacing: ".12em" }}>000 KM/H</div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          zIndex: 6,
          left: 36,
          right: 36,
          bottom: 20,
          height: 2,
          background: "rgba(231,203,168,.16)",
          pointerEvents: "none",
        }}
      >
        <div
          ref={progressRef}
          style={{
            width: "100%",
            height: "100%",
            transform: "scaleX(0)",
            transformOrigin: "left center",
            background: `linear-gradient(90deg, ${COLORS.champagne}, ${COLORS.coral})`,
            boxShadow: `0 0 16px ${COLORS.coral}`,
          }}
        />
      </div>

      <div style={{ position: "absolute", zIndex: 8, top: 26, right: 34, display: "flex", gap: 8, pointerEvents: "auto" }}>
        <button
          type="button"
          onClick={handleSkip}
          style={{ border: "1px solid rgba(231,203,168,.28)", background: "rgba(21,16,25,.72)", color: COLORS.ivory, borderRadius: 999, padding: "9px 14px", fontSize: 9, letterSpacing: ".16em", cursor: "pointer", backdropFilter: "blur(12px)" }}
        >
          SKIP CINEMATIC ↗
        </button>
      </div>

      {isComplete && (
        <div
          style={{
            position: "absolute",
            zIndex: 9,
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            width: "min(440px, calc(100vw - 36px))",
            padding: "26px 28px",
            textAlign: "center",
            background: "rgba(21,16,25,.88)",
            border: "1px solid rgba(231,203,168,.3)",
            boxShadow: "0 24px 90px rgba(0,0,0,.48)",
            backdropFilter: "blur(18px)",
          }}
        >
          <div style={{ color: COLORS.coral, fontSize: 9, letterSpacing: ".24em" }}>FLIGHT SYSTEMS NOMINAL</div>
          <div style={{ marginTop: 10, color: COLORS.ivory, fontSize: 25, fontWeight: 760, letterSpacing: "-.03em" }}>Launch complete.</div>
          <div style={{ marginTop: 9, color: COLORS.mauve, fontSize: 11, lineHeight: 1.65 }}>
            Interceptor is clear of the hangar. Mission route established for {mode.name}.
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 9, marginTop: 22, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleContinue}
              style={{ border: 0, background: COLORS.coral, color: COLORS.shadow, borderRadius: 999, padding: "12px 18px", fontSize: 10, fontWeight: 800, letterSpacing: ".12em", cursor: "pointer" }}
            >
              ENTER {mode.name} ↗
            </button>
            <button
              type="button"
              onClick={handleReplay}
              style={{ border: "1px solid rgba(231,203,168,.3)", background: "transparent", color: COLORS.ivory, borderRadius: 999, padding: "12px 18px", fontSize: 10, letterSpacing: ".12em", cursor: "pointer" }}
            >
              REPLAY
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

useGLTF.preload(MODEL_URL);

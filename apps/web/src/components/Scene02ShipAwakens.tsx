"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";
const PRESS_START_FONT = 'var(--font-press-start-2p), "Press Start 2P", monospace';

const COLORS = {
  midnight: "#151019",
  shadow: "#0B080D",
  aubergine: "#302333",
  raised: "#413044",
  coral: "#FF6B67",
  champagne: "#E7CBA8",
  ivory: "#F2EDE8",
  mauve: "#B8AAB8",
};

type TimelineRef = React.MutableRefObject<gsap.core.Timeline | null>;
type EmissiveMaterial = THREE.MeshStandardMaterial;
type ShipSystems = {
  status: EmissiveMaterial[];
  nose: EmissiveMaterial[];
  canopy: EmissiveMaterial[];
  canards: EmissiveMaterial[];
  wing: EmissiveMaterial[];
  tail: EmissiveMaterial[];
  engineRings: EmissiveMaterial[];
  engineCores: EmissiveMaterial[];
};

function Beam({
  position,
  size,
  color = COLORS.aubergine,
  emissive,
  emissiveIntensity = 0,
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
        emissive={emissive ?? COLORS.shadow}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

function LightStrip({
  position,
  size,
  color = COLORS.coral,
  intensity = 2.2,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
  intensity?: number;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

function HangarArchitecture() {
  const sidePillars = [-28, -19, 19, 28];
  const depthPillars = [-25, -8, 10, 28];
  const roofXs = [-27, -18, -9, 0, 9, 18, 27];

  return (
    <group>
      {/* Continuous polished hangar floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.12, 0]}
        receiveShadow
      >
        <planeGeometry args={[150, 150]} />
        <meshPhysicalMaterial
          color="#1B1420"
          metalness={0.62}
          roughness={0.29}
          clearcoat={0.48}
          clearcoatRoughness={0.24}
        />
      </mesh>

      {/* Side walls and structural ribs */}
      {sidePillars.map((x) => (
        <group key={`wall-${x}`}>
          <Beam position={[x, 9, -2]} size={[1.4, 18, 68]} color="#211923" />
          <Beam position={[x * 0.985, 16.5, -2]} size={[1.9, 0.65, 68]} color="#3A293C" />
          <LightStrip
            position={[x > 0 ? x - 0.76 : x + 0.76, 13.2, -2]}
            size={[0.045, 0.09, 58]}
            color={COLORS.coral}
            intensity={2.4}
          />
        </group>
      ))}

      {depthPillars.map((z) => (
        <group key={`pillar-pair-${z}`}>
          {[-25.5, 25.5].map((x) => (
            <group key={`${x}-${z}`}>
              <Beam position={[x, 8.5, z]} size={[1.5, 17, 1.5]} color="#38283B" />
              <Beam position={[x, 15.8, z]} size={[2.3, 0.5, 2.3]} color="#604052" />
              <LightStrip
                position={[x > 0 ? x - 0.78 : x + 0.78, 8.8, z]}
                size={[0.06, 13.5, 0.08]}
                color={COLORS.coral}
              />
            </group>
          ))}
        </group>
      ))}

      {/* Overhead trusses */}
      {roofXs.map((x) => (
        <group key={`roof-${x}`}>
          <Beam position={[x, 18.2, -1]} size={[0.8, 0.8, 66]} color="#302333" />
          <LightStrip
            position={[x, 17.72, 4]}
            size={[0.11, 0.035, 28]}
            color={x === 0 ? COLORS.champagne : COLORS.coral}
          />
        </group>
      ))}

      {[-26, -12, 4, 20, 31].map((z) => (
        <Beam
          key={`cross-truss-${z}`}
          position={[0, 18.1, z]}
          size={[59, 0.75, 0.9]}
          color="#3B2A3D"
        />
      ))}

      {/* Huge open observation portal behind the ship */}
      <Beam position={[-23.5, 8.5, -31]} size={[1.5, 17, 1.7]} color="#4A3046" />
      <Beam position={[23.5, 8.5, -31]} size={[1.5, 17, 1.7]} color="#4A3046" />
      <Beam position={[0, 17, -31]} size={[48.5, 1.3, 1.8]} color="#4A3046" />
      <Beam position={[0, 0.5, -31]} size={[48.5, 0.75, 1.8]} color="#4A3046" />
      <LightStrip position={[-22.55, 8.5, -30.0]} size={[0.12, 15.5, 0.12]} />
      <LightStrip position={[22.55, 8.5, -30.0]} size={[0.12, 15.5, 0.12]} />
      <LightStrip position={[0, 16.25, -30.0]} size={[44, 0.12, 0.12]} color={COLORS.champagne} />

      {/* Side maintenance walkways */}
      {[-1, 1].map((side) => (
        <group key={`catwalk-${side}`}>
          <Beam position={[side * 22.2, 6.2, 0]} size={[5.2, 0.35, 53]} color="#493448" />
          <Beam position={[side * 22.2, 7.1, -25]} size={[5.1, 0.12, 0.18]} color="#765064" />
          <Beam position={[side * 22.2, 7.1, 0]} size={[5.1, 0.12, 0.18]} color="#765064" />
          <Beam position={[side * 22.2, 7.1, 25]} size={[5.1, 0.12, 0.18]} color="#765064" />
        </group>
      ))}

      {/* Floor guidance lines */}
      {[-18, -14, 14, 18].map((x) => (
        <LightStrip
          key={`floor-line-${x}`}
          position={[x, -0.045, 2]}
          size={[0.055, 0.025, 58]}
          color={COLORS.coral}
          intensity={1.5}
        />
      ))}
      {[-27, 27].map((z) => (
        <LightStrip
          key={`floor-cross-${z}`}
          position={[0, -0.04, z]}
          size={[42, 0.025, 0.055]}
          color={COLORS.champagne}
        />
      ))}

      {/* Distant service structures */}
      {[-1, 1].map((side) => (
        <group key={`service-${side}`} position={[side * 19, 0, 19]}>
          <Beam position={[0, 1.2, 0]} size={[4.8, 2.4, 5.6]} color="#211923" />
          <Beam position={[0, 2.55, -0.3]} size={[4.4, 0.25, 5.1]} color="#604052" />
          <LightStrip position={[0, 2.7, 2.1]} size={[2.8, 0.07, 0.06]} />
        </group>
      ))}
    </group>
  );
}

function DockingPlatform() {
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.28, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[11.4, 11.8, 0.56, 128]} />
        <meshStandardMaterial color="#2A1E30" metalness={0.82} roughness={0.31} />
      </mesh>
      <mesh position={[0, 0.575, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[10.85, 0.075, 10, 160]} />
        <meshBasicMaterial color={COLORS.coral} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.582, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[9.7, 0.035, 8, 160]} />
        <meshBasicMaterial color={COLORS.champagne} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.59, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[7.9, 8.02, 128]} />
        <meshBasicMaterial color="#8B596F" transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>

      {Array.from({ length: 8 }, (_, index) => {
        const angle = (index / 8) * Math.PI * 2;
        const x = Math.cos(angle) * 10.3;
        const z = Math.sin(angle) * 10.3;
        return (
          <group key={`dock-light-${index}`} position={[x, 0.62, z]} rotation={[0, -angle, 0]}>
            <mesh>
              <boxGeometry args={[1.05, 0.055, 0.16]} />
              <meshBasicMaterial color={COLORS.coral} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Docking clamps remain visible but inactive in Scene 01 */}
      {[-1, 1].map((side) => (
        <group key={`clamp-${side}`} position={[side * 7.2, 0.9, -1.2]}>
          <Beam position={[0, 0, 0]} size={[0.42, 0.6, 1.8]} color="#5A3B52" />
          <Beam position={[0, 0.38, 0.55]} size={[0.72, 0.16, 0.38]} color="#8A647C" />
        </group>
      ))}
    </group>
  );
}

function SpaceBackdrop() {
  return (
    <group>
      <mesh position={[7, 8, -59]}>
        <sphereGeometry args={[18, 64, 64]} />
        <meshStandardMaterial
          color="#492B48"
          emissive="#6D304F"
          emissiveIntensity={0.32}
          roughness={0.95}
          metalness={0.08}
        />
      </mesh>
      <mesh position={[7, 8, -59]} scale={[18.35, 18.35, 18.35]}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#FF6B67" transparent opacity={0.055} side={THREE.BackSide} />
      </mesh>
      <Stars radius={110} depth={75} count={1900} factor={3} saturation={0.2} fade speed={0.22} />
      <Sparkles
        count={190}
        scale={[52, 18, 78]}
        size={1.2}
        speed={0.16}
        opacity={0.43}
        color={COLORS.champagne}
      />
    </group>
  );
}

function AmbientMotion() {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.003;
  });
  return (
    <group ref={group}>
      {/* Very subtle atmospheric dust glints */}
      <Sparkles
        count={70}
        scale={[36, 12, 42]}
        size={1.7}
        speed={0.11}
        opacity={0.28}
        color={COLORS.coral}
      />
    </group>
  );
}

function HangarLighting() {
  return (
    <>
      <ambientLight intensity={0.55} color="#C1A6B8" />
      <hemisphereLight args={["#E7CBA8", "#151019", 0.85]} />
      <directionalLight
        position={[-12, 23, 12]}
        intensity={2.4}
        color="#F2EDE8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      />
      <spotLight
        position={[0, 22, 9]}
        angle={0.58}
        penumbra={0.78}
        intensity={4.8}
        distance={72}
        color={COLORS.champagne}
        castShadow
      />
      <pointLight position={[-18, 8, 7]} intensity={28} distance={34} color={COLORS.coral} />
      <pointLight position={[18, 8, -9]} intensity={22} distance={34} color={COLORS.coral} />
      <pointLight position={[0, 13, -28]} intensity={16} distance={38} color="#B75A7A" />
    </>
  );
}


function isStandardMaterial(material: THREE.Material): material is EmissiveMaterial {
  return (material as THREE.MeshStandardMaterial).isMeshStandardMaterial === true;
}

function AwakeningInterceptor({ onReady }: { onReady: (systems: ShipSystems) => void }) {
  const { scene } = useGLTF(MODEL_URL);

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    const systems: ShipSystems = {
      status: [],
      nose: [],
      canopy: [],
      canards: [],
      wing: [],
      tail: [],
      engineRings: [],
      engineCores: [],
    };

    clone.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Clone each mesh material so the cinematic can animate emissive values
      // without mutating the cached GLTF shared by other scenes.
      const clonedMaterials = Array.isArray(mesh.material)
        ? mesh.material.map((material) => material.clone())
        : mesh.material.clone();
      mesh.material = clonedMaterials;

      const materials = Array.isArray(clonedMaterials)
        ? clonedMaterials
        : [clonedMaterials];
      const emissiveMaterials = materials.filter(
        (material): material is EmissiveMaterial =>
          isStandardMaterial(material) && material.emissiveIntensity >= 0,
      );

      if (!emissiveMaterials.length) return;
      const name = mesh.name;

      // The supplied GLB already contains separate emissive meshes for each
      // physical system. They begin nearly dark and are powered up by GSAP.
      emissiveMaterials.forEach((material) => {
        material.emissiveIntensity = 0.015;
      });

      if (name.includes("62_Status_Lamp")) systems.status.push(...emissiveMaterials);
      if (name.includes("70_Nose_Sensor") || name.includes("71_Nose_Sensor")) {
        systems.nose.push(...emissiveMaterials);
      }
      if (name.includes("21_Canard") && name.includes("Light")) {
        systems.canards.push(...emissiveMaterials);
      }
      if (name.includes("Wing_") && name.includes("Light")) {
        systems.wing.push(...emissiveMaterials);
      }
      if (name.includes("Tail_Fin") && name.includes("Coral_Edge")) {
        systems.tail.push(...emissiveMaterials);
      }
      if (name.includes("Emissive_Ring")) systems.engineRings.push(...emissiveMaterials);
      if (name.includes("Engine") && name.includes("Core")) {
        systems.engineCores.push(...emissiveMaterials);
      }
    });

    return { model: clone, systems };
  }, [scene]);

  useEffect(() => {
    onReady(prepared.systems);
  }, [onReady, prepared.systems]);

  return <primitive object={prepared.model} position={[0, 1.72, 0]} />;
}

type CameraDirectorProps = {
  replayKey: number;
  timelineRef: TimelineRef;
  curtainRef: React.RefObject<HTMLDivElement | null>;
  titleRef: React.RefObject<HTMLDivElement | null>;
  subtitleRef: React.RefObject<HTMLDivElement | null>;
  panelRef: React.RefObject<HTMLDivElement | null>;
  footerRef: React.RefObject<HTMLDivElement | null>;
  statusRef: React.RefObject<HTMLDivElement | null>;
  progressRef: React.RefObject<HTMLDivElement | null>;
  percentRef: React.RefObject<HTMLSpanElement | null>;
  systems: ShipSystems;
  cockpitLightRef: React.RefObject<THREE.PointLight | null>;
  engineLeftLightRef: React.RefObject<THREE.PointLight | null>;
  engineRightLightRef: React.RefObject<THREE.PointLight | null>;
  sweepLightRef: React.RefObject<THREE.PointLight | null>;
  seamless?: boolean;
  onComplete: () => void;
};

function powerSignals(
  timeline: gsap.core.Timeline,
  materials: EmissiveMaterial[],
  intensity: number,
  start: number,
  duration = 0.55,
  stagger = 0.055,
) {
  materials.forEach((material, index) => {
    timeline.to(
      material,
      {
        emissiveIntensity: intensity,
        duration,
        ease: "power2.out",
      },
      start + index * stagger,
    );
  });
}

function CameraDirector({
  replayKey,
  timelineRef,
  curtainRef,
  titleRef,
  subtitleRef,
  panelRef,
  footerRef,
  statusRef,
  progressRef,
  percentRef,
  systems,
  cockpitLightRef,
  engineLeftLightRef,
  engineRightLightRef,
  sweepLightRef,
  seamless = false,
  onComplete,
}: CameraDirectorProps) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 1.45, 0.5));

  useFrame(() => {
    camera.lookAt(lookTarget.current);
  });

  useEffect(() => {
    // Exact end composition of Scene 01 — continuity between scenes.
    camera.position.set(7.6, 5.4, 17.5);
    lookTarget.current.set(0, 1.45, 0.5);
    camera.lookAt(lookTarget.current);

    const elements = [
      curtainRef.current,
      titleRef.current,
      subtitleRef.current,
      panelRef.current,
      footerRef.current,
    ];
    if (curtainRef.current) gsap.set(curtainRef.current, { autoAlpha: seamless ? 0 : 1 });
    if (titleRef.current) gsap.set(titleRef.current, { autoAlpha: 0, y: 14 });
    if (subtitleRef.current) gsap.set(subtitleRef.current, { autoAlpha: 0, y: 10 });
    if (panelRef.current) gsap.set(panelRef.current, { autoAlpha: 0, x: 18 });
    if (footerRef.current) gsap.set(footerRef.current, { autoAlpha: 0, y: 10 });
    if (statusRef.current) statusRef.current.textContent = "STANDBY";
    if (progressRef.current) gsap.set(progressRef.current, { scaleX: 0, transformOrigin: "left center" });
    if (percentRef.current) percentRef.current.textContent = "00";
    const statusDots = panelRef.current
      ? Array.from(panelRef.current.querySelectorAll<HTMLElement>("[data-status-dot]"))
      : [];
    statusDots.forEach((dot) => {
      gsap.set(dot, { opacity: 0.2, boxShadow: "0 0 0 rgba(255,107,103,0)" });
    });

    // Reset the physical systems for replay.
    const allMaterials = [
      ...systems.status,
      ...systems.nose,
      ...systems.canards,
      ...systems.wing,
      ...systems.tail,
      ...systems.engineRings,
      ...systems.engineCores,
    ];
    allMaterials.forEach((material) => {
      material.emissiveIntensity = 0.015;
    });
    if (cockpitLightRef.current) cockpitLightRef.current.intensity = 0;
    if (engineLeftLightRef.current) engineLeftLightRef.current.intensity = 0;
    if (engineRightLightRef.current) engineRightLightRef.current.intensity = 0;
    if (sweepLightRef.current) sweepLightRef.current.intensity = 0;

    const powerCounter = { value: 0 };
    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete,
    });
    timelineRef.current = tl;

    // 00.00 — Match Scene 01's final hero frame seamlessly (no black curtain if seamless).
    if (curtainRef.current && !seamless) {
      tl.to(curtainRef.current, { autoAlpha: 0, duration: 0.8, ease: "power1.out" }, 0.08);
    }
    if (titleRef.current) {
      tl.to(titleRef.current, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.48);
    }
    if (subtitleRef.current) {
      tl.to(subtitleRef.current, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0.72);
    }
    if (panelRef.current) {
      tl.to(panelRef.current, { autoAlpha: 1, x: 0, duration: 0.7, ease: "power3.out" }, 0.95);
    }

    // 00.90 — Auxiliary bus comes online. Small status lamps wake first.
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "AUXILIARY BUS ONLINE";
    }, [], 0.9);
    powerSignals(tl, systems.status, 0.75, 1.0, 0.45, 0.12);
    if (statusDots[0]) tl.to(statusDots[0], { opacity: 1, boxShadow: "0 0 12px rgba(255,107,103,.9)", duration: 0.35 }, 1.0);
    powerSignals(tl, systems.nose, 1.45, 1.45, 0.5, 0.04);

    // 02.00 — Camera advances to the cockpit. Avionics illuminate beneath the canopy.
    tl.to(
      camera.position,
      { x: 4.25, y: 4.15, z: 11.8, duration: 2.25, ease: "power2.inOut" },
      1.55,
    );
    tl.to(
      lookTarget.current,
      { x: 0, y: 2.5, z: 2.45, duration: 2.25, ease: "power2.inOut" },
      1.55,
    );
    if (cockpitLightRef.current) {
      tl.to(cockpitLightRef.current, { intensity: 4.2, duration: 1.15, ease: "power2.out" }, 2.35);
    }
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "AVIONICS INITIALIZED";
    }, [], 2.55);
    if (statusDots[1]) tl.to(statusDots[1], { opacity: 1, boxShadow: "0 0 12px rgba(255,107,103,.9)", duration: 0.35 }, 2.55);

    // 03.85 — A controlled scan travels across the wings as flight-control lights activate.
    tl.to(
      camera.position,
      { x: 14.6, y: 3.75, z: 1.6, duration: 2.05, ease: "power2.inOut" },
      3.75,
    );
    tl.to(
      lookTarget.current,
      { x: 0, y: 1.7, z: 0.2, duration: 2.05, ease: "power2.inOut" },
      3.75,
    );
    if (sweepLightRef.current) {
      tl.set(sweepLightRef.current.position, { x: -8, y: 4.4, z: 0.8 }, 3.75);
      tl.set(sweepLightRef.current, { intensity: 42 }, 3.75);
      tl.to(sweepLightRef.current.position, { x: 8, duration: 1.8, ease: "sine.inOut" }, 3.75);
      tl.to(sweepLightRef.current, { intensity: 0, duration: 0.3 }, 5.45);
    }
    powerSignals(tl, systems.canards, 1.0, 3.8, 0.36, 0.06);
    powerSignals(tl, systems.wing, 1.35, 4.05, 0.5, 0.14);
    powerSignals(tl, systems.tail, 0.9, 4.75, 0.45, 0.12);
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "FLIGHT CONTROL ONLINE";
    }, [], 4.8);
    if (statusDots[2]) tl.to(statusDots[2], { opacity: 1, boxShadow: "0 0 12px rgba(255,107,103,.9)", duration: 0.35 }, 4.8);

    // 06.10 — Camera moves behind the spacecraft to reveal the twin reactor assemblies.
    tl.to(
      camera.position,
      { x: 1.8, y: 4.2, z: -14.7, duration: 2.05, ease: "power2.inOut" },
      5.75,
    );
    tl.to(
      lookTarget.current,
      { x: 0, y: 1.85, z: -5.4, duration: 2.05, ease: "power2.inOut" },
      5.75,
    );
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "REACTOR PRE-CHARGE";
    }, [], 6.1);
    powerSignals(tl, systems.engineRings, 1.55, 6.35, 0.6, 0.2);

    // 07.25 — Reactor cores ignite in sequence, then stabilize together.
    if (engineRightLightRef.current) {
      tl.to(engineRightLightRef.current, { intensity: 24, duration: 0.85, ease: "power3.out" }, 7.05);
    }
    powerSignals(tl, systems.engineCores.slice(0, 1), 2.4, 7.05, 0.75, 0);
    if (engineLeftLightRef.current) {
      tl.to(engineLeftLightRef.current, { intensity: 24, duration: 0.85, ease: "power3.out" }, 7.65);
    }
    powerSignals(tl, systems.engineCores.slice(1), 2.4, 7.65, 0.75, 0);
    powerSignals(tl, systems.engineRings, 2.05, 8.25, 0.65, 0.08);
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "TWIN REACTORS ONLINE";
    }, [], 8.25);
    if (statusDots[3]) tl.to(statusDots[3], { opacity: 1, boxShadow: "0 0 12px rgba(255,107,103,.9)", duration: 0.35 }, 8.25);

    // 08.90 — Pull back to a full spacecraft hero frame. The ship stays clamped and docked.
    tl.to(
      camera.position,
      { x: 8.4, y: 6.0, z: 19.5, duration: 2.35, ease: "power3.inOut" },
      8.9,
    );
    tl.to(
      lookTarget.current,
      { x: 0, y: 1.45, z: 0.5, duration: 2.35, ease: "power3.inOut" },
      8.9,
    );
    tl.to(powerCounter, {
      value: 100,
      duration: 2.2,
      ease: "power2.out",
      onUpdate: () => {
        if (percentRef.current) percentRef.current.textContent = String(Math.round(powerCounter.value)).padStart(2, "0");
      },
    }, 9.0);
    if (progressRef.current) {
      tl.to(progressRef.current, { scaleX: 1, duration: 2.2, ease: "power2.out" }, 9.0);
    }
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "ALL FLIGHT SYSTEMS ONLINE";
    }, [], 11.05);
    if (footerRef.current) {
      tl.to(footerRef.current, { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" }, 11.0);
    }
    tl.to({}, { duration: 0.9 }, 11.55);

    return () => {
      tl.kill();
      elements.forEach((element) => element && gsap.killTweensOf(element));
      if (timelineRef.current === tl) timelineRef.current = null;
    };
  }, [
    camera,
    replayKey,
    timelineRef,
    curtainRef,
    titleRef,
    subtitleRef,
    panelRef,
    footerRef,
    statusRef,
    progressRef,
    percentRef,
    systems,
    cockpitLightRef,
    engineLeftLightRef,
    engineRightLightRef,
    sweepLightRef,
    onComplete,
  ]);

  return null;
}

export default function Scene02ShipAwakens({
  onContinue,
  seamless = false,
}: {
  onContinue?: () => void;
  seamless?: boolean;
}) {
  const [replayKey, setReplayKey] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [systems, setSystems] = useState<ShipSystems | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const cockpitLightRef = useRef<THREE.PointLight>(null);
  const engineLeftLightRef = useRef<THREE.PointLight>(null);
  const engineRightLightRef = useRef<THREE.PointLight>(null);
  const sweepLightRef = useRef<THREE.PointLight>(null);

  const handleComplete = useCallback(() => setIsComplete(true), []);
  const handleSystemsReady = useCallback((readySystems: ShipSystems) => {
    setSystems(readySystems);
  }, []);
  const handleReplay = useCallback(() => {
    setIsComplete(false);
    setReplayKey((key) => key + 1);
  }, []);
  const handleSkip = useCallback(() => {
    timelineRef.current?.progress(1);
  }, []);

  return (
    <main
      style={{
        position: "relative",
        width: "100%",
        height: "100svh",
        minHeight: 600,
        overflow: "hidden",
        background: COLORS.shadow,
        color: COLORS.ivory,
        fontFamily: 'var(--font-inter), Inter, "Segoe UI", sans-serif',
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.6]}
        camera={{ position: [8.4, 6, 19.5], fov: 42, near: 0.1, far: 180 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[COLORS.midnight]} />
        <fog attach="fog" args={[COLORS.midnight, 43, 112]} />
        <HangarLighting />
        <SpaceBackdrop />
        <HangarArchitecture />
        <DockingPlatform />
        <AmbientMotion />
        <pointLight ref={cockpitLightRef} position={[0, 3.05, 2.6]} intensity={0} distance={8} color={COLORS.champagne} />
        <pointLight ref={engineLeftLightRef} position={[-1, 1.95, -6.5]} intensity={0} distance={13} color={COLORS.coral} />
        <pointLight ref={engineRightLightRef} position={[1, 1.95, -6.5]} intensity={0} distance={13} color={COLORS.coral} />
        <pointLight ref={sweepLightRef} position={[-8, 4.4, 0.8]} intensity={0} distance={14} color={COLORS.champagne} />
        <Suspense fallback={null}>
          <AwakeningInterceptor onReady={handleSystemsReady} />
          {systems && (
            <CameraDirector
              replayKey={replayKey}
              timelineRef={timelineRef}
              curtainRef={curtainRef}
              titleRef={titleRef}
              subtitleRef={subtitleRef}
              panelRef={panelRef}
              footerRef={footerRef}
              statusRef={statusRef}
              progressRef={progressRef}
              percentRef={percentRef}
              systems={systems}
              cockpitLightRef={cockpitLightRef}
              engineLeftLightRef={engineLeftLightRef}
              engineRightLightRef={engineRightLightRef}
              sweepLightRef={sweepLightRef}
              seamless={seamless}
              onComplete={handleComplete}
            />
          )}
        </Suspense>
      </Canvas>

      {!seamless && (
        <div
          ref={curtainRef}
          aria-hidden="true"
          style={{ position: "absolute", inset: 0, zIndex: 2, background: COLORS.shadow, pointerEvents: "none" }}
        />
      )}

      <div
        ref={titleRef}
        style={{ position: "absolute", zIndex: 3, left: "clamp(24px, 5vw, 76px)", top: "clamp(24px, 5vh, 52px)", opacity: 0, visibility: "hidden", pointerEvents: "none" }}
      >
        <div style={{ fontFamily: PRESS_START_FONT, fontSize: "clamp(28px, 3.8vw, 46px)", fontWeight: 400, letterSpacing: "0.14em", lineHeight: 1.05, color: COLORS.ivory, textShadow: `0 5px 0 ${COLORS.aubergine}, 0 0 32px rgba(255,107,103,.38)` }}>
          ZEKKO
        </div>
      </div>

      <div
        ref={subtitleRef}
        style={{ position: "absolute", zIndex: 3, left: "clamp(24px, 5vw, 76px)", top: "clamp(94px, 12vh, 126px)", opacity: 0, visibility: "hidden", color: COLORS.mauve, fontSize: 10, letterSpacing: "0.2em", pointerEvents: "none" }}
      >
        AIRFRAME WAKE-UP
      </div>

      <div
        ref={panelRef}
        style={{ position: "absolute", zIndex: 3, right: "clamp(18px, 4vw, 56px)", top: "clamp(90px, 15vh, 150px)", width: "clamp(210px, 24vw, 260px)", padding: "18px 18px 16px", border: "1px solid rgba(231,203,168,.2)", borderRadius: 12, background: "linear-gradient(135deg, rgba(21,16,25,.78), rgba(48,35,51,.52))", backdropFilter: "blur(16px)", boxShadow: "0 18px 50px rgba(0,0,0,.22)", opacity: 0, visibility: "hidden", pointerEvents: "none" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <span style={{ color: COLORS.champagne, fontSize: 9, fontWeight: 800, letterSpacing: ".2em" }}>SYSTEM DIAGNOSTICS</span>
          <span style={{ color: COLORS.coral, fontSize: 9, letterSpacing: ".12em" }}>LIVE</span>
        </div>
        {[
          ["AUXILIARY BUS", "01"],
          ["AVIONICS", "02"],
          ["FLIGHT CONTROL", "03"],
          ["TWIN REACTORS", "04"],
        ].map(([label, number]) => (
          <div key={number} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: "1px solid rgba(231,203,168,.1)" }}>
            <span style={{ color: "rgba(231,203,168,.5)", fontSize: 8, letterSpacing: ".12em", width: 18 }}>{number}</span>
            <span style={{ color: COLORS.ivory, fontSize: 9, letterSpacing: ".12em", flex: 1 }}>{label}</span>
            <span data-status-dot style={{ width: 6, height: 6, borderRadius: 99, background: COLORS.coral, boxShadow: "0 0 0 rgba(255,107,103,0)", opacity: 0.22 }} />
          </div>
        ))}
        <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between", color: COLORS.mauve, fontSize: 8, letterSpacing: ".14em" }}>
          <span>POWER ROUTING</span>
          <span><span ref={percentRef}>00</span>%</span>
        </div>
        <div style={{ marginTop: 8, height: 3, borderRadius: 9, background: "rgba(231,203,168,.12)", overflow: "hidden" }}>
          <div ref={progressRef} style={{ width: "100%", height: "100%", transform: "scaleX(0)", transformOrigin: "left center", background: `linear-gradient(90deg, ${COLORS.champagne}, ${COLORS.coral})`, boxShadow: "0 0 14px rgba(255,107,103,.7)" }} />
        </div>
      </div>

      <div
        ref={footerRef}
        style={{ position: "absolute", zIndex: 3, left: "clamp(24px, 5vw, 76px)", bottom: "clamp(30px, 6vh, 62px)", opacity: 0, visibility: "hidden", pointerEvents: "none" }}
      >
        <div style={{ color: COLORS.coral, fontSize: 9, fontWeight: 800, letterSpacing: ".24em", marginBottom: 10 }}>POWER-UP COMPLETE</div>
        <div style={{ fontFamily: PRESS_START_FONT, color: COLORS.ivory, fontSize: "clamp(12px, 1.3vw, 17px)", fontWeight: 400, letterSpacing: ".18em", textShadow: `0 3px 0 ${COLORS.aubergine}` }}>THE SHIP IS AWAKE.</div>
        <div style={{ marginTop: 10, color: COLORS.mauve, fontSize: 9, letterSpacing: ".17em" }}>DOCKING CLAMPS ENGAGED</div>
      </div>

      <div style={{ position: "absolute", zIndex: 4, top: 24, right: 28, display: "flex", gap: 9, alignItems: "center" }}>
        {!isComplete ? (
          <button type="button" onClick={handleSkip} style={smallButtonStyle}>SKIP SEQUENCE ↗</button>
        ) : (
          <>
            <button type="button" onClick={handleReplay} style={smallButtonStyle}>REPLAY ↻</button>
            {onContinue && <button type="button" onClick={onContinue} style={primaryButtonStyle}>CONTINUE →</button>}
          </>
        )}
      </div>

    </main>
  );
}

const smallButtonStyle: React.CSSProperties = {
  border: "1px solid rgba(231,203,168,.38)",
  background: "rgba(21,16,25,.62)",
  color: COLORS.ivory,
  borderRadius: 999,
  padding: "10px 15px",
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: "0.15em",
  cursor: "pointer",
  backdropFilter: "blur(12px)",
};

const primaryButtonStyle: React.CSSProperties = {
  border: "1px solid transparent",
  background: COLORS.coral,
  color: COLORS.shadow,
  borderRadius: 999,
  padding: "11px 17px",
  fontSize: 9,
  fontWeight: 800,
  letterSpacing: "0.15em",
  cursor: "pointer",
};

useGLTF.preload(MODEL_URL);

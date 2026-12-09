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

type GatewayId = "bug-hunt" | "code-survival" | "debug-duel" | "boss-fight" | "co-op-rescue";

type GatewayData = {
  id: GatewayId;
  number: string;
  name: string;
  short: string;
  description: string;
  objective: string;
  accent: string;
  position: [number, number, number];
  rotation: number;
  motif: "bug" | "shield" | "duel" | "boss" | "team";
};

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";

const COLORS = {
  midnight: "#151019",
  shadow: "#0B080D",
  aubergine: "#302333",
  raised: "#413044",
  coral: "#FF6B67",
  coralSoft: "#E77A79",
  champagne: "#E7CBA8",
  ivory: "#F2EDE8",
  mauve: "#B8AAB8",
  muted: "#796B7B",
};

const GATEWAYS: GatewayData[] = [
  {
    id: "bug-hunt",
    number: "01",
    name: "BUG HUNT",
    short: "INVESTIGATE",
    description: "Track down a hidden defect, inspect the evidence and repair the underlying cause.",
    objective: "FIND THE ROOT CAUSE",
    accent: COLORS.coral,
    position: [-15.2, 0.52, -13.6],
    rotation: 0.12,
    motif: "bug",
  },
  {
    id: "code-survival",
    number: "02",
    name: "CODE SURVIVAL",
    short: "STAY ALIVE",
    description: "Clear successive debugging rounds. Every incorrect patch costs a life; keep solving to survive.",
    objective: "PROTECT YOUR LIVES",
    accent: COLORS.champagne,
    position: [-7.65, 0.52, -18.4],
    rotation: 0.055,
    motif: "shield",
  },
  {
    id: "debug-duel",
    number: "03",
    name: "1V1 DEBUG DUEL",
    short: "OUTFIX YOUR RIVAL",
    description: "Race another developer through the same broken project. The first fully validated fix wins.",
    objective: "FIRST VALID FIX WINS",
    accent: COLORS.coral,
    position: [0, 0.52, -20.4],
    rotation: 0,
    motif: "duel",
  },
  {
    id: "boss-fight",
    number: "04",
    name: "BOSS FIGHT",
    short: "REPAIR THE SYSTEM",
    description: "Debug a larger application with multiple interacting failures and restore its critical systems.",
    objective: "RESTORE EVERY SUBSYSTEM",
    accent: COLORS.champagne,
    position: [7.65, 0.52, -18.4],
    rotation: -0.055,
    motif: "boss",
  },
  {
    id: "co-op-rescue",
    number: "05",
    name: "CO-OP RESCUE",
    short: "SOLVE TOGETHER",
    description: "Join other developers, divide the investigation and bring a failing service back online.",
    objective: "RESTORE THE SERVICE",
    accent: COLORS.coralSoft,
    position: [15.2, 0.52, -13.6],
    rotation: -0.12,
    motif: "team",
  },
];

type GatewayMotionRefs = {
  root: THREE.Group | null;
  field: THREE.MeshBasicMaterial | null;
  arch: THREE.MeshStandardMaterial | null;
  halo: THREE.MeshBasicMaterial | null;
  light: THREE.PointLight | null;
};

type TimelineRef = React.MutableRefObject<gsap.core.Timeline | null>;

function makeGatewayMotionRefs(): GatewayMotionRefs {
  return { root: null, field: null, arch: null, halo: null, light: null };
}

function Beam({
  position,
  size,
  color = COLORS.aubergine,
  emissive = COLORS.shadow,
  emissiveIntensity = 0.05,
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
  color = COLORS.coral,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

function HangarSet() {
  const sidePillars = [-28, -19, 19, 28];
  const roofXs = [-27, -18, -9, 0, 9, 18, 27];

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.12, 0]} receiveShadow>
        <planeGeometry args={[150, 150]} />
        <meshPhysicalMaterial
          color="#1B1420"
          metalness={0.62}
          roughness={0.29}
          clearcoat={0.48}
          clearcoatRoughness={0.24}
        />
      </mesh>

      {sidePillars.map((x) => (
        <group key={`wall-${x}`}>
          <Beam position={[x, 9, -2]} size={[1.4, 18, 68]} color="#211923" />
          <Beam position={[x * 0.985, 16.5, -2]} size={[1.9, 0.65, 68]} color="#3A293C" />
          <LightStrip
            position={[x > 0 ? x - 0.76 : x + 0.76, 13.2, -2]}
            size={[0.045, 0.09, 58]}
          />
        </group>
      ))}

      {[-25, -8, 10, 28].map((z) => (
        <group key={`depth-${z}`}>
          {[-25.5, 25.5].map((x) => (
            <group key={`${x}-${z}`}>
              <Beam position={[x, 8.5, z]} size={[1.5, 17, 1.5]} color="#38283B" />
              <Beam position={[x, 15.8, z]} size={[2.3, 0.5, 2.3]} color="#604052" />
              <LightStrip
                position={[x > 0 ? x - 0.78 : x + 0.78, 8.8, z]}
                size={[0.06, 13.5, 0.08]}
              />
            </group>
          ))}
        </group>
      ))}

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
          key={`cross-${z}`}
          position={[0, 18.1, z]}
          size={[59, 0.75, 0.9]}
          color="#3B2A3D"
        />
      ))}

      {/* Rear observation portal */}
      <Beam position={[-23.5, 8.5, -31]} size={[1.5, 17, 1.7]} color="#4A3046" />
      <Beam position={[23.5, 8.5, -31]} size={[1.5, 17, 1.7]} color="#4A3046" />
      <Beam position={[0, 17, -31]} size={[48.5, 1.3, 1.8]} color="#4A3046" />
      <Beam position={[0, 0.5, -31]} size={[48.5, 0.75, 1.8]} color="#4A3046" />
      <LightStrip position={[-22.55, 8.5, -30]} size={[0.12, 15.5, 0.12]} />
      <LightStrip position={[22.55, 8.5, -30]} size={[0.12, 15.5, 0.12]} />
      <LightStrip position={[0, 16.25, -30]} size={[44, 0.12, 0.12]} color={COLORS.champagne} />

      {/* Side maintenance catwalks */}
      {[-1, 1].map((side) => (
        <group key={`catwalk-${side}`}>
          <Beam position={[side * 22.2, 6.2, 0]} size={[5.2, 0.35, 53]} color="#493448" />
          <Beam position={[side * 22.2, 7.1, -25]} size={[5.1, 0.12, 0.18]} color="#765064" />
          <Beam position={[side * 22.2, 7.1, 0]} size={[5.1, 0.12, 0.18]} color="#765064" />
          <Beam position={[side * 22.2, 7.1, 25]} size={[5.1, 0.12, 0.18]} color="#765064" />
        </group>
      ))}

      {[-18, -14, 14, 18].map((x) => (
        <LightStrip
          key={`floor-line-${x}`}
          position={[x, -0.045, 2]}
          size={[0.055, 0.025, 58]}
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
    </group>
  );
}

function DockingPlatform() {
  return (
    <group>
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
        <meshBasicMaterial
          color={COLORS.coral}
          transparent
          opacity={0.055}
          side={THREE.BackSide}
        />
      </mesh>
      <Stars radius={110} depth={75} count={1900} factor={3} saturation={0.2} fade speed={0.22} />
      <Sparkles
        count={170}
        scale={[52, 18, 78]}
        size={1.2}
        speed={0.16}
        opacity={0.4}
        color={COLORS.champagne}
      />
    </group>
  );
}

function HangarLighting() {
  return (
    <>
      <ambientLight intensity={0.55} color="#C1A6B8" />
      <hemisphereLight args={[COLORS.champagne, COLORS.midnight, 0.85]} />
      <directionalLight
        position={[-12, 23, 12]}
        intensity={2.4}
        color={COLORS.ivory}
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

function Interceptor() {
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

  return <primitive object={model} position={[0, 1.72, 0]} />;
}

function GatewaySigil({ motif, accent }: { motif: GatewayData["motif"]; accent: string }) {
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: COLORS.ivory,
      metalness: 0.5,
      roughness: 0.28,
      emissive: accent,
      emissiveIntensity: 0.9,
    }),
    [accent],
  );
  const darkMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: accent,
      metalness: 0.42,
      roughness: 0.35,
      emissive: accent,
      emissiveIntensity: 0.5,
    }),
    [accent],
  );

  useEffect(() => () => {
    material.dispose();
    darkMaterial.dispose();
  }, [material, darkMaterial]);

  if (motif === "bug") {
    return (
      <group position={[0, 3.55, 0.4]}>
        <mesh material={material} scale={[0.42, 0.62, 0.28]}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
        <mesh position={[0, 0.72, 0]} material={darkMaterial} scale={[0.25, 0.25, 0.22]}>
          <sphereGeometry args={[1, 16, 16]} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side}>
            {[-0.35, 0, 0.35].map((offset) => (
              <mesh key={offset} position={[side * (0.48 + Math.abs(offset) * 0.28), offset, 0]} rotation={[0, 0, side * -0.48]} material={darkMaterial}>
                <cylinderGeometry args={[0.045, 0.045, 0.62, 8]} />
              </mesh>
            ))}
            <mesh position={[side * 0.17, 0.94, 0]} rotation={[0, 0, side * 0.46]} material={darkMaterial}>
              <cylinderGeometry args={[0.035, 0.035, 0.55, 8]} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (motif === "shield") {
    return (
      <group position={[0, 3.55, 0.4]}>
        <mesh material={darkMaterial} rotation={[0, 0, Math.PI / 4]} scale={[0.95, 1.12, 0.22]}>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
        <mesh material={material} scale={[0.48, 0.62, 0.24]}>
          <icosahedronGeometry args={[1, 0]} />
        </mesh>
      </group>
    );
  }

  if (motif === "duel") {
    return (
      <group position={[0, 3.55, 0.4]}>
        <mesh material={material} rotation={[0, 0, 0.68]} position={[-0.18, 0, 0]}>
          <boxGeometry args={[0.16, 1.7, 0.16]} />
        </mesh>
        <mesh material={darkMaterial} rotation={[0, 0, -0.68]} position={[0.18, 0, 0]}>
          <boxGeometry args={[0.16, 1.7, 0.16]} />
        </mesh>
        <mesh material={material}>
          <octahedronGeometry args={[0.42, 1]} />
        </mesh>
      </group>
    );
  }

  if (motif === "boss") {
    return (
      <group position={[0, 3.55, 0.4]}>
        {[0.82, 0.58, 0.34].map((radius, index) => (
          <mesh key={radius} material={index === 1 ? material : darkMaterial} rotation={[0, 0, index * 0.6]}>
            <torusGeometry args={[radius, 0.07, 10, 48]} />
          </mesh>
        ))}
        <mesh material={material} scale={0.23}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[0, 3.55, 0.4]}>
      {[
        [-0.62, -0.25, 0],
        [0.62, -0.25, 0],
        [0, 0.72, 0],
      ].map((position, index) => (
        <mesh key={index} position={position as [number, number, number]} material={index === 1 ? material : darkMaterial}>
          <icosahedronGeometry args={[0.32, 1]} />
        </mesh>
      ))}
      <mesh position={[0, 0.05, -0.04]} rotation={[0, 0, Math.PI / 2]} material={material}>
        <cylinderGeometry args={[0.035, 0.035, 1.55, 8]} />
      </mesh>
      <mesh position={[-0.31, 0.24, -0.04]} rotation={[0, 0, -0.95]} material={material}>
        <cylinderGeometry args={[0.035, 0.035, 1.22, 8]} />
      </mesh>
      <mesh position={[0.31, 0.24, -0.04]} rotation={[0, 0, 0.95]} material={material}>
        <cylinderGeometry args={[0.035, 0.035, 1.22, 8]} />
      </mesh>
    </group>
  );
}

function Gateway({
  data,
  motion,
}: {
  data: GatewayData;
  motion: GatewayMotionRefs;
}) {
  const innerRingRef = useRef<THREE.Mesh>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z += delta * 0.28;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z -= delta * 0.14;
    }
  });

  return (
    <group
      ref={(node) => { motion.root = node; }}
      position={data.position}
      rotation={[0, data.rotation, 0]}
      scale={[0.001, 0.001, 0.001]}
    >
      {/* Stepped Octagonal Gateway Plinth */}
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
        <meshBasicMaterial ref={(node) => { motion.halo = node; }} color={data.accent} transparent opacity={0.12} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.12, 2.18, 8]} />
        <meshBasicMaterial color={COLORS.champagne} transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>

      {/* Circular Warp Aperture Field */}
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
        <meshBasicMaterial color={COLORS.aubergine} transparent opacity={0.32} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Angled Heavy Buttress Pylons */}
      <group position={[-2.25, 3.1, 0.18]} rotation={[0, 0, -0.1]}>
        <Beam position={[0, 0, 0]} size={[0.42, 5.6, 0.72]} color="#302333" emissive={data.accent} emissiveIntensity={0.08} />
        <Beam position={[0.22, 0, 0.22]} size={[0.07, 4.9, 0.08]} color={data.accent} emissive={data.accent} emissiveIntensity={1.6} />
        <Beam position={[-0.12, -2.1, 0]} size={[0.56, 1.2, 0.92]} color="#241A29" />
      </group>
      <group position={[2.25, 3.1, 0.18]} rotation={[0, 0, 0.1]}>
        <Beam position={[0, 0, 0]} size={[0.42, 5.6, 0.72]} color="#302333" emissive={data.accent} emissiveIntensity={0.08} />
        <Beam position={[-0.22, 0, 0.22]} size={[0.07, 4.9, 0.08]} color={data.accent} emissive={data.accent} emissiveIntensity={1.6} />
        <Beam position={[0.12, -2.1, 0]} size={[0.56, 1.2, 0.92]} color="#241A29" />
      </group>

      {/* Crowned Apex Keystone & Twin Wing Fins */}
      <group position={[0, 6.15, 0.2]}>
        <Beam position={[0, 0, 0]} size={[3.6, 0.34, 0.76]} color="#413044" emissive={data.accent} emissiveIntensity={0.1} />
        <Beam position={[0, 0.36, 0.05]} size={[1.4, 0.38, 0.62]} color="#302333" emissive={COLORS.champagne} emissiveIntensity={0.12} />
        <Beam position={[-1.45, 0.28, 0]} size={[0.9, 0.14, 0.45]} color="#493448" />
        <Beam position={[1.45, 0.28, 0]} size={[0.9, 0.14, 0.45]} color="#493448" />
      </group>

      {/* Primary Concentric Stargate Ring (controlled by motion.arch) */}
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

      {/* Rotating Segmented Energy Rings */}
      <mesh ref={outerRingRef} position={[0, 3.35, 0.28]}>
        <torusGeometry args={[1.95, 0.035, 8, 12]} />
        <meshBasicMaterial color={COLORS.champagne} transparent opacity={0.65} toneMapped={false} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 3.35, 0.32]}>
        <torusGeometry args={[1.76, 0.04, 8, 8]} />
        <meshBasicMaterial color={data.accent} transparent opacity={0.75} toneMapped={false} />
      </mesh>

      {/* Mode-specific visual sigil */}
      <GatewaySigil motif={data.motif} accent={data.accent} />

      {/* Apex Status Beacons */}
      {[-0.44, 0, 0.44].map((x, markerIndex) => (
        <mesh key={markerIndex} position={[x, 6.72, 0.36]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshBasicMaterial color={markerIndex === 1 ? COLORS.ivory : data.accent} toneMapped={false} />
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
      <Sparkles
        count={42}
        position={[0, 3.3, 0.3]}
        scale={[4.2, 5.6, 0.75]}
        size={1.4}
        speed={0.12}
        opacity={0.38}
        color={data.accent}
      />
    </group>
  );
}

function GatewayArray({ motionRefs }: { motionRefs: React.MutableRefObject<GatewayMotionRefs[]> }) {
  return (
    <group>
      {GATEWAYS.map((gateway, index) => (
        <Gateway
          key={gateway.id}
          data={gateway}
          motion={motionRefs.current[index]}
        />
      ))}
    </group>
  );
}

type CameraDirectorProps = {
  replayKey: number;
  timelineRef: TimelineRef;
  curtainRef: React.RefObject<HTMLDivElement | null>;
  titleRef: React.RefObject<HTMLDivElement | null>;
  subtitleRef: React.RefObject<HTMLDivElement | null>;
  metaNavRef: React.RefObject<HTMLDivElement | null>;
  dockRef: React.RefObject<HTMLDivElement | null>;
  statusRef: React.RefObject<HTMLDivElement | null>;
  motionRefs: React.MutableRefObject<GatewayMotionRefs[]>;
  onComplete: () => void;
};

function CameraDirector({
  replayKey,
  timelineRef,
  curtainRef,
  titleRef,
  subtitleRef,
  metaNavRef,
  dockRef,
  statusRef,
  motionRefs,
  onComplete,
}: CameraDirectorProps) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 1.45, 0.5));

  useFrame(() => {
    camera.lookAt(lookTarget.current);
  });

  useEffect(() => {
    // Exact final camera position/look target from Scene 02.
    camera.position.set(8.4, 6.0, 19.5);
    lookTarget.current.set(0, 1.45, 0.5);
    camera.lookAt(lookTarget.current);

    if (curtainRef.current) gsap.set(curtainRef.current, { autoAlpha: 1 });
    if (titleRef.current) gsap.set(titleRef.current, { autoAlpha: 0, y: 18 });
    if (subtitleRef.current) gsap.set(subtitleRef.current, { autoAlpha: 0, y: 10 });
    if (metaNavRef.current) gsap.set(metaNavRef.current, { autoAlpha: 0, y: 8 });
    if (dockRef.current) gsap.set(dockRef.current, { autoAlpha: 0, y: 28 });
    if (statusRef.current) statusRef.current.textContent = "GATEWAYS STANDBY";

    motionRefs.current.forEach((motion) => {
      if (motion.root) {
        motion.root.scale.setScalar(0.001);
      }
      if (motion.field) motion.field.opacity = 0;
      if (motion.halo) motion.halo.opacity = 0.08;
      if (motion.arch) motion.arch.emissiveIntensity = 0.04;
      if (motion.light) motion.light.intensity = 0;
    });

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete,
    });
    timelineRef.current = tl;

    // Open on the exact powered-up hero composition from Scene 02.
    if (curtainRef.current) {
      tl.to(curtainRef.current, { autoAlpha: 0, duration: 0.8, ease: "power1.out" }, 0.08);
    }
    if (titleRef.current) {
      tl.to(titleRef.current, { autoAlpha: 1, y: 0, duration: 0.75, ease: "power3.out" }, 0.38);
    }
    if (subtitleRef.current) {
      tl.to(subtitleRef.current, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 0.7);
    }

    // The camera rises and pulls back to reveal the five-gateway arc.
    tl.to(
      camera.position,
      { x: 0, y: 11.8, z: 43.5, duration: 5.15, ease: "power3.inOut" },
      0.45,
    );
    tl.to(
      lookTarget.current,
      { x: 0, y: 4.25, z: -8.8, duration: 5.15, ease: "power3.inOut" },
      0.45,
    );

    // A warm scan travels through the rear hangar before the gates appear.
    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "SCANNING ARENA NETWORK";
    }, [], 1.0);

    // Sequential emergence: five actual gameplay modes, not five decorative tiles.
    const revealStarts = [1.45, 2.08, 2.71, 3.34, 3.97];
    motionRefs.current.forEach((motion, index) => {
      const start = revealStarts[index];
      if (motion.root) {
        tl.to(
          motion.root.scale,
          { x: 1.48, y: 1.48, z: 1.48, duration: 0.95, ease: "back.out(1.45)" },
          start,
        );
      }
      if (motion.field) {
        tl.to(motion.field, { opacity: 0.28, duration: 0.9, ease: "power2.out" }, start + 0.18);
      }
      if (motion.arch) {
        tl.to(motion.arch, { emissiveIntensity: 0.95, duration: 0.75, ease: "power2.out" }, start + 0.12);
      }
      if (motion.halo) {
        tl.to(motion.halo, { opacity: 0.92, duration: 0.7, ease: "power2.out" }, start + 0.25);
      }
      if (motion.light) {
        tl.to(motion.light, { intensity: 13, duration: 0.8, ease: "power2.out" }, start + 0.2);
      }
    });

    tl.call(() => {
      if (statusRef.current) statusRef.current.textContent = "FIVE GATEWAYS ONLINE";
    }, [], 5.05);

    if (metaNavRef.current) {
      tl.to(metaNavRef.current, { autoAlpha: 1, y: 0, duration: 0.65, ease: "power3.out" }, 5.35);
    }
    if (dockRef.current) {
      tl.to(dockRef.current, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out" }, 5.75);
    }
    tl.to({}, { duration: 0.65 }, 6.75);

    return () => {
      tl.kill();
      [curtainRef.current, titleRef.current, subtitleRef.current, metaNavRef.current, dockRef.current].forEach(
        (element) => element && gsap.killTweensOf(element),
      );
      if (timelineRef.current === tl) timelineRef.current = null;
    };
  }, [
    camera,
    replayKey,
    timelineRef,
    curtainRef,
    titleRef,
    subtitleRef,
    metaNavRef,
    dockRef,
    statusRef,
    motionRefs,
    onComplete,
  ]);

  return null;
}

function GatewaySelectionEffects({
  selectedId,
  complete,
  motionRefs,
}: {
  selectedId: GatewayId | null;
  complete: boolean;
  motionRefs: React.MutableRefObject<GatewayMotionRefs[]>;
}) {
  useEffect(() => {
    if (!complete) return;
    motionRefs.current.forEach((motion, index) => {
      const isSelected = selectedId === GATEWAYS[index].id;
      if (motion.root) {
        gsap.to(motion.root.scale, {
          x: isSelected ? 1.62 : 1.42,
          y: isSelected ? 1.62 : 1.42,
          z: isSelected ? 1.62 : 1.42,
          duration: 0.45,
          ease: "power2.out",
          overwrite: true,
        });
      }
      if (motion.field) {
        gsap.to(motion.field, {
          opacity: selectedId ? (isSelected ? 0.42 : 0.13) : 0.28,
          duration: 0.4,
          overwrite: true,
        });
      }
      if (motion.light) {
        gsap.to(motion.light, {
          intensity: selectedId ? (isSelected ? 18 : 5.5) : 13,
          duration: 0.4,
          overwrite: true,
        });
      }
    });

    return () => {
      motionRefs.current.forEach((motion) => {
        if (motion.root) gsap.killTweensOf(motion.root.scale);
        if (motion.field) gsap.killTweensOf(motion.field);
        if (motion.light) gsap.killTweensOf(motion.light);
      });
    };
  }, [selectedId, complete, motionRefs]);

  return null;
}

export default function Scene03FiveGateways({
  onSelectMode,
  onOpenCampaign,
  onOpenCommunity,
}: {
  onSelectMode?: (mode: GatewayId) => void;
  onOpenCampaign?: () => void;
  onOpenCommunity?: () => void;
}) {
  const [replayKey, setReplayKey] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [selectedId, setSelectedId] = useState<GatewayId | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const subtitleRef = useRef<HTMLDivElement>(null);
  const metaNavRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const motionRefs = useRef<GatewayMotionRefs[]>(GATEWAYS.map(() => makeGatewayMotionRefs()));

  const selectedGateway = useMemo(
    () => GATEWAYS.find((gateway) => gateway.id === selectedId) ?? null,
    [selectedId],
  );

  const handleComplete = useCallback(() => setIsComplete(true), []);
  const handleReplay = useCallback(() => {
    setIsComplete(false);
    setSelectedId(null);
    setReplayKey((key) => key + 1);
  }, []);
  const handleSkip = useCallback(() => {
    timelineRef.current?.progress(1);
  }, []);
  const handleSelect = useCallback((id: GatewayId) => {
    setSelectedId(id);
  }, []);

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
        dpr={[1, 1.6]}
        camera={{ position: [8.4, 6, 19.5], fov: 42, near: 0.1, far: 190 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[COLORS.midnight]} />
        <fog attach="fog" args={[COLORS.midnight, 43, 125]} />
        <HangarLighting />
        <SpaceBackdrop />
        <HangarSet />
        <DockingPlatform />
        <Sparkles
          count={75}
          scale={[42, 12, 46]}
          size={1.45}
          speed={0.1}
          opacity={0.25}
          color={COLORS.coral}
        />
        <Suspense fallback={null}>
          <Interceptor />
          <GatewayArray motionRefs={motionRefs} />
          <CameraDirector
            replayKey={replayKey}
            timelineRef={timelineRef}
            curtainRef={curtainRef}
            titleRef={titleRef}
            subtitleRef={subtitleRef}
            metaNavRef={metaNavRef}
            dockRef={dockRef}
            statusRef={statusRef}
            motionRefs={motionRefs}
            onComplete={handleComplete}
          />
          <GatewaySelectionEffects
            selectedId={selectedId}
            complete={isComplete}
            motionRefs={motionRefs}
          />
        </Suspense>
      </Canvas>

      <div
        ref={curtainRef}
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          background: COLORS.shadow,
          pointerEvents: "none",
        }}
      />

      <div
        ref={titleRef}
        style={{
          position: "absolute",
          zIndex: 4,
          left: "clamp(24px, 5vw, 76px)",
          top: "clamp(24px, 4.5vh, 46px)",
          opacity: 0,
          visibility: "hidden",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            fontFamily: 'var(--font-press-start-2p), "Press Start 2P", monospace',
            fontSize: "clamp(22px, 3vw, 38px)",
            fontWeight: 400,
            letterSpacing: "0.14em",
            lineHeight: 1.05,
            color: COLORS.ivory,
            textShadow: `0 4px 0 ${COLORS.aubergine}, 0 0 28px rgba(255,107,103,.32)`,
          }}
        >
          ZEKKO
        </div>
        <div
          style={{
            marginTop: 10,
            color: COLORS.coral,
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: "0.28em",
          }}
        >
          FLIGHT DECK / SEQUENCE 03
        </div>
      </div>

      <div
        ref={subtitleRef}
        style={{
          position: "absolute",
          zIndex: 4,
          left: "clamp(24px, 5vw, 76px)",
          top: "clamp(108px, 14vh, 142px)",
          opacity: 0,
          visibility: "hidden",
          color: COLORS.champagne,
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: "0.22em",
          pointerEvents: "none",
        }}
      >
        CHOOSE YOUR ARENA / FIVE WAYS TO DEBUG
      </div>

      <div
        ref={metaNavRef}
        style={{
          position: "absolute",
          zIndex: 4,
          top: "clamp(138px, 18vh, 174px)",
          left: "clamp(24px, 5vw, 76px)",
          display: "flex",
          gap: 9,
          flexWrap: "wrap",
          opacity: 0,
          visibility: "hidden",
        }}
      >
        {onOpenCampaign ? (
          <button type="button" onClick={onOpenCampaign} style={metaButtonStyle}>
            CAMPAIGN PROGRESSION ↗
          </button>
        ) : (
          <span style={metaLabelStyle}>CAMPAIGN PROGRESSION</span>
        )}
        {onOpenCommunity ? (
          <button type="button" onClick={onOpenCommunity} style={metaButtonStyle}>
            COMMUNITY FIXES ↗
          </button>
        ) : (
          <span style={metaLabelStyle}>COMMUNITY FIXES</span>
        )}
      </div>

      {selectedGateway && (
        <div
          key={selectedGateway.id}
          style={{
            position: "absolute",
            zIndex: 5,
            top: "clamp(82px, 11vh, 116px)",
            right: "clamp(20px, 4vw, 58px)",
            width: "min(330px, 32vw)",
            minWidth: 245,
            padding: "17px 19px 18px",
            border: `1px solid ${selectedGateway.accent}66`,
            borderRadius: 12,
            background: "linear-gradient(135deg, rgba(21,16,25,.88), rgba(48,35,51,.74))",
            backdropFilter: "blur(16px)",
            boxShadow: "0 18px 54px rgba(0,0,0,.28)",
            animation: "zekkoPanelIn .32s ease-out both",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 11 }}>
            <span style={{ color: selectedGateway.accent, fontSize: 9, fontWeight: 800, letterSpacing: ".2em" }}>
              GATEWAY {selectedGateway.number}
            </span>
            <span style={{ color: COLORS.mauve, fontSize: 8, letterSpacing: ".14em" }}>SELECTED</span>
          </div>
          <div style={{ color: COLORS.ivory, fontWeight: 850, fontSize: 17, letterSpacing: ".09em" }}>
            {selectedGateway.name}
          </div>
          <p style={{ color: COLORS.mauve, fontSize: 11, lineHeight: 1.65, margin: "9px 0 12px" }}>
            {selectedGateway.description}
          </p>
          <div style={{ color: selectedGateway.accent, fontSize: 9, fontWeight: 800, letterSpacing: ".16em" }}>
            {selectedGateway.objective}
          </div>
          <button
            type="button"
            onClick={() => {
              if (onSelectMode) {
                onSelectMode(selectedGateway.id);
              } else {
                const map: Record<GatewayId, string> = {
                  "bug-hunt": "/duel",
                  "code-survival": "/survival",
                  "debug-duel": "/duel",
                  "boss-fight": "/boss",
                  "co-op-rescue": "/coop",
                };
                window.location.href = map[selectedGateway.id];
              }
            }}
            style={{
              ...confirmButtonStyle,
              marginTop: 16,
              width: "100%",
              background: selectedGateway.accent,
              boxShadow: `0 0 24px ${selectedGateway.accent}45`,
            }}
          >
            LAUNCH {selectedGateway.name} →
          </button>
        </div>
      )}

      <div
        ref={dockRef}
        style={{
          position: "absolute",
          zIndex: 5,
          left: "50%",
          bottom: "clamp(18px, 4vh, 38px)",
          transform: "translateX(-50%)",
          width: "min(1240px, calc(100% - 44px))",
          opacity: 0,
          visibility: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: 8,
            overflowX: "auto",
            padding: "8px 2px 10px",
            scrollbarWidth: "thin",
            scrollbarColor: `${COLORS.raised} transparent`,
          }}
        >
          {GATEWAYS.map((gateway) => {
            const selected = selectedId === gateway.id;
            return (
              <button
                key={gateway.id}
                type="button"
                onClick={() => handleSelect(gateway.id)}
                aria-pressed={selected}
                style={{
                  flex: "1 0 174px",
                  minWidth: 154,
                  textAlign: "left",
                  padding: "13px 15px 14px",
                  borderRadius: 10,
                  border: `1px solid ${selected ? gateway.accent : "rgba(231,203,168,.19)"}`,
                  background: selected
                    ? "linear-gradient(145deg, rgba(71,43,65,.96), rgba(34,24,38,.94))"
                    : "linear-gradient(145deg, rgba(21,16,25,.87), rgba(37,27,42,.82))",
                  boxShadow: selected ? `0 0 24px ${gateway.accent}25, inset 0 0 0 1px ${gateway.accent}18` : "0 12px 34px rgba(0,0,0,.18)",
                  color: COLORS.ivory,
                  cursor: "pointer",
                  transition: "border-color .2s ease, background .2s ease, box-shadow .2s ease",
                  backdropFilter: "blur(13px)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <span style={{ color: gateway.accent, fontSize: 9, fontWeight: 850, letterSpacing: ".16em" }}>
                    {gateway.number}
                  </span>
                  <span style={{ width: 5, height: 5, borderRadius: 99, background: gateway.accent, boxShadow: `0 0 10px ${gateway.accent}` }} />
                </div>
                <div style={{ fontSize: 10, fontWeight: 850, letterSpacing: ".1em", whiteSpace: "nowrap" }}>
                  {gateway.name}
                </div>
                <div style={{ marginTop: 6, color: COLORS.mauve, fontSize: 8, letterSpacing: ".12em", whiteSpace: "nowrap" }}>
                  {gateway.short}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ position: "absolute", zIndex: 4, top: 24, right: 28, display: "flex", gap: 9, alignItems: "center" }}>
        {!isComplete ? (
          <button type="button" onClick={handleSkip} style={smallButtonStyle}>
            SKIP SEQUENCE ↗
          </button>
        ) : (
          <>
            <button type="button" onClick={handleReplay} style={smallButtonStyle}>
              REPLAY ↻
            </button>
            <span style={{ color: COLORS.coral, fontSize: 8, fontWeight: 800, letterSpacing: ".16em" }}>
              05 GATEWAYS ONLINE
            </span>
          </>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          zIndex: 4,
          right: 28,
          bottom: 18,
          color: "rgba(242,237,232,.55)",
          fontSize: 8,
          letterSpacing: ".18em",
          pointerEvents: "none",
        }}
      >
        <div ref={statusRef} style={{ marginBottom: 6, textAlign: "right", color: COLORS.coral }}>
          GATEWAYS STANDBY
        </div>
        SCENE 03 / THE FIVE GATEWAYS
      </div>

      <style jsx global>{`
        @keyframes zekkoPanelIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (max-width: 760px) {
          .unused { display: none; }
        }
      `}</style>
    </main>
  );
}

const smallButtonStyle: React.CSSProperties = {
  border: "1px solid rgba(231,203,168,.38)",
  background: "rgba(21,16,25,.68)",
  color: COLORS.ivory,
  borderRadius: 999,
  padding: "10px 15px",
  fontSize: 9,
  fontWeight: 700,
  letterSpacing: "0.15em",
  cursor: "pointer",
  backdropFilter: "blur(12px)",
};

const metaButtonStyle: React.CSSProperties = {
  border: "1px solid rgba(231,203,168,.2)",
  background: "rgba(21,16,25,.52)",
  color: COLORS.champagne,
  borderRadius: 999,
  padding: "9px 12px",
  fontSize: 8,
  fontWeight: 750,
  letterSpacing: ".13em",
  cursor: "pointer",
  backdropFilter: "blur(12px)",
};

const metaLabelStyle: React.CSSProperties = {
  border: "1px solid rgba(231,203,168,.15)",
  background: "rgba(21,16,25,.42)",
  color: "rgba(231,203,168,.72)",
  borderRadius: 999,
  padding: "9px 12px",
  fontSize: 8,
  fontWeight: 750,
  letterSpacing: ".13em",
  backdropFilter: "blur(12px)",
};

const confirmButtonStyle: React.CSSProperties = {
  border: "1px solid transparent",
  background: COLORS.coral,
  color: COLORS.shadow,
  borderRadius: 999,
  padding: "11px 15px",
  fontSize: 9,
  fontWeight: 850,
  letterSpacing: ".15em",
  cursor: "pointer",
};

useGLTF.preload(MODEL_URL);

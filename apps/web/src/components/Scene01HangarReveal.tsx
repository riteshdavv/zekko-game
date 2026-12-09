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

const PRESS_START_FONT = 'var(--font-press-start-2p), "Press Start 2P", monospace';

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";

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

type CameraDirectorProps = {
  replayKey: number;
  timelineRef: TimelineRef;
  curtainRef: React.RefObject<HTMLDivElement | null>;
  wordmarkRef: React.RefObject<HTMLDivElement | null>;
  taglineRef: React.RefObject<HTMLDivElement | null>;
  onComplete: () => void;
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

function Interceptor() {
  const { scene } = useGLTF(MODEL_URL);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if ((object as THREE.Mesh).isMesh) {
        const mesh = object as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  // The supplied GLB is approximately 13 x 3.5 x 13 units, nose along +Z.
  // Y=1.72 places its lowest geometry just above the docking platform.
  return <primitive object={model} position={[0, 1.72, 0]} />;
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

function CameraDirector({
  replayKey,
  timelineRef,
  curtainRef,
  wordmarkRef,
  taglineRef,
  onComplete,
}: CameraDirectorProps) {
  const { camera } = useThree();
  const lookTarget = useRef(new THREE.Vector3(0, 4, -2));

  useFrame(() => {
    camera.lookAt(lookTarget.current);
  });

  useEffect(() => {
    const startPos = new THREE.Vector3(0, 13.5, 44);
    const endPos = new THREE.Vector3(7.6, 5.4, 17.5);
    const startTarget = new THREE.Vector3(0, 4.2, -2);
    const endTarget = new THREE.Vector3(0, 1.45, 0.5);

    const progress = { value: 0 };
    camera.position.copy(startPos);
    lookTarget.current.copy(startTarget);
    camera.lookAt(lookTarget.current);

    const curtain = curtainRef.current;
    const wordmark = wordmarkRef.current;
    const tagline = taglineRef.current;

    if (curtain) gsap.set(curtain, { autoAlpha: 1 });
    if (wordmark) gsap.set(wordmark, { autoAlpha: 0, y: 22 });
    if (tagline) gsap.set(tagline, { autoAlpha: 0, y: 14 });

    const tl = gsap.timeline({
      onComplete,
    });
    timelineRef.current = tl;

    if (curtain) {
      tl.to(curtain, { autoAlpha: 0, duration: 0.65, ease: "power1.out" }, 0.05);
    }

    // Continuous zoom-in + monotonic rightward pan (zero spline overshoot / zero leftward drift)
    tl.to(
      progress,
      {
        value: 1,
        duration: 3.6,
        ease: "power2.inOut",
        onUpdate: () => {
          const t = progress.value;
          const xEase = Math.pow(t, 1.75);
          camera.position.set(
            THREE.MathUtils.lerp(startPos.x, endPos.x, xEase),
            THREE.MathUtils.lerp(startPos.y, endPos.y, t),
            THREE.MathUtils.lerp(startPos.z, endPos.z, t),
          );
          lookTarget.current.lerpVectors(startTarget, endTarget, t);
        },
      },
      0,
    );

    // Brand appears as the camera settles into the hero three-quarter angle.
    if (wordmark) {
      tl.to(wordmark, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, 2.8);
    }
    if (tagline) {
      tl.to(tagline, { autoAlpha: 1, y: 0, duration: 0.55, ease: "power3.out" }, 3.1);
    }

    // Hold the hero composition briefly before the scene is marked complete.
    tl.to({}, { duration: 0.4 }, 3.65);

    return () => {
      tl.kill();
      if (timelineRef.current === tl) timelineRef.current = null;
    };
  }, [camera, replayKey, timelineRef, curtainRef, wordmarkRef, taglineRef, onComplete]);

  return null;
}

export default function Scene01HangarReveal({
  onContinue,
}: {
  onContinue?: () => void;
}) {
  const [replayKey, setReplayKey] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const taglineRef = useRef<HTMLDivElement>(null);

  const handleComplete = useCallback(() => setIsComplete(true), []);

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
        minHeight: 560,
        overflow: "hidden",
        background: COLORS.shadow,
        color: COLORS.ivory,
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.6]}
        camera={{ position: [0, 19, 70], fov: 42, near: 0.1, far: 180 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
      >
        <color attach="background" args={[COLORS.midnight]} />
        <fog attach="fog" args={[COLORS.midnight, 43, 112]} />
        <HangarLighting />
        <SpaceBackdrop />
        <HangarArchitecture />
        <DockingPlatform />
        <AmbientMotion />
        <Suspense fallback={null}>
          <Interceptor />
          <CameraDirector
            replayKey={replayKey}
            timelineRef={timelineRef}
            curtainRef={curtainRef}
            wordmarkRef={wordmarkRef}
            taglineRef={taglineRef}
            onComplete={handleComplete}
          />
        </Suspense>
      </Canvas>

      {/* Opening fade is a DOM layer, independent of the 3D render. */}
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

      {/* Centered Game Opening Title Lockup */}
      <div
        ref={wordmarkRef}
        style={{
          position: "absolute",
          zIndex: 3,
          left: 0,
          right: 0,
          top: "12%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          padding: "0 24px",
          opacity: 0,
          visibility: "hidden",
          pointerEvents: "none",
        }}
      >

        <div
          style={{
            fontFamily: PRESS_START_FONT,
            fontSize: "clamp(48px, 8.5vw, 96px)",
            fontWeight: 400,
            letterSpacing: "0.14em",
            lineHeight: 1.05,
            color: COLORS.ivory,
            textShadow: `0 7px 0 ${COLORS.aubergine}, 0 12px 30px rgba(11,8,13,0.95), 0 0 48px rgba(255,107,103,0.5)`,
          }}
        >
          ZEKKO
        </div>

        <div
          style={{
            fontFamily: PRESS_START_FONT,
            marginTop: 18,
            fontSize: "clamp(10px, 1.15vw, 15px)",
            fontWeight: 400,
            letterSpacing: "0.26em",
            color: COLORS.champagne,
            textShadow: "0 2px 14px rgba(11,8,13,0.95)",
          }}
        >
          DEBUG · DUEL · DOMINATE
        </div>
      </div>

      {/* Centered Game Start Menu at 50% vertical center */}
      <div
        style={{
          position: "absolute",
          zIndex: 4,
          left: 0,
          right: 0,
          top: "65%",
          transform: "translateY(-50%)",
          padding: "0 24px",
        }}
      >
        <div
          ref={taglineRef}
          style={{
            opacity: 0,
            visibility: "hidden",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14, alignItems: "center" }}>
            {onContinue ? (
              <button
                type="button"
                onClick={onContinue}
                style={{
                  ...primaryButtonStyle,
                  padding: "14px 28px",
                  fontSize: 11,
                  letterSpacing: "0.22em",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 0 32px rgba(255,107,103,0.45)",
                }}
              >
                AWAKEN SHIP →
              </button>
            ) : (
              <a
                href="/hangar"
                style={{
                  ...primaryButtonStyle,
                  padding: "14px 28px",
                  fontSize: 11,
                  letterSpacing: "0.22em",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  boxShadow: "0 0 32px rgba(255,107,103,0.45)",
                }}
              >
                ENTER HANGAR →
              </a>
            )}
            <a
              href="/campaign"
              style={{
                ...smallButtonStyle,
                padding: "13px 24px",
                fontSize: 11,
                letterSpacing: "0.2em",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              GALAXY MAP
            </a>
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          zIndex: 4,
          top: 24,
          right: 28,
          display: "flex",
          gap: 10,
          alignItems: "center",
        }}
      >
        {!isComplete ? (
          <button type="button" onClick={handleSkip} style={smallButtonStyle}>
            SKIP INTRO ↗
          </button>
        ) : (
          <>
            <button type="button" onClick={handleReplay} style={smallButtonStyle}>
              REPLAY ↻
            </button>
            {onContinue && (
              <button type="button" onClick={onContinue} style={primaryButtonStyle}>
                CONTINUE →
              </button>
            )}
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

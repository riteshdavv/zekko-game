"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Bounds,
  Html,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";

const MODEL_URL = "/models/zekko-interceptor-v0.1.glb";

function InterceptorModel() {
  const { scene } = useGLTF(MODEL_URL);

  return <primitive object={scene} dispose={null} />;
}

useGLTF.preload(MODEL_URL);

export default function InterceptorCanvas() {
  return (
    <Canvas
      camera={{
        position: [0, 2.5, 8],
        fov: 42,
        near: 0.1,
        far: 100,
      }}
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
      }}
      fallback={
        <div className="p-8 text-[#F2EDE8]">
          3D rendering is unavailable in this browser.
        </div>
      }
    >
      <color attach="background" args={["#151019"]} />

      {/* Ambient environment lighting */}
      <ambientLight intensity={0.9} />

      <hemisphereLight
        args={["#E7CBA8", "#302333", 1.2]}
      />

      {/* Main studio light */}
      <directionalLight
        position={[6, 8, 6]}
        intensity={2.8}
        color="#F2EDE8"
      />

      {/* Electric coral rim light */}
      <pointLight
        position={[-5, 2, 0]}
        intensity={28}
        color="#FF6B67"
        distance={18}
      />

      {/* Champagne highlight */}
      <pointLight
        position={[4, 1, -4]}
        intensity={18}
        color="#E7CBA8"
        distance={20}
      />

      <Suspense
        fallback={
          <Html center>
            <div className="whitespace-nowrap rounded-lg bg-[#302333] px-5 py-3 text-sm text-[#F2EDE8]">
              Loading Zekko Interceptor...
            </div>
          </Html>
        }
      >
        {/* Automatically frame the imported model */}
        <Bounds fit clip observe margin={1.35}>
          <InterceptorModel />
        </Bounds>
      </Suspense>

      {/* Mouse rotation, zoom and automatic rotation */}
      <OrbitControls
        makeDefault
        autoRotate
        autoRotateSpeed={0.45}
        enablePan={false}
        minDistance={3.5}
        maxDistance={16}
      />
    </Canvas>
  );
}

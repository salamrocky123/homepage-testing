"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import {
  ChromaticAberration,
  EffectComposer,
  Bloom,
} from "@react-three/postprocessing";
import {
  ACESFilmicToneMapping,
  HalfFloatType,
  MathUtils,
  Vector2,
} from "three";
import CameraRig from "./CameraRig";
import Prism from "./scenes/Prism";
import Floor from "./scenes/Floor";
import { TIER, useStore } from "@/lib/store";

function Effects() {
  const reduced = useStore((s) => s.reducedMotion);
  const caOffset = useMemo(() => new Vector2(0.0003, 0.0002), []);
  const vel = useRef(0);

  useFrame((_, dt) => {
    const st = useStore.getState();
    vel.current = MathUtils.damp(
      vel.current,
      Math.min(Math.abs(st.velocity) * 0.015, 1),
      4,
      dt
    );
    const k = 0.0003 + vel.current * 0.0008;
    caOffset.set(k, k * 0.7);
  });

  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      {!reduced && (
        <ChromaticAberration
          offset={caOffset}
          radialModulation
          modulationOffset={0.3}
        />
      )}
      <Bloom
        intensity={0.4}
        luminanceThreshold={0.85}
        luminanceSmoothing={0.3}
        mipmapBlur
      />
    </EffectComposer>
  );
}

export default function Experience() {
  const maxDpr = TIER === "high" ? 2 : TIER === "medium" ? 1.5 : 1.25;
  const [dpr, setDpr] = useState(Math.min(1.5, maxDpr));

  return (
    <Canvas
      dpr={dpr}
      gl={{
        antialias: false,
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 42, near: 0.1, far: 100, position: [0, 0.5, 6] }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.1;
      }}
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(maxDpr, +(d + 0.25).toFixed(2)))}
      >
        <Suspense fallback={null}>
          <color attach="background" args={["#FAFAF7"]} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[5, 8, 3]} intensity={1.2} />
          <directionalLight position={[-3, 4, -2]} intensity={0.4} color="#E8E0D0" />
          <CameraRig />
          <Prism />
          <Floor />
          <Effects />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}

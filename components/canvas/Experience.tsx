"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import {
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Noise,
} from "@react-three/postprocessing";
import {
  ACESFilmicToneMapping,
  HalfFloatType,
  MathUtils,
  Vector2,
} from "three";
import CameraRig from "./CameraRig";
import Membrane from "./scenes/Membrane";
import Core from "./scenes/Core";
import Organs from "./scenes/Organs";
import NervousSignal from "./scenes/NervousSignal";
import { GlyphField, PaperFloor, Roller } from "./scenes/stage";
import { COUNTS, TIER, frame, useStore } from "@/lib/store";

/* Post-processing restrained for a flat print look: paper grain only,
 * velocity-scaled prismatic fringe, gentle DOF. No bloom, no vignette. */
function Effects() {
  const reduced = useStore((s) => s.reducedMotion);
  const caOffset = useMemo(() => new Vector2(0.00035, 0.00025), []);
  const vel = useRef(0);

  useFrame((_, dt) => {
    const st = useStore.getState();
    vel.current = MathUtils.damp(
      vel.current,
      Math.min(Math.abs(st.velocity) * 0.02, 1),
      4,
      dt
    );
    const k = 0.00035 + vel.current * 0.001;
    caOffset.set(k, k * 0.7);
  });

  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      {!reduced && <DepthOfField target={frame.target} focalLength={0.055} bokehScale={2} />}
      {!reduced && <ChromaticAberration offset={caOffset} radialModulation modulationOffset={0.4} />}
      <Noise opacity={0.045} />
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
      camera={{ fov: 44, near: 0.1, far: 1200, position: [0, 8, 26] }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(maxDpr, +(d + 0.25).toFixed(2)))}
      >
        <Suspense fallback={null}>
          {/* The paper void */}
          <color attach="background" args={["#FAF7F0"]} />
          <fogExp2 attach="fog" args={["#FAF7F0", 0.0038]} />
          <ambientLight intensity={0.95} color="#FFFDF8" />
          <directionalLight position={[-30, 50, -30]} intensity={1.1} color="#FFFDF8" />
          <directionalLight position={[30, 25, 40]} intensity={0.35} color="#F2F6FF" />

          <PaperFloor />
          <Roller />
          <GlyphField count={COUNTS[TIER].glyphs} />

          <CameraRig />
          <Membrane />
          <Core />
          <Organs />
          <NervousSignal />
          <Effects />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}

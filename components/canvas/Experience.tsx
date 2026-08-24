"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Noise,
  Vignette,
} from "@react-three/postprocessing";
import { ACESFilmicToneMapping, HalfFloatType, MathUtils, Vector2 } from "three";
import CameraRig from "./CameraRig";
import Cosmos from "./scenes/Cosmos";
import Works from "./scenes/Works";
import Forge from "./scenes/Forge";
import Finale from "./scenes/Finale";
import { TIER, frame, useStore } from "@/lib/store";

/**
 * Post-processing stack.
 * - HalfFloat framebuffer → HDR bloom without clipping.
 * - DOF tracks frame.target (written by CameraRig) so focus always sits
 *   exactly on the narrative subject.
 * - Chromatic aberration scales with scroll velocity (+ hyperdrive spike).
 */
function Effects() {
  const reduced = useStore((s) => s.reducedMotion);
  const caOffset = useMemo(() => new Vector2(0.00045, 0.0003), []);
  const vel = useRef(0);
  const hd = useRef(0);

  useFrame((_, dt) => {
    const st = useStore.getState();
    vel.current = MathUtils.damp(
      vel.current,
      Math.min(Math.abs(st.velocity) * 0.02, 1),
      4,
      dt
    );
    const hyper = st.hyperdriveUntil > performance.now() ? 1 : 0;
    hd.current = MathUtils.damp(hd.current, hyper, 6, dt);
    const k = 0.00045 + vel.current * 0.0009 + hd.current * 0.004;
    caOffset.set(k, k * 0.7);
  });

  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <Bloom mipmapBlur intensity={1.0} luminanceThreshold={0.5} luminanceSmoothing={0.15} radius={0.75} />
      {!reduced && <DepthOfField target={frame.target} focalLength={0.04} bokehScale={2.4} />}
      {!reduced && (
        <ChromaticAberration offset={caOffset} radialModulation modulationOffset={0.4} />
      )}
      <Noise opacity={0.05} />
      <Vignette offset={0.22} darkness={0.72} />
    </EffectComposer>
  );
}

export default function Experience() {
  // Adaptive resolution ceiling per device tier; PerformanceMonitor nudges it.
  const maxDpr = TIER === "high" ? 2 : TIER === "medium" ? 1.5 : 1.25;
  const [dpr, setDpr] = useState(Math.min(1.5, maxDpr));

  return (
    <Canvas
      dpr={dpr}
      gl={{
        antialias: false, // post chain handles edges; saves a full MSAA buffer
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
      }}
      camera={{ fov: 42, near: 0.1, far: 700, position: [0, 0.6, 30] }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(maxDpr, +(d + 0.25).toFixed(2)))}
      >
        <Suspense fallback={null}>
          {/* Atmosphere */}
          <color attach="background" args={["#050508"]} />
          <fogExp2 attach="fog" args={["#050508", 0.0062]} />

          {/* Base lighting */}
          <ambientLight intensity={0.18} />
          <directionalLight position={[6, 10, 8]} intensity={1.1} color="#ffdfae" />
          <directionalLight position={[-8, 5, -6]} intensity={0.45} color="#7fd4ff" />

          {/* Procedural environment map — studio reflections with ZERO download.
              Rendered once to a cubemap at mount (frames={1}). */}
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.2} color="#ffe6c4" position={[0, 6, 9]} scale={[10, 4, 1]} />
            <Lightformer form="rect" intensity={1.3} color="#8fd8ff" rotation-y={Math.PI / 2} position={[-9, 3, -4]} scale={[8, 3, 1]} />
            <Lightformer form="circle" intensity={1.8} color="#ffffff" position={[4, 8, -6]} scale={4} />
          </Environment>

          <CameraRig />
          <Cosmos />
          <Works />
          <Forge />
          <Finale />
          <Effects />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}

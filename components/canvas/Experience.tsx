"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  Noise,
} from "@react-three/postprocessing";
import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  HalfFloatType,
  MathUtils,
  Vector2,
  Vector3,
} from "three";
import CameraRig from "./CameraRig";
import Membrane from "./scenes/Membrane";
import Core from "./scenes/Core";
import Organs from "./scenes/Organs";
import NervousSignal from "./scenes/NervousSignal";
import { Clouds, ToyMountains } from "./scenes/stage";
import { COUNTS, TIER, frame, useStore } from "@/lib/store";
import {
  GROUND_FRAG,
  GROUND_VERT,
  SKY_FRAG,
  SKY_VERT,
  SPRINKLE_FRAG,
  SPRINKLE_VERT,
} from "./glsl";

/* The daylight sky dome with its hand-drawn sun. */
function SkyDome() {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new Color("#8CCBFF") },
      uHorizon: { value: new Color("#FFF3DC") },
      uSunCol: { value: new Color("#FFE9A8") },
      uSunDir: { value: new Vector3(-0.42, 0.5, -0.8) },
      uTime: { value: 0 },
    }),
    []
  );
  useFrame((st) => (uniforms.uTime.value = st.clock.elapsedTime));
  return (
    <mesh frustumCulled={false} renderOrder={-100}>
      <sphereGeometry args={[560, 32, 18]} />
      <shaderMaterial
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

/* Cream terrazzo studio floor running the length of the corridor. */
function Floor() {
  const uniforms = useMemo(
    () => ({
      uBase: { value: new Color("#FFF7EC") },
      uAlt: { value: new Color("#FBEEDB") },
      uLine: { value: new Color("#2B1B3D") },
      uHorizon: { value: new Color("#FFF3DC") },
      uDotA: { value: new Color("#FF6B6B") },
      uDotB: { value: new Color("#FFD93D") },
      uDotC: { value: new Color("#6BCB77") },
      uDotD: { value: new Color("#4D96FF") },
    }),
    []
  );
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position={[0, 0, -300]}
      frustumCulled={false}
      renderOrder={-90}
    >
      <planeGeometry args={[1500, 1500]} />
      <shaderMaterial
        vertexShader={GROUND_VERT}
        fragmentShader={GROUND_FRAG}
        uniforms={uniforms}
      />
    </mesh>
  );
}

/* Wind-drifting candy sprinkles — the new "starfield". */
function Sprinkles() {
  const count = COUNTS[TIER].sprinkles;
  const { positions, scales, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 260;
      positions[i * 3 + 1] = Math.random() * 70;
      positions[i * 3 + 2] = 60 - Math.random() * 780;
      scales[i] = 0.5 + Math.random();
      seeds[i] = Math.random();
    }
    return { positions, scales, seeds };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: TIER === "low" ? 2.1 : 2.4 },
      uHeight: { value: 70 },
      uOpacity: { value: 0.9 },
    }),
    []
  );
  useFrame((st) => (uniforms.uTime.value = st.clock.elapsedTime));

  return (
    <points frustumCulled={false} renderOrder={-50}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={SPRINKLE_VERT}
        fragmentShader={SPRINKLE_FRAG}
        transparent
        depthWrite={false}
      />
    </points>
  );
}

/* Post-processing retuned for a bright world: warm bloom on highlights,
 * no vignette darkness, velocity-scaled prismatic fringe. */
function Effects() {
  const reduced = useStore((s) => s.reducedMotion);
  const caOffset = useMemo(() => new Vector2(0.0004, 0.00028), []);
  const vel = useRef(0);

  useFrame((_, dt) => {
    const st = useStore.getState();
    vel.current = MathUtils.damp(
      vel.current,
      Math.min(Math.abs(st.velocity) * 0.02, 1),
      4,
      dt
    );
    const k = 0.0004 + vel.current * 0.0011;
    caOffset.set(k, k * 0.7);
  });

  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType}>
      <Bloom
        mipmapBlur
        intensity={0.5}
        luminanceThreshold={0.78}
        luminanceSmoothing={0.22}
        radius={0.7}
      />
      {!reduced && <DepthOfField target={frame.target} focalLength={0.045} bokehScale={2.4} />}
      {!reduced && <ChromaticAberration offset={caOffset} radialModulation modulationOffset={0.4} />}
      <Noise opacity={0.03} />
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
      camera={{ fov: 45, near: 0.1, far: 1200, position: [0, 6, 30] }}
      onCreated={({ gl }) => {
        gl.toneMapping = ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(1, +(d - 0.25).toFixed(2)))}
        onIncline={() => setDpr((d) => Math.min(maxDpr, +(d + 0.25).toFixed(2)))}
      >
        <Suspense fallback={null}>
          {/* Daylight soundstage */}
          <color attach="background" args={["#FFF3DC"]} />
          <fogExp2 attach="fog" args={["#FFF0D6", 0.0034]} />
          <hemisphereLight args={["#BFE3FF", "#FFE7C4", 0.85]} />
          <ambientLight intensity={0.22} color="#FFF6E8" />
          <directionalLight position={[-40, 60, -50]} intensity={1.5} color="#FFF4DE" />
          <directionalLight position={[35, 25, 40]} intensity={0.45} color="#FFDCE8" />

          <SkyDome />
          <Floor />
          <ToyMountains />
          <Clouds />
          <Sprinkles />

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


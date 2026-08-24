"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  EdgesGeometry,
  Group,
  Mesh,
  Points,
  ShaderMaterial,
} from "three";
import { COUNTS, POS, TIER, localT, smoothstep, useStore } from "@/lib/store";
import {
  DUST_FRAG,
  DUST_VERT,
  GLASS_FRAG,
  MONO_VERT,
  NOISE3,
  STAR_FRAG,
  STAR_VERT,
} from "../glsl";

/* ------------------------------------------------------------------ */
/* Ambient starfield — a huge shell that survives the entire journey    */
/* and sells parallax depth between chapters.                          */
/* ------------------------------------------------------------------ */
function Stars() {
  const count = COUNTS[TIER].stars;
  const { positions, scales, seeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // Shell distribution 240–340 units out — beyond every island.
      const r = 240 + Math.random() * 100;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = r * Math.cos(ph) * 0.6; // flatten slightly
      positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      scales[i] = 0.5 + Math.random();
      seeds[i] = Math.random();
    }
    return { positions, scales, seeds };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: TIER === "low" ? 2.4 : 1.7 },
    }),
    [],
  );
  useFrame((st) => (uniforms.uTime.value = st.clock.elapsedTime));

  return (
    <points frustumCulled={false} renderOrder={-10}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={STAR_VERT}
        fragmentShader={STAR_FRAG}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Dust — THE hero moment. 24k particles drift as pure noise through the
 * Void; during Genesis they morph onto the monolith's surface grid
 * ("order emerges from noise"), then burst radially and dissolve.
 * Both position sets are uploaded once; the GPU mixes per frame.       */
/* ------------------------------------------------------------------ */
function Dust() {
  const count = COUNTS[TIER].dust;
  const ref = useRef<Points>(null!);

  const { positions, targets, seeds, scales } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const targets = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const scales = new Float32Array(count);
    // Monolith half-extents for target sampling.
    const hx = 1.7,
      hy = 4.2,
      hz = 1.7;
    for (let i = 0; i < count; i++) {
      // Scatter: soft sphere around the void origin.
      const r = 34 * Math.cbrt(Math.random());
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
      positions[i * 3 + 1] = r * Math.cos(ph);
      positions[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);

      // Target: random point on the monolith box surface (+ tiny jitter).
      const face = Math.floor(Math.random() * 6);
      const u = Math.random() * 2 - 1;
      const v = Math.random() * 2 - 1;
      let x = 0,
        y = 0,
        z = 0;
      switch (face) {
        case 0:
          x = hx;
          y = u * hy;
          z = v * hz;
          break;
        case 1:
          x = -hx;
          y = u * hy;
          z = v * hz;
          break;
        case 2:
          y = hy;
          x = u * hx;
          z = v * hz;
          break;
        case 3:
          y = -hy;
          x = u * hx;
          z = v * hz;
          break;
        case 4:
          z = hz;
          x = u * hx;
          y = u * hy;
          break;
        default:
          z = -hz;
          x = u * hx;
          y = v * hy;
      }
      targets[i * 3] = POS.mono.x + x + (Math.random() - 0.5) * 0.12;
      targets[i * 3 + 1] = POS.mono.y + y + (Math.random() - 0.5) * 0.12;
      targets[i * 3 + 2] = POS.mono.z + z + (Math.random() - 0.5) * 0.12;

      seeds[i] = Math.random();
      scales[i] = 0.4 + Math.random() * 1.2;
    }
    return { positions, targets, seeds, scales };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uBurst: { value: 0 },
      uOpacity: { value: 1 },
      uSize: { value: TIER === "high" ? 2.1 : TIER === "medium" ? 2.6 : 3.2 },
      uCenter: { value: POS.mono.clone() },
    }),
    [],
  );

  useFrame((st) => {
    const s = useStore.getState();
    const p = s.progress;
    const R = s.ranges;
    const g = R.genesis ?? [0.16, 0.31];
    const p1 = R.p1 ?? [0.31, 0.43];
    const lt = localT(p, g as [number, number]);

    uniforms.uTime.value = st.clock.elapsedTime;
    uniforms.uMorph.value = smoothstep(0, 0.55, lt); // converge early in Genesis
    uniforms.uBurst.value = smoothstep(0.82, 1, lt); // explode at the end
    uniforms.uOpacity.value = 1 - smoothstep(g[1] - 0.01, p1[0] + 0.02, p); // dissolve into the flight
    ref.current.visible = uniforms.uOpacity.value > 0.003;
  });

  return (
    <points ref={ref} frustumCulled={false} renderOrder={10}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aTarget" args={[targets, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
        <bufferAttribute attach="attributes-aScale" args={[scales, 1]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={DUST_VERT}
        fragmentShader={DUST_FRAG}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* Monolith — the developer's core. Custom fresnel-glass shader with
 * internal energy bands, additive edge wireframe, orbiting base ring.  */
/* ------------------------------------------------------------------ */
function Monolith() {
  const group = useRef<Group>(null!);
  const mesh = useRef<Mesh>(null!);
  const ring = useRef<Mesh>(null!);
  const edgesMat = useRef<ShaderMaterial | null>(null);

  const boxGeo = useMemo(() => new BoxGeometry(3.2, 8, 3.2), []);
  const edgesGeo = useMemo(() => new EdgesGeometry(boxGeo), [boxGeo]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uBandScale: { value: 0.5 },
      uBase: { value: [0.027, 0.027, 0.05] },
      uAccent: { value: [0.95, 0.72, 0.38] },
    }),
    [],
  );

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    const s = useStore.getState();
    const p = s.progress;
    const R = s.ranges;
    const h = R.hero ?? [0, 0.16];
    const g = R.genesis ?? [0.16, 0.31];
    const p1 = R.p1 ?? [0.31, 0.43];
    const seg = (r: [number, number], k: number) => r[0] + (r[1] - r[0]) * k;

    // Foreshadow during late hero → fully lit mid-genesis → gone after Aurora.
    let o = smoothstep(seg(h, 0.55), seg(g, 0.18), p);
    o *= 1 - smoothstep(seg(p1, 0.15), seg(p1, 0.5), p);
    uniforms.uOpacity.value = o;
    uniforms.uTime.value = t;
    if (edgesMat.current)
      edgesMat.current.opacity = o * (0.35 + 0.2 * Math.sin(t * 2));

    group.current.visible = o > 0.002;
    // Local bob — the mesh lives inside a subgroup already placed at POS.mono.
    mesh.current.position.y = Math.sin(t * 0.5) * 0.18;
    mesh.current.rotation.y = t * 0.1;
    if (ring.current) ring.current.rotation.z = t * 0.4;
  });

  return (
    <group ref={group} position={POS.mono.toArray()}>
      {/* Sub-group so the bob stays local while everything shares POS.mono */}
      <group>
        <mesh ref={mesh} geometry={boxGeo}>
          <shaderMaterial
            uniforms={uniforms}
            vertexShader={MONO_VERT}
            fragmentShader={GLASS_FRAG}
            transparent
          />
        </mesh>
        <lineSegments geometry={edgesGeo} renderOrder={11}>
          <lineBasicMaterial
            ref={(m) => {
              edgesMat.current = m as unknown as ShaderMaterial;
            }}
            color="#d8b26a"
            transparent
            opacity={0.4}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>
      </group>
      <mesh ref={ring} rotation={[Math.PI / 2, 0, 0]} position={[0, -4.1, 0]}>
        <torusGeometry args={[3.6, 0.015, 8, 128]} />
        <meshBasicMaterial
          color="#7fd4ff"
          toneMapped={false}
          transparent
          opacity={0.5}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight
        color="#d8b26a"
        intensity={9}
        distance={22}
        decay={2}
        position={[0, 1, 0]}
      />
    </group>
  );
}

export default function Cosmos() {
  return (
    <group>
      <Stars />
      <Dust />
      <Monolith />
    </group>
  );
}

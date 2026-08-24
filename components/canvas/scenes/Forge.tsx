"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Group, Points } from "three";
import { COUNTS, POS, TIER, localT, smoothstep, useStore } from "@/lib/store";
import {
  EDGE_FRAG,
  NODE_FRAG,
  NODE_VERT,
  RAIN_FRAG,
  RAIN_VERT,
  VERT_PASS_T,
} from "../glsl";

/* ------------------------------------------------------------------ */
/* CodeRain → TorusKnot.
 * Falling columns are computed analytically in the vertex shader
 * (mod on time) so 850 instances cost zero CPU per frame. Each instance
 * also carries a precomputed target on a (2,3) torus knot; uMorph blends
 * scatter → structure as the chapter progresses.                       */
/* ------------------------------------------------------------------ */
function CodeRain() {
  const count = COUNTS[TIER].rain;
  const pts = useRef<Points>(null!);

  const { zeros, aX, aZ, aPhase, aSpeed, aScale, aSeed, aTarget } = useMemo(() => {
    const zeros = new Float32Array(count * 3); // position attr only feeds draw count
    const aX = new Float32Array(count);
    const aZ = new Float32Array(count);
    const aPhase = new Float32Array(count);
    const aSpeed = new Float32Array(count);
    const aScale = new Float32Array(count);
    const aSeed = new Float32Array(count);
    const aTarget = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      aX[i] = (Math.random() * 2 - 1) * 13;
      aZ[i] = (Math.random() * 2 - 1) * 6;
      aPhase[i] = Math.random() * 30;
      aSpeed[i] = 2 + Math.random() * 3;
      aScale[i] = 0.6 + Math.random() * 0.9;
      aSeed[i] = Math.random();
      // Torus knot P(2,3), scaled to ~3.4 radius, centered at forge height.
      const t = (i / count) * Math.PI * 2;
      const r = 1.15;
      aTarget[i * 3] = r * (2 + Math.cos(3 * t)) * Math.cos(2 * t) * 0.9;
      aTarget[i * 3 + 1] = 1.4 + r * (2 + Math.cos(3 * t)) * Math.sin(2 * t) * 0.9;
      aTarget[i * 3 + 2] = r * Math.sin(3 * t) * 0.9;
    }
    return { zeros, aX, aZ, aPhase, aSpeed, aScale, aSeed, aTarget };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uOpacity: { value: 0 },
      uSize: { value: TIER === "high" ? 1.5 : TIER === "medium" ? 1.8 : 2.2 },
    }),
    []
  );

  useFrame((st) => {
    const s = useStore.getState();
    const R = s.ranges;
    const sk = R.skills ?? [0.68, 0.86];
    const fi = R.finale ?? [0.86, 1];
    const lt = localT(s.progress, sk as [number, number]);

    uniforms.uTime.value = st.clock.elapsedTime;
    uniforms.uMorph.value = smoothstep(0, 0.38, lt);       // rain → knot early
    uniforms.uOpacity.value =
      smoothstep(sk[0], sk[0] + 0.03, s.progress) *
      (1 - smoothstep(sk[1] - 0.02, fi[0] + 0.01, s.progress));
    pts.current.visible = uniforms.uOpacity.value > 0.003;
  });

  return (
    <points ref={pts} frustumCulled={false} renderOrder={10}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[zeros, 3]} />
        <bufferAttribute attach="attributes-aX" args={[aX, 1]} />
        <bufferAttribute attach="attributes-aZ" args={[aZ, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[aPhase, 1]} />
        <bufferAttribute attach="attributes-aSpeed" args={[aSpeed, 1]} />
        <bufferAttribute attach="attributes-aScale" args={[aScale, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[aSeed, 1]} />
        <bufferAttribute attach="attributes-aTarget" args={[aTarget, 3]} />
      </bufferGeometry>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={RAIN_VERT}
        fragmentShader={RAIN_FRAG}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/* NeuralWeb — nodes on three fibonacci shells; each node links to its
 * two nearest neighbors. Gaussian pulses travel every edge/node with a
 * per-element phase offset → coordinated "thinking" flicker.           */
/* ------------------------------------------------------------------ */
function NeuralWeb() {
  const n = COUNTS[TIER].nodes;
  const grp = useRef<Group>(null!);

  const { nodePos, nodeT, nodeScale, edgePos, edgeT } = useMemo(() => {
    // Fibonacci sphere directions × three shell radii.
    const shells = [2.6, 4.2, 5.8];
    const pos: number[] = [];
    const pts: [number, number, number][] = [];
    const GA = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const shell = shells[Math.min(2, Math.floor((i / n) * 3))];
      const y = 1 - (i / (n - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = GA * i;
      const x = Math.cos(th) * rad;
      const z = Math.sin(th) * rad;
      pts.push([x * shell, y * shell, z * shell]);
      pos.push(x * shell, y * shell, z * shell);
    }
    const nodeT = new Float32Array(n);
    const nodeScale = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      nodeT[i] = Math.random();
      nodeScale[i] = 0.7 + Math.random() * 0.8;
    }
    // Edges: 2 nearest neighbors per node (O(n²), n ≤ 150 → trivial).
    const edgePos: number[] = [];
    const edgeT: number[] = [];
    for (let i = 0; i < n; i++) {
      const d: { j: number; dist: number }[] = [];
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const dx = pts[i][0] - pts[j][0];
        const dy = pts[i][1] - pts[j][1];
        const dz = pts[i][2] - pts[j][2];
        d.push({ j, dist: dx * dx + dy * dy + dz * dz });
      }
      d.sort((a, b) => a.dist - b.dist);
      for (let k = 0; k < 2; k++) {
        const j = d[k].j;
        edgePos.push(...pts[i], ...pts[j]);
        const t = Math.random();
        edgeT.push(t, Math.min(1, t + 0.02)); // slight offset → directional flow
      }
    }
    return {
      nodePos: new Float32Array(pos),
      nodeT,
      nodeScale,
      edgePos: new Float32Array(edgePos),
      edgeT: new Float32Array(edgeT),
    };
  }, [n]);

  const nodeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uSize: { value: TIER === "high" ? 2.0 : 2.4 },
      uColor: { value: [1.0, 0.78, 0.45] },
    }),
    []
  );
  const edgeUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uColor: { value: [0.5, 0.83, 1.0] },
    }),
    []
  );

  useFrame((st) => {
    const s = useStore.getState();
    const R = s.ranges;
    const sk = R.skills ?? [0.68, 0.86];
    const fi = R.finale ?? [0.86, 1];
    const lt = localT(s.progress, sk as [number, number]);
    const o =
      smoothstep(sk[0], sk[0] + 0.03, s.progress) *
      (1 - smoothstep(sk[1] - 0.02, fi[0] + 0.01, s.progress)) *
      smoothstep(0.45, 0.62, lt); // web fades in during the second half
    nodeUniforms.uTime.value = st.clock.elapsedTime;
    edgeUniforms.uTime.value = st.clock.elapsedTime;
    nodeUniforms.uOpacity.value = o;
    edgeUniforms.uOpacity.value = o * 0.85;
    grp.current.visible = o > 0.003;
    grp.current.rotation.y = -st.clock.elapsedTime * 0.07;
  });

  return (
    <group ref={grp} visible={false}>
      <lineSegments frustumCulled={false} renderOrder={9}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[edgePos, 3]} />
          <bufferAttribute attach="attributes-aT" args={[edgeT, 1]} />
        </bufferGeometry>
        <shaderMaterial
          uniforms={edgeUniforms}
          vertexShader={VERT_PASS_T}
          fragmentShader={EDGE_FRAG}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </lineSegments>
      <points frustumCulled={false} renderOrder={10}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nodePos, 3]} />
          <bufferAttribute attach="attributes-aT" args={[nodeT, 1]} />
          <bufferAttribute attach="attributes-aScale" args={[nodeScale, 1]} />
        </bufferGeometry>
        <shaderMaterial
          uniforms={nodeUniforms}
          vertexShader={NODE_VERT}
          fragmentShader={NODE_FRAG}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}

export default function Forge() {
  return (
    <group rotation-y={0}>
      {/* Slow group rotation makes both systems feel like one organism. */}
      <ForgeSpin />
    </group>
  );
}

function ForgeSpin() {
  const g = useRef<Group>(null!);
  useFrame((st) => {
    g.current.rotation.y = st.clock.elapsedTime * 0.05;
  });
  return (
    <group ref={g} position={POS.forge.toArray()}>
      <CodeRain />
      <NeuralWeb />
    </group>
  );
}

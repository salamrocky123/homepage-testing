"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, DataTexture, InstancedMesh, MathUtils, Mesh } from "three";
import { COUNTS, PALETTE, TIER, clamp01, localT, useStore } from "@/lib/store";
import { buildMorphTexture, makeFormations } from "./formations";
import { CUBE_FRAG, CUBE_VERT } from "@/components/canvas/glsl";

const ORDER = ["membrane", "core", "o1", "o2", "o3", "o4", "nervous", "signal"];

/**
 * THE MONOLITH.
 * ~24k ink cubes in a paper void. The camera never travels; the
 * monolith itself becomes eight things: the name, a working gear,
 * four edition numerals, a mind, and FIN.
 */
export default function Monolith() {
  const n = COUNTS[TIER].cubes;
  const mesh = useRef<InstancedMesh>(null!);
  const shadow = useRef<Mesh>(null!);

  const morphTex: DataTexture = useMemo(() => {
    const fs = makeFormations(n);
    return buildMorphTexture(fs);
  }, [n]);

  const { ids, seeds, tints, sizes, rots } = useMemo(() => {
    const ids = new Float32Array(n);
    const seeds = new Float32Array(n);
    const tints = new Float32Array(n);
    const sizes = new Float32Array(n);
    const rots = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      ids[i] = i;
      seeds[i] = Math.random();
      const cr = Math.random();
      tints[i] = cr < 0.93 ? 0 : cr < 0.98 ? 1 : 2;
      sizes[i] = 0.17 + Math.random() * 0.24;
      rots[i * 3] = Math.random() * Math.PI;
      rots[i * 3 + 1] = Math.random() * Math.PI;
      rots[i * 3 + 2] = Math.random() * Math.PI;
    }
    return { ids, seeds, tints, sizes, rots };
  }, [n]);

  const uniforms = useMemo(
    () => ({
      uMap: { value: morphTex },
      uTime: { value: 0 },
      uFrom: { value: 0 },
      uTo: { value: 1 },
      uBlend: { value: 0 },
      uTexRows: { value: 18 },
      uInk: { value: new Color(PALETTE.ink) },
      uVerm: { value: new Color(PALETTE.vermilion) },
      uCob: { value: new Color(PALETTE.cobalt) },
    }),
    [morphTex]
  );

  const cur = useRef({ from: 0, to: 1, blend: 0 });

  useFrame((st, dt) => {
    const s = useStore.getState();
    uniforms.uTime.value = st.clock.elapsedTime;

    // Which life is the monolith living right now?
    let idx = 0;
    for (let i = 0; i < ORDER.length; i++) {
      const r = s.ranges[ORDER[i]];
      if (r && s.progress >= r[0]) idx = i;
    }
    const r = s.ranges[ORDER[idx]] ?? [0, 1];
    const t = localT(s.progress, r as [number, number]);
    // Hold the formation, then morph to the next in the last 35%.
    const blend = clamp01((t - 0.65) / 0.35);

    cur.current.from = idx;
    cur.current.to = idx + 1;
    cur.current.blend = MathUtils.damp(cur.current.blend, blend, 7, dt);

    uniforms.uFrom.value = cur.current.from;
    uniforms.uTo.value = cur.current.to;
    uniforms.uBlend.value = cur.current.blend;

    // Ground shadow breathes with the idle.
    if (shadow.current) {
      const breath = 1 + Math.sin(st.clock.elapsedTime * 0.4) * 0.03;
      shadow.current.scale.setScalar(11 * breath);
    }
  });

  return (
    <group>
      <instancedMesh
        ref={mesh}
        args={[undefined!, undefined!, n]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <instancedBufferAttribute attach="attributes-aId" args={[ids, 1]} />
        <instancedBufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
        <instancedBufferAttribute attach="attributes-aTint" args={[tints, 1]} />
        <instancedBufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <instancedBufferAttribute attach="attributes-aRot" args={[rots, 3]} />
        <shaderMaterial
          vertexShader={CUBE_VERT}
          fragmentShader={CUBE_FRAG}
          uniforms={uniforms}
        />
      </instancedMesh>

      {/* Soft contact shadow on the paper */}
      <mesh ref={shadow} position={[0, 0.02, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial
          color="#E3DAC5"
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

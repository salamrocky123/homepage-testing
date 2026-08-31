"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
} from "three";
import { COUNTS, PALETTE, TIER, clamp01, localT, useStore } from "@/lib/store";
import {
  ATLAS_COLS,
  CHARSET,
  FLOOR_FRAG,
  FLOOR_VERT,
  GLYPH_FRAG,
  GLYPH_VERT,
  SPRAY_VERT,
} from "@/components/canvas/glsl";

const scratch = new Object3D();
const tmpColor = new Color();

/* ------------------------------------------------------------------ */
/* Glyph atlas — draw the charset once to a canvas, use as texture.    */
/* ------------------------------------------------------------------ */
let atlasCache: CanvasTexture | null = null;

export function getAtlas(): CanvasTexture {
  if (atlasCache) return atlasCache;
  const cell = 128;
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_COLS * cell;
  canvas.height = ATLAS_COLS * cell;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  CHARSET.split("").forEach((ch, i) => {
    const x = (i % ATLAS_COLS) * cell + cell / 2;
    const y = Math.floor(i / ATLAS_COLS) * cell + cell / 2;
    ctx.font = "900 92px 'Arial Black', 'Archivo Black', sans-serif";
    ctx.fillText(ch, x, y);
  });
  const tex = new CanvasTexture(canvas);
  tex.anisotropy = 4;
  atlasCache = tex;
  return tex;
}

/** Big inked text/shape drawn to a transparent canvas — for stamps. */
export function makeInkTexture(
  text: string,
  color: string,
  w = 512,
  h = 256
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 120px 'Arial Black', 'Archivo Black', sans-serif";
  ctx.fillText(text, w / 2, h / 2);
  const tex = new CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

/* ------------------------------------------------------------------ */
/* Ink stamp — flat decal that snaps onto the paper with a squash.     */
/* ------------------------------------------------------------------ */
export function InkStamp({
  text,
  position,
  size = 6,
  color = PALETTE.ink,
  range,
  at = 0.3,
  rotation = 0,
  vertical = false,
}: {
  text: string;
  position: [number, number, number];
  size?: number;
  color?: string;
  range: [number, number];
  at?: number;
  rotation?: number;
  vertical?: boolean;
}) {
  const mesh = useRef<Mesh>(null!);
  const mat = useRef<MeshBasicMaterial>(null!);
  const tex = useMemo(() => makeInkTexture(text, color), [text, color]);
  const aspect = 2;

  useFrame(() => {
    const s = useStore.getState();
    const t = localT(s.progress, range);
    const k = clamp01((t - at) / 0.1);
    mesh.current.visible = k > 0;
    if (k > 0) {
      // Mechanical stamp: arrive oversized, snap to register, stay locked.
      const squash = 1 + Math.max(0, 1 - k) * Math.max(0, 1 - k) * 0.5;
      mesh.current.scale.set(size * squash, size * aspect * squash, 1);
      mat.current.opacity = Math.min(1, k * 1.6);
    }
  });

  return (
    <mesh
      ref={mesh}
      position={position}
      rotation={vertical ? [0, rotation, 0] : [-Math.PI / 2, 0, rotation]}
      visible={false}
    >
      <planeGeometry args={[1, aspect]} />
      <meshBasicMaterial ref={mat} map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* Paper floor — grain, specks, register lines.                        */
/* ------------------------------------------------------------------ */
export function PaperFloor() {
  const uniforms = useMemo(
    () => ({
      uPaper: { value: new Color(PALETTE.paper) },
      uPaperDeep: { value: new Color(PALETTE.paperDeep) },
      uLine: { value: new Color(PALETTE.cobalt) },
      uSpeck: { value: new Color(PALETTE.ink) },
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
        vertexShader={FLOOR_VERT}
        fragmentShader={FLOOR_FRAG}
        uniforms={uniforms}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* The ink roller — a giant drum on the horizon, spun by scroll.       */
/* ------------------------------------------------------------------ */
export function Roller() {
  const drum = useRef<Mesh>(null!);
  const velRef = useRef(0);

  useFrame((st, dt) => {
    const s = useStore.getState();
    velRef.current = MathUtils.damp(
      velRef.current,
      Math.min(Math.abs(s.velocity) * 0.015, 1),
      4,
      dt
    );
    drum.current.rotation.y +=
      (0.02 + velRef.current * 0.6) * dt * 8 * Math.sign(s.velocity || 1);
    void st;
  });

  return (
    <group position={[-150, 42, -320]} rotation={[0, 0, Math.PI / 2]}>
      <mesh ref={drum}>
        <cylinderGeometry args={[34, 34, 620, 40, 1, true]} />
        <meshStandardMaterial
          color={PALETTE.ink}
          roughness={0.35}
          side={2}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* GLYPH FIELD — the signature system. One instanced draw call;        */
/* swarms by day, assembles "UMESH" during the opening chapter,        */
/* shatters with scroll velocity.                                      */
/* ------------------------------------------------------------------ */
const HERO_WORD = "UMESH";

export function GlyphField({ count }: { count?: number }) {
  const n = count ?? COUNTS[TIER].glyphs;
  const HERO_N = HERO_WORD.length;
  const atlas = getAtlas();

  const { offsets, heroes, chars, scales, seeds, colors } = useMemo(() => {
    const offsets = new Float32Array(n * 3);
    const heroes = new Float32Array(n * 3);
    const chars = new Float32Array(n);
    const scales = new Float32Array(n);
    const seeds = new Float32Array(n);
    const colors = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      offsets[i * 3] = (Math.random() - 0.5) * 240;
      offsets[i * 3 + 1] = Math.random() * 80;
      offsets[i * 3 + 2] = 60 - Math.random() * 760;
      scales[i] = 0.9 + Math.random() * 2.2;
      seeds[i] = Math.random();
      chars[i] = Math.floor(Math.random() * CHARSET.length);
      const cr = Math.random();
      colors[i] = cr < 0.92 ? 0 : cr < 0.97 ? 1 : 2;
      if (i < HERO_N) {
        // The five giant glyphs that assemble into the name, left→right.
        chars[i] = CHARSET.indexOf(HERO_WORD[i]);
        heroes[i * 3] = (i - (HERO_N - 1) / 2) * 5.6;
        heroes[i * 3 + 1] = 9.5;
        heroes[i * 3 + 2] = 4;
        scales[i] = 5.2;
        colors[i] = 0;
        seeds[i] = 0.02 + i * 0.05;
      } else {
        heroes[i * 3] = offsets[i * 3];
        heroes[i * 3 + 1] = offsets[i * 3 + 1];
        heroes[i * 3 + 2] = offsets[i * 3 + 2];
      }
    }
    return { offsets, heroes, chars, scales, seeds, colors };
  }, [n]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAssemble: { value: 0 },
      uVel: { value: 0 },
      uOpacity: { value: 0.85 },
      uMap: { value: atlas },
    }),
    [atlas]
  );

  const velRef = useRef(0);

  useFrame((st, dt) => {
    const s = useStore.getState();
    uniforms.uTime.value = st.clock.elapsedTime;
    // Assembles during the composing-stick chapter, stays locked after.
    uniforms.uAssemble.value = localT(s.progress, s.ranges.membrane ?? [0, 0.12]);
    velRef.current = MathUtils.damp(
      velRef.current,
      Math.min(Math.abs(s.velocity) * 0.03, 1),
      4,
      dt
    );
    // The storm cannot shatter the name once it is set.
    uniforms.uVel.value = velRef.current * (1 - uniforms.uAssemble.value);
  });

  return (
    <instancedMesh
      args={[undefined!, undefined!, n]}
      frustumCulled={false}
      renderOrder={-40}
    >
      <planeGeometry args={[1, 1]} />
      <instancedBufferAttribute attach="attributes-aOffset" args={[offsets, 3]} />
      <instancedBufferAttribute attach="attributes-aHeroTarget" args={[heroes, 3]} />
      <instancedBufferAttribute attach="attributes-aChar" args={[chars, 1]} />
      <instancedBufferAttribute attach="attributes-aScale" args={[scales, 1]} />
      <instancedBufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      <instancedBufferAttribute attach="attributes-aColor" args={[colors, 1]} />
      <shaderMaterial
        vertexShader={GLYPH_VERT}
        fragmentShader={GLYPH_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* TYPE SPRAY — glyphs pouring from the open type-case drawers.        */
/* ------------------------------------------------------------------ */
export function GlyphSpray() {
  const n = COUNTS[TIER].spray;
  const atlas = getAtlas();

  const { offsets, chars, scales, seeds, colors } = useMemo(() => {
    const offsets = new Float32Array(n * 3);
    const chars = new Float32Array(n);
    const scales = new Float32Array(n);
    const seeds = new Float32Array(n);
    const colors = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      offsets[i * 3] = (Math.random() - 0.5) * 38;
      offsets[i * 3 + 1] = 8 + Math.random() * 4;
      offsets[i * 3 + 2] = (Math.random() - 0.5) * 5;
      scales[i] = 0.35 + Math.random() * 0.55;
      seeds[i] = Math.random();
      chars[i] = Math.floor(Math.random() * CHARSET.length);
      colors[i] = Math.random() < 0.85 ? 0 : 1;
    }
    return { offsets, chars, scales, seeds, colors };
  }, [n]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMap: { value: atlas },
      uOpacity: { value: 0.8 },
    }),
    [atlas]
  );

  useFrame((st) => {
    uniforms.uTime.value = st.clock.elapsedTime;
  });

  return (
    <instancedMesh
      args={[undefined!, undefined!, n]}
      frustumCulled={false}
      renderOrder={-30}
    >
      <planeGeometry args={[1, 1]} />
      <instancedBufferAttribute attach="attributes-aOffset" args={[offsets, 3]} />
      <instancedBufferAttribute attach="attributes-aChar" args={[chars, 1]} />
      <instancedBufferAttribute attach="attributes-aScale" args={[scales, 1]} />
      <instancedBufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      <instancedBufferAttribute attach="attributes-aColor" args={[colors, 1]} />
      <shaderMaterial
        vertexShader={SPRAY_VERT}
        fragmentShader={GLYPH_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/* Loose oversized sorts — giant letter blocks on the studio floor.    */
/* ------------------------------------------------------------------ */
export function LooseSorts() {
  const sorts = useMemo(() => {
    let seed = 42;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    return Array.from({ length: 7 }, (_, i) => ({
      x: Math.sin(i * 2.7) * 10,
      z: Math.cos(i * 1.9) * 6 + 2,
      r: rnd() * Math.PI,
      h: 1.6 + rnd() * 2.2,
      c: i === 2 ? PALETTE.vermilion : i === 5 ? PALETTE.cobalt : PALETTE.ink,
    }));
  }, []);

  return (
    <group>
      {sorts.map((s, i) => (
        <group key={i} position={[s.x, s.h / 2, s.z]} rotation={[0, s.r, 0]}>
          <mesh>
            <boxGeometry args={[s.h * 0.8, s.h, s.h * 0.8]} />
            <meshStandardMaterial color={s.c} roughness={0.45} />
          </mesh>
          <mesh position={[0, s.h / 2 + 0.05, 0]}>
            <boxGeometry args={[s.h * 0.8, 0.1, s.h * 0.8]} />
            <meshStandardMaterial color={PALETTE.paper} roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}



"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh } from "three";
import { PALETTE, POS, clamp01, easeOutBack, localT, useStore } from "@/lib/store";
import { makeInkTexture } from "./stage";

const EDITIONS = [
  {
    chapter: "o1" as const,
    pos: POS.o1,
    num: "01",
    title: "CRYSTALLINE ARCHIVE",
    accent: PALETTE.vermilion,
    ry: 0.22,
    fallback: [0.28, 0.42] as [number, number],
  },
  {
    chapter: "o2" as const,
    pos: POS.o2,
    num: "02",
    title: "REACT STORM",
    accent: PALETTE.cobalt,
    ry: -0.2,
    fallback: [0.42, 0.56] as [number, number],
  },
  {
    chapter: "o3" as const,
    pos: POS.o3,
    num: "03",
    title: "LIQUID RIVER",
    accent: PALETTE.forest,
    ry: 0.18,
    fallback: [0.56, 0.7] as [number, number],
  },
  {
    chapter: "o4" as const,
    pos: POS.o4,
    num: "04",
    title: "SERVER GARDEN",
    accent: PALETTE.goldenrod,
    ry: -0.16,
    fallback: [0.7, 0.85] as [number, number],
  },
];

/**
 * 02–05 · THE EDITIONS
 * Each project is a poster being printed live: the paper sheet slides
 * into its chase, then the numeral, title and accent inks stamp on
 * one by one, perfectly synced with the DOM caption scrub.
 */
function PosterBoard({
  chapter,
  pos,
  num,
  title,
  accent,
  ry,
  fallback,
}: (typeof EDITIONS)[number]) {
  const board = useRef<Group>(null!);
  const numDecal = useRef<Mesh>(null!);
  const titleDecal = useRef<Mesh>(null!);
  const barDecal = useRef<Mesh>(null!);
  const ringDecal = useRef<Mesh>(null!);

  const numTex = useMemo(() => makeInkTexture(num, accent, 256, 256), [num, accent]);
  const titleTex = useMemo(
    () => makeInkTexture(title, PALETTE.ink, 1024, 256),
    [title]
  );

  useFrame(() => {
    const s = useStore.getState();
    const t = localT(s.progress, s.ranges[chapter] ?? fallback);

    // The sheet slides into the chase with a hard mechanical stop.
    const k = easeOutBack(clamp01(t / 0.2));
    board.current.position.z = -8 * (1 - k);

    // Stamps: arrive oversized, snap to register, then stay locked.
    const stamp = (m: Mesh, at: number) => {
      const kk = clamp01((t - at) / 0.07);
      m.visible = kk > 0;
      if (m.visible) {
        const pop = 1 + Math.max(0, 1 - kk) * 0.35;
        m.scale.set(m.userData.w * pop, m.userData.h * pop, 1);
      }
    };
    stamp(numDecal.current, 0.24);
    stamp(titleDecal.current, 0.44);
    stamp(barDecal.current, 0.62);
    stamp(ringDecal.current, 0.74);
  });

  return (
    <group position={[pos.x, 0, pos.z]} rotation-y={ry}>
      <group ref={board}>
        {/* Ink chase backing + paper sheet */}
        <mesh position={[0, 6, -0.1]}>
          <boxGeometry args={[16.2, 11.6, 0.5]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.4} />
        </mesh>
        <mesh position={[0, 6, 0.18]}>
          <boxGeometry args={[15, 10.5, 0.5]} />
          <meshStandardMaterial color={PALETTE.white} roughness={0.85} />
        </mesh>

        {/* Edition numeral */}
        <mesh
          ref={numDecal}
          position={[-5, 9.2, 0.46]}
          visible={false}
          userData={{ w: 3, h: 3 }}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={numTex} transparent depthWrite={false} />
        </mesh>
        {/* Title */}
        <mesh
          ref={titleDecal}
          position={[0.5, 6, 0.46]}
          visible={false}
          userData={{ w: 11, h: 2.75 }}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={titleTex} transparent depthWrite={false} />
        </mesh>
        {/* Accent ink bar */}
        <mesh ref={barDecal} position={[0, 3.9, 0.46]} visible={false} userData={{ w: 11, h: 0.9 }}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color={accent} transparent depthWrite={false} />
        </mesh>
        {/* Accent ring */}
        <mesh ref={ringDecal} position={[5.4, 3.9, 0.46]} visible={false} userData={{ w: 2, h: 2 }}>
          <ringGeometry args={[0.42, 0.5, 40]} />
          <meshBasicMaterial color={accent} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

export default function Organs() {
  return (
    <>
      {EDITIONS.map((e) => (
        <PosterBoard key={e.chapter} {...e} />
      ))}
    </>
  );
}

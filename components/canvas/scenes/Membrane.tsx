"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group } from "three";
import { PALETTE, POS, localT, useStore } from "@/lib/store";
import { InkStamp, LooseSorts } from "./stage";

const RANGE_FALLBACK: [number, number] = [0, 0.12];

/**
 * 00 · THE COMPOSING STICK
 * An angled compositor's tray on the studio floor. As you scroll, the
 * glyph storm assembles "UMESH" above it (driven by GlyphField), the
 * tray's locked line of type slides into register, and ink stamps
 * mark the trade on the paper.
 */
export default function Membrane() {
  const line = useRef<Group>(null!);
  const stick = useRef<Group>(null!);

  // The locked line of type sitting in the stick.
  const sorts = useMemo(() => "UMESH".split("").map((ch, i) => ({ ch, i })), []);

  useFrame((st) => {
    const s = useStore.getState();
    const t = localT(s.progress, s.ranges.membrane ?? RANGE_FALLBACK);

    // The stick tilts from working angle to presentation angle.
    stick.current.rotation.z = 0.16 - t * 0.16;

    // The line of type slides forward into register with the assembly.
    line.current.position.z = 2.2 - t * 2.2;
    line.current.position.y = 1.1 + t * 0.05;
    void st;
  });

  return (
    <group position={POS.membrane.toArray()}>
      {/* The composing stick — long steel tray, slightly angled */}
      <group ref={stick} position={[0, 0.6, 2]} rotation={[0, 0, 0.16]}>
        <mesh position={[0, -0.3, 0]}>
          <boxGeometry args={[16, 0.5, 3]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.3} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0.05, -1.45]}>
          <boxGeometry args={[16, 0.7, 0.25]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.3} metalness={0.6} />
        </mesh>
        {/* The locked line of type in the stick */}
        <group ref={line}>
          {sorts.map((s, i) => (
            <mesh key={s.ch + i} position={[(i - 2) * 2.9, 0.35, 0]}>
              <boxGeometry args={[2.4, 1.5, 2.4]} />
              <meshStandardMaterial
                color={i === 2 ? PALETTE.vermilion : PALETTE.ink}
                roughness={0.4}
              />
            </mesh>
          ))}
        </group>
      </group>

      <LooseSorts />

      {/* Floor stamps marking the trade */}
      <InkStamp
        text="MERN"
        position={[9, 0.03, -6]}
        size={7}
        color={PALETTE.ink}
        range={RANGE_FALLBACK}
        at={0.45}
        rotation={-0.12}
      />
      <InkStamp
        text="EST. 2017"
        position={[-10, 0.03, -9]}
        size={6}
        color={PALETTE.vermilion}
        range={RANGE_FALLBACK}
        at={0.62}
        rotation={0.08}
      />
    </group>
  );
}

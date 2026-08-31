"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Group, Mesh } from "three";
import {
  EMAIL,
  PROJECTS,
  SOCIALS,
  VESSELS,
} from "@/lib/data";
import { PALETTE, POS, clamp01, easeOutBack, localT, smoothstep, useStore } from "@/lib/store";
import { GlyphSpray, InkStamp, makeInkTexture } from "./stage";

/**
 * 06 · THE TYPE CASES + 07 · THE PRINT RUN
 * Technologies as wooden type-case drawers that slide open on scroll
 * with glyphs pouring out; the finale prints the finished poster —
 * name, trade, contact — straight up out of a slot in the floor.
 */

function TypeCases() {
  const drawers = useRef<(Group | null)[]>([]);

  return (
    <group position={POS.nervous.toArray()}>
      {/* Bench the cases sit on */}
      <mesh position={[0, 0.4, 1.5]}>
        <boxGeometry args={[42, 0.8, 6]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.4} />
      </mesh>

      {VESSELS.map((v, i) => {
        const row = Math.floor(i / 6);
        const col = i % 6;
        const x = (col - 2.5) * 6.6;
        const y = 2.6 + row * 3.6;
        return (
          <group key={v.name} position={[x, y, 0]}>
            <Drawer
              index={i}
              color={v.color}
              name={v.name}
              onRef={(el) => {
                drawers.current[i] = el;
              }}
            />
          </group>
        );
      })}

      <group position={[0, 0, 1]}>
        <GlyphSpray />
      </group>

      <InkStamp
        text="THE STACK"
        position={[-16, 0.03, -8]}
        size={7}
        color={PALETTE.ink}
        range={[0.7, 0.85]}
        at={0.35}
        rotation={0.07}
      />
    </group>
  );
}

function Drawer({
  index,
  color,
  name,
  onRef,
}: {
  index: number;
  color: string;
  name: string;
  onRef: (el: Group | null) => void;
}) {
  const group = useRef<Group>(null!);
  const nameTex = useMemo(() => makeInkTexture(name, PALETTE.ink, 512, 128), [name]);

  useFrame(() => {
    const s = useStore.getState();
    const t = localT(s.progress, s.ranges.nervous ?? [0.7, 0.85]);
    // Drawers slide open one after another, each with toy... with
    // mechanical overshoot, and stay open.
    const k = easeOutBack(clamp01((t - index * 0.035) / 0.3));
    group.current.position.z = k * 2.6;
  });

  return (
    <group ref={group} position={[0, 0, 0]}>
      {/* Case body (ink) + drawer face (paper) */}
      <mesh>
        <boxGeometry args={[5, 2.7, 3.2]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.08]}>
        <boxGeometry args={[4.6, 2.3, 3.2]} />
        <meshStandardMaterial color={PALETTE.paper} roughness={0.7} />
      </mesh>
      {/* Ink well chip — the technology's color */}
      <mesh position={[-1.6, 0.75, 1.66]}>
        <boxGeometry args={[0.8, 0.8, 0.12]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      {/* Name plate */}
      <mesh position={[0.6, -0.55, 1.66]}>
        <planeGeometry args={[3.4, 0.85]} />
        <meshBasicMaterial map={nameTex} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* THE PRINT RUN — the finished poster prints up out of the floor.     */
/* ------------------------------------------------------------------ */
function buildPosterTexture(): CanvasTexture {
  const w = 768;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const draw = () => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, w, h);
    // vermilion register bar
    ctx.fillStyle = "#FF3D00";
    ctx.fillRect(64, 96, w - 128, 26);
    // giant name
    ctx.fillStyle = "#141414";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.font = "900 150px 'Anton', 'Arial Black', sans-serif";
    ctx.fillText("UMESH", 64, 320);
    // trade line
    ctx.font = "700 44px 'Space Grotesk', 'Arial', sans-serif";
    ctx.fillText("MERN ARCHITECT — REALTIME 3D", 64, 410);
    // rule
    ctx.fillStyle = "#141414";
    ctx.fillRect(64, 470, w - 128, 6);
    // contact block
    ctx.font = "700 54px 'Space Grotesk', 'Arial', sans-serif";
    ctx.fillText(EMAIL, 64, 580);
    ctx.font = "500 36px 'JetBrains Mono', 'Courier New', monospace";
    SOCIALS.forEach((s, i) => {
      ctx.fillText(`${s.label}  →`, 64, 680 + i * 58);
    });
    // edition footer
    ctx.fillStyle = "#FF3D00";
    ctx.font = "900 40px 'Anton', 'Arial Black', sans-serif";
    ctx.fillText(`FIN. — ${PROJECTS.length} EDITIONS`, 64, h - 80);
  };
  draw();
  const tex = new CanvasTexture(canvas);
  tex.anisotropy = 4;
  // Redraw once web fonts land so the poster uses the real faces.
  if (typeof document !== "undefined" && document.fonts?.ready) {
    document.fonts.ready.then(() => {
      draw();
      tex.needsUpdate = true;
    });
  }
  return tex;
}

function PrintRun() {
  const poster = useRef<Mesh>(null!);

  const posterTex = useMemo(() => buildPosterTexture(), []);

  useFrame(() => {
    const s = useStore.getState();
    const t = localT(s.progress, s.ranges.signal ?? [0.88, 1]);
    // The poster prints upward out of the slot: position anchored at bottom.
    const print = smoothstep(0.05, 0.7, t);
    poster.current.visible = print > 0.002;
    poster.current.scale.y = Math.max(0.002, print);
    poster.current.position.y = 1.8 + 9.5 * print;
  });

  return (
    <group position={POS.signal.toArray()}>
      {/* The printing slot */}
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[17, 1.2, 1.6]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.1, 0.85]}>
        <boxGeometry args={[15.6, 0.5, 0.2]} />
        <meshStandardMaterial color={PALETTE.vermilion} roughness={0.4} />
      </mesh>

      {/* The poster, revealed top-down as it "prints" */}
      <mesh ref={poster} position={[0, 1.8, 0]} visible={false}>
        <planeGeometry args={[14, 19]} />
        <meshBasicMaterial map={posterTex} toneMapped={false} />
      </mesh>

      <InkStamp
        text="THANK YOU"
        position={[-13, 0.03, -9]}
        size={7}
        color={PALETTE.ink}
        range={[0.88, 1]}
        at={0.5}
        rotation={-0.06}
      />
      <InkStamp
        text="FIN."
        position={[13, 0.03, -6]}
        size={5}
        color={PALETTE.vermilion}
        range={[0.88, 1]}
        at={0.78}
        rotation={0.1}
      />
    </group>
  );
}

export default function NervousSignal() {
  return (
    <>
      <TypeCases />
      <PrintRun />
    </>
  );
}


"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  Euler,
  InstancedMesh,
  Object3D,
  Quaternion,
  Vector3,
} from "three";
import {
  CANDY,
  COUNTS,
  PALETTE,
  POS,
  TIER,
  localT,
  smoothstep,
  useStore,
} from "@/lib/store";
import { FakeShadow } from "./stage";

const scratch = new Object3D();
const tmpColor = new Color();

/* ============ 02 · BLOCK LIBRARY (Crystalline Archive) ============ */

function BlockLibrary() {
  const blocks = useRef<InstancedMesh>(null!);
  const count = COUNTS[TIER].blocks;

  const data = useMemo(() => {
    const arr: { x: number; y: number; z: number; seed: number; c: number }[] = [];
    let i = 0;
    for (let t = 0; t < 9 && i < count; t++) {
      const tx = Math.sin(t * 2.1) * 9;
      const tz = Math.cos(t * 1.3) * 6;
      const h = 5 + ((t * 3) % 7);
      for (let b = 0; b < h && i < count; b++, i++) {
        arr.push({
          x: tx + Math.sin(t * 5 + b) * 0.18,
          y: 0.78 + b * 1.52,
          z: tz + Math.cos(t * 4 + b) * 0.18,
          seed: t * 0.7 + b * 0.13,
          c: (t + b) % CANDY.length,
        });
      }
    }
    return arr;
  }, [count]);

  useLayoutEffect(() => {
    data.forEach((b, i) => blocks.current.setColorAt(i, tmpColor.set(CANDY[b.c])));
    if (blocks.current.instanceColor) blocks.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    data.forEach((b, i) => {
      scratch.position.set(b.x, b.y + Math.sin(time * 0.7 + b.seed) * 0.12, b.z);
      scratch.rotation.set(0, b.seed + Math.sin(time * 0.4 + b.seed) * 0.06, 0);
      scratch.scale.setScalar(1);
      scratch.updateMatrix();
      blocks.current.setMatrixAt(i, scratch.matrix);
    });
    blocks.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={POS.o1.toArray()}>
      <FakeShadow size={13} />
      <instancedMesh
        ref={blocks}
        args={[undefined!, undefined!, count]}
        frustumCulled={false}
      >
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
    </group>
  );
}

/* ============ 03 · THE BALL PIT (React Storm) ============ */

function BallPit() {
  const balls = useRef<InstancedMesh>(null!);
  const count = COUNTS[TIER].balls;

  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 15,
        z: (Math.random() - 0.5) * 10,
        ph: Math.random() * Math.PI * 2,
        sp: 0.8 + Math.random() * 1.4,
        c: i % CANDY.length,
      })),
    [count]
  );

  useLayoutEffect(() => {
    data.forEach((b, i) => balls.current.setColorAt(i, tmpColor.set(CANDY[b.c])));
    if (balls.current.instanceColor) balls.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    const vel = useStore.getState().velocity;
    // Scroll velocity stirs the pit into ripples from the center.
    const ripple = Math.min(Math.abs(vel) * 0.05, 1);
    data.forEach((b, i) => {
      const d = Math.hypot(b.x, b.z);
      const y =
        0.9 +
        Math.sin(time * b.sp + b.ph) * 0.28 +
        Math.sin(d * 0.9 - time * 5) * ripple * 0.45 * (1 - smoothstep(7, 11, d));
      scratch.position.set(b.x, y, b.z);
      scratch.rotation.set(0, 0, 0);
      scratch.scale.setScalar(1);
      scratch.updateMatrix();
      balls.current.setMatrixAt(i, scratch.matrix);
    });
    balls.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={POS.o2.toArray()}>
      <FakeShadow size={14} />
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[18, 1.5, 13]} />
        <meshStandardMaterial color={PALETTE.coral} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <boxGeometry args={[16.6, 1.4, 11.6]} />
        <meshStandardMaterial color={PALETTE.bg} roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <boxGeometry args={[18.5, 0.28, 13.5]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
      </mesh>
      <instancedMesh
        ref={balls}
        args={[undefined!, undefined!, count]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.6, 14, 12]} />
        <meshStandardMaterial roughness={0.3} />
      </instancedMesh>
    </group>
  );
}

/* ============ 04 · SLIDE WORLD (Liquid River) ============ */

const SLIDES: {
  pos: [number, number, number];
  rot: [number, number, number];
  color: string;
  sp: number;
}[] = [
  { pos: [-3.5, 4.6, 0], rot: [Math.PI / 2, 0, 0.35], color: "#FF6B6B", sp: 0.55 },
  { pos: [0.5, 5.6, -1.5], rot: [Math.PI / 2.15, 0.5, -0.3], color: "#4D96FF", sp: -0.4 },
  { pos: [4, 3.8, 1.5], rot: [Math.PI / 1.85, -0.4, 0.25], color: "#FFD93D", sp: 0.5 },
];

function SlideWorld() {
  const marbles = useRef<InstancedMesh>(null!);

  const marbleData = useMemo(() => {
    const e = new Euler();
    const arr: { q: Quaternion; c: Vector3; sp: number; ph: number }[] = [];
    SLIDES.forEach((s) => {
      e.set(s.rot[0], s.rot[1], s.rot[2]);
      const q = new Quaternion().setFromEuler(e);
      const c = new Vector3(...s.pos);
      for (let k = 0; k < 3; k++) arr.push({ q, c, sp: s.sp, ph: k / 3 });
    });
    return arr;
  }, []);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    marbleData.forEach((m, i) => {
      const a = m.ph * Math.PI * 2 + time * m.sp;
      scratch.position
        .set(Math.cos(a) * 4.6, Math.sin(a) * 4.6, 0)
        .applyQuaternion(m.q)
        .add(m.c);
      scratch.rotation.set(0, 0, a);
      scratch.scale.setScalar(0.75);
      scratch.updateMatrix();
      marbles.current.setMatrixAt(i, scratch.matrix);
    });
    marbles.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={POS.o3.toArray()}>
      <FakeShadow size={12} />
      {[-6, 0, 6].map((x) => (
        <mesh key={x} position={[x, 2, 0]}>
          <cylinderGeometry args={[0.35, 0.45, 4, 12]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
        </mesh>
      ))}
      {SLIDES.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={s.rot}>
          <torusGeometry args={[4.6, 0.62, 14, 56]} />
          <meshStandardMaterial color={s.color} roughness={0.22} metalness={0.1} />
        </mesh>
      ))}
      <instancedMesh
        ref={marbles}
        args={[undefined!, undefined!, 9]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 18, 16]} />
        <meshStandardMaterial color="#E8ECF2" roughness={0.05} metalness={1} />
      </instancedMesh>
    </group>
  );
}

/* ============ 05 · GREENHOUSE PLAYSET (Server Garden) ============ */

function Greenhouse() {
  const stems = useRef<InstancedMesh>(null!);
  const blooms = useRef<InstancedMesh>(null!);
  const count = COUNTS[TIER].plants;

  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 9.5,
        z: (Math.random() - 0.5) * 7.5,
        h: 1.6 + Math.random() * 1.6,
        ph: Math.random() * Math.PI * 2,
        c: i % CANDY.length,
      })),
    [count]
  );

  useLayoutEffect(() => {
    data.forEach((p, i) => blooms.current.setColorAt(i, tmpColor.set(CANDY[p.c])));
    if (blooms.current.instanceColor) blooms.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame((st) => {
    const s = useStore.getState();
    // Plants grow with chapter progress; health is height.
    const g = smoothstep(0.15, 0.8, localT(s.progress, s.ranges.o4 ?? [0.6, 0.75]));
    const time = st.clock.elapsedTime;
    data.forEach((p, i) => {
      const sway = Math.sin(time * 0.9 + p.ph) * 0.08;
      const h = p.h * (0.12 + 0.88 * g);
      scratch.rotation.set(0, p.ph, 0);
      scratch.position.set(p.x + sway, h / 2, p.z + sway * 0.6);
      scratch.scale.set(1, h, 1);
      scratch.updateMatrix();
      stems.current.setMatrixAt(i, scratch.matrix);
      scratch.position.set(p.x + sway, h + 0.4, p.z + sway * 0.6);
      scratch.scale.setScalar(0.5);
      scratch.updateMatrix();
      blooms.current.setMatrixAt(i, scratch.matrix);
    });
    stems.current.instanceMatrix.needsUpdate = true;
    blooms.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={POS.o4.toArray()}>
      <FakeShadow size={12} />
      <mesh position={[0, 3.1, 0]}>
        <boxGeometry args={[12, 6, 10]} />
        <meshPhysicalMaterial
          color="#DFF3FF"
          transparent
          opacity={0.3}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[0, 7.4, 0]} rotation-y={Math.PI / 4}>
        <coneGeometry args={[8.7, 3, 4]} />
        <meshPhysicalMaterial
          color="#DFF3FF"
          transparent
          opacity={0.3}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>
      {[
        [-5.8, -4.8],
        [5.8, -4.8],
        [-5.8, 4.8],
        [5.8, 4.8],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 3, z]}>
          <boxGeometry args={[0.35, 6.2, 0.35]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
        </mesh>
      ))}
      <instancedMesh
        ref={stems}
        args={[undefined!, undefined!, count]}
        frustumCulled={false}
      >
        <coneGeometry args={[0.45, 1, 8]} />
        <meshStandardMaterial color={PALETTE.mint} roughness={0.6} />
      </instancedMesh>
      <instancedMesh
        ref={blooms}
        args={[undefined!, undefined!, count]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial roughness={0.35} />
      </instancedMesh>
      <pointLight position={[0, 5, 0]} intensity={20} distance={22} color="#FFF6D8" />
    </group>
  );
}

/** The four project playsets. */
export default function Organs() {
  return (
    <>
      <BlockLibrary />
      <BallPit />
      <SlideWorld />
      <Greenhouse />
    </>
  );
}


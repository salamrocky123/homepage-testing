"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Group, InstancedMesh, Object3D } from "three";
import {
  CANDY,
  PALETTE,
  POS,
  clamp01,
  easeOutBack,
  localT,
  useStore,
} from "@/lib/store";
import { FakeShadow } from "./stage";

const scratch = new Object3D();
const tmpColor = new Color();
const CONFETTI = 220;

/**
 * 00 · THE TOYBOX LID
 * A giant toybox sits on the studio floor. As you scroll, the lid swings
 * open with toy-land overshoot, balloon blocks bob free and a confetti
 * cannon fires the visitor into the world.
 */
export default function Membrane() {
  const lid = useRef<Group>(null!);
  const blocks = useRef<InstancedMesh>(null!);
  const confetti = useRef<InstancedMesh>(null!);

  const blockData = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        x: Math.sin(i * 2.4) * 5.5,
        y: 8.5 + (i % 5) * 1.9,
        z: Math.cos(i * 1.7) * 3.5 - 1,
        r: (i * 0.63) % (Math.PI * 2),
        sp: 0.5 + ((i * 7) % 10) * 0.09,
        c: i % CANDY.length,
      })),
    []
  );

  const confData = useMemo(
    () =>
      Array.from({ length: CONFETTI }, (_, i) => {
        const a = Math.random() * Math.PI * 2;
        const sp = 0.35 + Math.random() * 0.65;
        return {
          dx: Math.cos(a) * sp * 9,
          dy: 0.6 + Math.random() * 0.8,
          dz: Math.sin(a) * sp * 6,
          rot: Math.random() * Math.PI,
          c: i % CANDY.length,
        };
      }),
    []
  );

  useLayoutEffect(() => {
    blockData.forEach((b, i) => blocks.current.setColorAt(i, tmpColor.set(CANDY[b.c])));
    if (blocks.current.instanceColor) blocks.current.instanceColor.needsUpdate = true;
    confData.forEach((c, i) => confetti.current.setColorAt(i, tmpColor.set(CANDY[c.c])));
    if (confetti.current.instanceColor) confetti.current.instanceColor.needsUpdate = true;
  }, [blockData, confData]);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    const s = useStore.getState();
    const t = localT(s.progress, s.ranges.membrane ?? [0, 0.12]);

    // Lid swings open with a bouncy overshoot.
    const open = easeOutBack(clamp01((t - 0.04) / 0.62));
    lid.current.rotation.x = -2.05 * open;

    // Balloon blocks bob above the box.
    blockData.forEach((b, i) => {
      scratch.position.set(b.x, b.y + Math.sin(time * b.sp + b.r) * 0.5, b.z);
      scratch.rotation.set(0.4, b.r + time * 0.15, 0.25);
      scratch.scale.setScalar(1);
      scratch.updateMatrix();
      blocks.current.setMatrixAt(i, scratch.matrix);
    });
    blocks.current.instanceMatrix.needsUpdate = true;

    // Confetti cannon during the opening beat.
    const u = clamp01((t - 0.12) / 0.5);
    confData.forEach((cf, i) => {
      if (u <= 0 || u >= 1) {
        scratch.scale.setScalar(0);
      } else {
        const k = Math.sin(Math.PI * u);
        scratch.position.set(cf.dx * u, 7 + cf.dy * 22 * u, cf.dz * u);
        scratch.rotation.set(cf.rot + u * 9, cf.rot, cf.rot - u * 7);
        scratch.scale.setScalar(k * 1.2);
      }
      scratch.updateMatrix();
      confetti.current.setMatrixAt(i, scratch.matrix);
    });
    confetti.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={POS.membrane.toArray()}>
      <FakeShadow size={15} />

      {/* Box base */}
      <mesh position={[0, 3, 0]}>
        <boxGeometry args={[17, 6, 11]} />
        <meshStandardMaterial color={PALETTE.coral} roughness={0.55} />
      </mesh>
      {/* Cream inner cavity */}
      <mesh position={[0, 3.02, 0]}>
        <boxGeometry args={[15.6, 6.1, 9.6]} />
        <meshStandardMaterial color={PALETTE.bg} roughness={0.85} />
      </mesh>

      {/* Lid — hinged at the back edge */}
      <group ref={lid} position={[0, 6.05, -5.4]}>
        <mesh position={[0, 0.55, 5.4]}>
          <boxGeometry args={[17.6, 1.1, 11.4]} />
          <meshStandardMaterial color={PALETTE.sun} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.45, 5.4]}>
          <sphereGeometry args={[0.9, 20, 16]} />
          <meshStandardMaterial color={PALETTE.coral} roughness={0.4} />
        </mesh>
      </group>

      {/* Balloon blocks */}
      <instancedMesh
        ref={blocks}
        args={[undefined!, undefined!, 18]}
        frustumCulled={false}
      >
        <boxGeometry args={[1.7, 1.7, 1.7]} />
        <meshStandardMaterial roughness={0.4} />
      </instancedMesh>

      {/* Confetti burst */}
      <instancedMesh
        ref={confetti}
        args={[undefined!, undefined!, CONFETTI]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.22, 0.22, 0.6]} />
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>

      {/* Warm glow from inside the box */}
      <pointLight position={[0, 5, 0]} intensity={26} distance={26} color="#FFE9A8" />
    </group>
  );
}

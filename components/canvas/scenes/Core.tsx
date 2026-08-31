"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, InstancedMesh, Mesh, Object3D } from "three";
import { CANDY, COUNTS, PALETTE, POS, TIER } from "@/lib/store";
import { FakeShadow } from "./stage";

const scratch = new Object3D();
const tmpColor = new Color();

/**
 * 01 · THE GUMBALL HUB
 * The Node.js heart as a giant gumball machine: a candy base, a glass
 * dome, and dozens of gumballs orbiting inside on invisible rails while
 * ink and mint trim rings slowly spin around the glass.
 */
export default function Core() {
  const gumballs = useRef<InstancedMesh>(null!);
  const ring = useRef<Mesh>(null!);
  const ring2 = useRef<Mesh>(null!);
  const count = COUNTS[TIER].gumballs;

  const data = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        r: 1.6 + Math.random() * 2.6,
        sp: (0.25 + Math.random() * 0.5) * (Math.random() > 0.5 ? 1 : -1),
        ph: Math.random() * Math.PI * 2,
        y: 4.6 + Math.random() * 5.4,
        s: 0.55 + Math.random() * 0.55,
        c: i % CANDY.length,
        bob: Math.random() * Math.PI * 2,
      })),
    [count]
  );

  useLayoutEffect(() => {
    data.forEach((g, i) => gumballs.current.setColorAt(i, tmpColor.set(CANDY[g.c])));
    if (gumballs.current.instanceColor) gumballs.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    data.forEach((g, i) => {
      const a = g.ph + time * g.sp;
      scratch.position.set(
        Math.cos(a) * g.r,
        g.y + Math.sin(time * 0.8 + g.bob) * 0.35,
        Math.sin(a) * g.r
      );
      scratch.rotation.set(0, 0, 0);
      scratch.scale.setScalar(g.s);
      scratch.updateMatrix();
      gumballs.current.setMatrixAt(i, scratch.matrix);
    });
    gumballs.current.instanceMatrix.needsUpdate = true;
    ring.current.rotation.z = time * 0.3;
    ring2.current.rotation.z = -time * 0.22;
  });

  return (
    <group position={POS.core.toArray()}>
      <FakeShadow size={11} />

      {/* Candy base */}
      <mesh position={[0, 2, 0]}>
        <cylinderGeometry args={[5.6, 6.3, 4, 36]} />
        <meshStandardMaterial color={PALETTE.coral} roughness={0.45} />
      </mesh>
      <mesh position={[0, 4.15, 0]}>
        <cylinderGeometry args={[6.3, 6.3, 0.5, 36]} />
        <meshStandardMaterial color={PALETTE.sun} roughness={0.4} />
      </mesh>

      {/* Glass dome */}
      <mesh position={[0, 8.4, 0]}>
        <sphereGeometry args={[6.3, 40, 28]} />
        <meshPhysicalMaterial
          color="#DFF3FF"
          transparent
          opacity={0.26}
          roughness={0.05}
          metalness={0}
          clearcoat={1}
        />
      </mesh>

      {/* Gumballs */}
      <instancedMesh
        ref={gumballs}
        args={[undefined!, undefined!, count]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 18, 14]} />
        <meshStandardMaterial roughness={0.25} />
      </instancedMesh>

      {/* Trim rings */}
      <mesh ref={ring} position={[0, 8.4, 0]} rotation-x={Math.PI / 2.4}>
        <torusGeometry args={[7.3, 0.22, 12, 60]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
      </mesh>
      <mesh ref={ring2} position={[0, 8.4, 0]} rotation-x={Math.PI / 1.7}>
        <torusGeometry args={[7.9, 0.16, 12, 60]} />
        <meshStandardMaterial color={PALETTE.mint} roughness={0.5} />
      </mesh>

      <pointLight position={[0, 8, 0]} intensity={40} distance={34} color="#FFE9A8" />
    </group>
  );
}

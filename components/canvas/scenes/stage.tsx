"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, InstancedMesh, Object3D } from "three";
import { CANDY, COUNTS, TIER } from "@/lib/store";

/* Shared scratch objects — zero per-frame allocation. */
const scratch = new Object3D();
const tmpColor = new Color();

/**
 * Soft fake contact-shadow disc.
 * Real shadow maps would cost too much across eight sets; a painted
 * warm disc under every playset sells the stop-motion tabletop look.
 */
export function FakeShadow({
  size = 14,
  opacity = 0.5,
  position,
}: {
  size?: number;
  opacity?: number;
  position?: [number, number, number];
}) {
  return (
    <group position={position ?? [0, 0, 0]}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <circleGeometry args={[size, 40]} />
        <meshBasicMaterial
          color="#E9D6BA"
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Pastel geometric mountains flanking the whole camera corridor —
 * chunky toy cones and blob spheres in washed-out candy colors.
 */
export function ToyMountains() {
  const cones = useRef<InstancedMesh>(null!);
  const blobs = useRef<InstancedMesh>(null!);

  const layout = useMemo(() => {
    let seed = 1234567;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const coneArr: { x: number; z: number; s: number; c: number }[] = [];
    const blobArr: { x: number; z: number; s: number; c: number }[] = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      coneArr.push({
        x: side * (48 + rnd() * 80),
        z: 40 - (i / 26) * 740 - rnd() * 24,
        s: 7 + rnd() * 16,
        c: Math.floor(rnd() * CANDY.length),
      });
    }
    for (let i = 0; i < 22; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      blobArr.push({
        x: side * (54 + rnd() * 90),
        z: 20 - (i / 22) * 720 - rnd() * 30,
        s: 5 + rnd() * 12,
        c: Math.floor(rnd() * CANDY.length),
      });
    }
    return { coneArr, blobArr };
  }, []);

  useLayoutEffect(() => {
    layout.coneArr.forEach((m, i) => {
      scratch.position.set(m.x, m.s * 0.5, m.z);
      scratch.scale.set(m.s, m.s * 1.15, m.s);
      scratch.rotation.set(0, 0, 0);
      scratch.updateMatrix();
      cones.current.setMatrixAt(i, scratch.matrix);
      cones.current.setColorAt(
        i,
        tmpColor.set(CANDY[m.c]).lerp(tmpColor.clone().set("#ffffff"), 0.4)
      );
    });
    cones.current.instanceMatrix.needsUpdate = true;
    if (cones.current.instanceColor) cones.current.instanceColor.needsUpdate = true;

    layout.blobArr.forEach((m, i) => {
      scratch.position.set(m.x, m.s * 0.55, m.z);
      scratch.scale.set(m.s, m.s * 0.72, m.s);
      scratch.rotation.set(0, 0, 0);
      scratch.updateMatrix();
      blobs.current.setMatrixAt(i, scratch.matrix);
      blobs.current.setColorAt(
        i,
        tmpColor.set(CANDY[m.c]).lerp(tmpColor.clone().set("#ffffff"), 0.55)
      );
    });
    blobs.current.instanceMatrix.needsUpdate = true;
    if (blobs.current.instanceColor) blobs.current.instanceColor.needsUpdate = true;
  }, [layout]);

  return (
    <>
      <instancedMesh
        ref={cones}
        args={[undefined!, undefined!, layout.coneArr.length]}
        frustumCulled={false}
      >
        <coneGeometry args={[1, 1, 7]} />
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh
        ref={blobs}
        args={[undefined!, undefined!, layout.blobArr.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 14, 12]} />
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>
    </>
  );
}

/** Fluffy toy clouds drifting across the sky in slow clusters. */
export function Clouds() {
  const mesh = useRef<InstancedMesh>(null!);
  const raw = COUNTS[TIER].clouds;
  const count = Math.max(3, Math.floor(raw / 3) * 3);

  const puffs = useMemo(() => {
    const arr: {
      x: number;
      y: number;
      z: number;
      s: number;
      sp: number;
      ph: number;
    }[] = [];
    const clusters = count / 3;
    for (let i = 0; i < count; i++) {
      const cluster = Math.floor(i / 3);
      const j = i % 3;
      arr.push({
        x: (((cluster * 37) % 160) - 80) + j * 4.5 - 4.5,
        y: 26 + ((cluster * 13) % 22),
        z: 40 - (cluster / clusters) * 700 + j * 3,
        s: 3.2 + ((cluster * 7) % 5) * 0.85,
        sp: 0.25 + ((cluster * 11) % 10) * 0.045,
        ph: cluster * 1.7,
      });
    }
    return arr;
  }, [count]);

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    puffs.forEach((p, i) => {
      scratch.position.set(
        p.x + Math.sin(t * p.sp + p.ph) * 6,
        p.y + Math.sin(t * 0.2 + p.ph) * 0.8,
        p.z
      );
      scratch.scale.set(p.s, p.s * 0.6, p.s);
      scratch.rotation.set(0, 0, 0);
      scratch.updateMatrix();
      mesh.current.setMatrixAt(i, scratch.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined!, undefined!, count]}
      frustumCulled={false}
      renderOrder={-40}
    >
      <sphereGeometry args={[1, 12, 10]} />
      <meshStandardMaterial color="#FFFDF8" roughness={1} />
    </instancedMesh>
  );
}

"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useStore, PALETTE } from "@/lib/store";
import * as THREE from "three";
import { FLOOR_VERT, FLOOR_FRAG } from "../glsl";

/**
 * THE FLOOR — white marble with rainbow caustics from the prism.
 * Sits below the prism, catches the refracted light.
 */
export default function Floor() {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const progress = useStore((s) => s.progress);
  const velocity = useStore((s) => s.velocity);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRotation: { value: 0 },
      uScrollVelocity: { value: 0 },
    }),
    []
  );

  useFrame((state) => {
    if (!matRef.current) return;
    const t = state.clock.elapsedTime;
    matRef.current.uniforms.uTime.value = t;
    matRef.current.uniforms.uRotation.value = progress * Math.PI * 2;
    matRef.current.uniforms.uScrollVelocity.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uScrollVelocity.value,
      Math.min(Math.abs(velocity) * 0.002, 1),
      0.1
    );
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, 0]}>
      <planeGeometry args={[30, 30, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={FLOOR_VERT}
        fragmentShader={FLOOR_FRAG}
        uniforms={uniforms}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

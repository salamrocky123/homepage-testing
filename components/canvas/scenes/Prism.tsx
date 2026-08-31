"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useStore, PALETTE } from "@/lib/store";
import * as THREE from "three";
import { PRISM_VERT, PRISM_FRAG } from "../glsl";

/**
 * THE PRISM — a single triangular glass prism at the origin.
 * The camera is fixed; the prism rotates as you scroll.
 * Light splits into rainbows on the floor below.
 */
export default function Prism() {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const progress = useStore((s) => s.progress);
  const velocity = useStore((s) => s.velocity);
  const reduced = useStore((s) => s.reducedMotion);

  // Triangular prism geometry
  const geometry = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 2.2, 3, 1);
    g.rotateY(Math.PI / 6);
    g.computeVertexNormals();
    return g;
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uRotation: { value: 0 },
      uAccent: { value: new THREE.Color(PALETTE.accent) },
      uScrollVelocity: { value: 0 },
    }),
    []
  );

  useFrame((state, delta) => {
    if (!meshRef.current || !matRef.current) return;
    const t = state.clock.elapsedTime;

    // One full rotation over the entire scroll
    const targetRot = reduced ? 0 : progress * Math.PI * 2;
    matRef.current.uniforms.uRotation.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uRotation.value,
      targetRot,
      0.05
    );
    matRef.current.uniforms.uTime.value = t;
    matRef.current.uniforms.uScrollVelocity.value = THREE.MathUtils.lerp(
      matRef.current.uniforms.uScrollVelocity.value,
      Math.min(Math.abs(velocity) * 0.002, 1),
      0.1
    );

    // Apply rotation to mesh
    meshRef.current.rotation.y = matRef.current.uniforms.uRotation.value;

    // Subtle idle float
    if (!reduced) {
      meshRef.current.position.y = Math.sin(t * 0.5) * 0.05;
      meshRef.current.rotation.x = Math.sin(t * 0.3) * 0.02;
    }
  });

  return (
    <mesh ref={meshRef} geometry={geometry} position={[0, 0, 0]}>
      <shaderMaterial
        ref={matRef}
        vertexShader={PRISM_VERT}
        fragmentShader={PRISM_FRAG}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}

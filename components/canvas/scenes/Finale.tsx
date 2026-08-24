"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Group, Mesh, Points } from "three";
import { RoundedBox } from "@react-three/drei";
import { POS, TIER, useStore } from "@/lib/store";
import { EMAIL } from "@/lib/data";
import {
  GLASS_FRAG,
  MOTE_FRAG,
  MOTE_VERT,
  MONO_VERT,
  PORTAL_FRAG,
  VERT_UV,
} from "../glsl";

/**
 * FINALE — transmission chamber.
 * A slowly swirling portal behind a floating glass contact card.
 * Clicking the card opens the visitor's mail client.
 */
export default function Finale() {
  const grp = useRef<Group>(null!);
  const ring = useRef<Mesh>(null!);
  const disc = useRef<Mesh>(null!);
  const cardGrp = useRef<Group>(null!);
  const hoveredRef = useRef(false);

  const portalUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  const cardUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.96 },
      uBandScale: { value: 1.4 },
      uBase: { value: [0.043, 0.066, 0.125] },
      uAccent: { value: [0.95, 0.72, 0.38] },
    }),
    [],
  );

  // Rising motes inside the chamber.
  const moteCount = TIER === "low" ? 250 : 550;
  const motes = useMemo(() => {
    const position = new Float32Array(moteCount * 3);
    const aSeed = new Float32Array(moteCount);
    const aScale = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const r = Math.sqrt(Math.random()) * 5;
      const th = Math.random() * Math.PI * 2;
      position[i * 3] = Math.cos(th) * r;
      position[i * 3 + 1] = Math.random() * 9 - 2;
      position[i * 3 + 2] = Math.sin(th) * r;
      aSeed[i] = Math.random();
      aScale[i] = 0.5 + Math.random();
    }
    return { position, aSeed, aScale };
  }, [moteCount]);

  const moteUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: TIER === "high" ? 1.6 : 2.0 },
      uOpacity: { value: 0 },
    }),
    [],
  );

  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    const s = useStore.getState();
    const skEnd = (s.ranges.skills ?? [0.68, 0.86])[1];

    grp.current.visible = s.progress > skEnd - 0.05;
    if (!grp.current.visible) return;

    portalUniforms.uTime.value = t;
    cardUniforms.uTime.value = t;
    moteUniforms.uTime.value = t;
    moteUniforms.uOpacity.value = Math.min(1, (s.progress - skEnd) * 12);

    if (ring.current) ring.current.rotation.z = t * 0.1;
    if (disc.current) disc.current.rotation.z = -t * 0.05;

    // Card idle float + hover response.
    const bob = Math.sin(t * 0.8) * 0.12;
    cardGrp.current.position.y = -0.4 + bob;
    cardGrp.current.rotation.y = 0.35 + Math.sin(t * 0.3) * 0.05;
    cardGrp.current.rotation.x = Math.sin(t * 0.23) * 0.04;
    const target = hoveredRef.current ? 1.06 : 1;
    const sc =
      cardGrp.current.scale.x +
      (target - cardGrp.current.scale.x) * Math.min(1, dt * 6);
    cardGrp.current.scale.setScalar(sc);
  });

  return (
    <group ref={grp} position={POS.finale.toArray()} visible={false}>
      {/* Portal ring + swirl disc */}
      <mesh ref={ring} position-y={0.6}>
        <torusGeometry args={[3.1, 0.05, 16, 128]} />
        <meshBasicMaterial color="#d8b26a" toneMapped={false} />
      </mesh>
      <mesh ref={disc} position-y={0.6} renderOrder={5}>
        <circleGeometry args={[3.02, 64]} />
        <shaderMaterial
          uniforms={portalUniforms}
          vertexShader={VERT_UV}
          fragmentShader={PORTAL_FRAG}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Contact card */}
      <group
        ref={cardGrp}
        position={[-2.2, -0.4, 2.5]}
        onPointerOver={(e) => {
          e.stopPropagation();
          hoveredRef.current = true;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hoveredRef.current = false;
          document.body.style.cursor = "";
        }}
        onClick={() => {
          window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Let's build a world")}`;
        }}
      >
        <RoundedBox args={[2.6, 1.5, 0.08]} radius={0.06} smoothness={4}>
          <shaderMaterial
            uniforms={cardUniforms}
            vertexShader={MONO_VERT}
            fragmentShader={GLASS_FRAG}
            transparent
          />
        </RoundedBox>
        {/* Card edge glow */}
        <mesh position-z={0.045}>
          <planeGeometry args={[2.52, 1.42]} />
          <meshBasicMaterial
            color="#d8b26a"
            transparent
            opacity={0.06}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Chamber lighting + motes */}
      <pointLight
        color="#d8b26a"
        intensity={10}
        distance={26}
        decay={2}
        position={[0, 2, 3]}
      />
      <points frustumCulled={false} renderOrder={10}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[motes.position, 3]}
          />
          <bufferAttribute attach="attributes-aSeed" args={[motes.aSeed, 1]} />
          <bufferAttribute
            attach="attributes-aScale"
            args={[motes.aScale, 1]}
          />
        </bufferGeometry>
        <shaderMaterial
          uniforms={moteUniforms}
          vertexShader={MOTE_VERT}
          fragmentShader={MOTE_FRAG}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}

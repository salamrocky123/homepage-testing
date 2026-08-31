"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Group, Mesh, MeshStandardMaterial } from "three";
import { PALETTE, POS, useStore } from "@/lib/store";
import { InkStamp } from "./stage";

const RANGE_FALLBACK: [number, number] = [0.12, 0.28];

/**
 * 01 · THE PRESS
 * A monumental abstract press built from typographic punctuation:
 * giant colon columns, an em-dash beam that slams down on a precise
 * mechanical cycle, a cobalt flywheel, and paper sheets feeding
 * through beneath the platen.
 */
export default function Core() {
  const beam = useRef<Mesh>(null!);
  const flywheel = useRef<Group>(null!);
  const sheet = useRef<Mesh>(null!);
  const flashMesh = useRef<Mesh>(null!);
  const flashMat = useRef<MeshStandardMaterial>(null!);

  const cycle = useMemo(() => {
    // Returns [beamDrop 0..1, slamFlash 0..1] for phase t in 0..1.
    return (t: number): [number, number] => {
      // fast drop 0.42-0.50, hold 0.50-0.62, rise 0.62-0.80, dwell.
      const drop =
        smooth(0.42, 0.5, t) * (1 - smooth(0.62, 0.8, t));
      const flash = Math.max(
        0,
        1 - Math.abs(t - 0.5) / 0.06
      );
      return [drop, flash];
    };
  }, []);

  useFrame((st) => {
    const time = st.clock.elapsedTime;
    const phase = (time * 0.22) % 1;
    const [drop, hit] = cycle(phase);

    // Em-dash beam: slams down mid-cycle.
    beam.current.position.y = 13.5 - drop * 7.2;

    // Flywheel: steady engineering rotation, kicked by the slam.
    flywheel.current.rotation.z -= 0.01 + drop * 0.06;

    // Paper sheet feeds through on the same cycle.
    const feed = (time * 0.22 + 0.5) % 1;
    sheet.current.position.x = -14 + feed * 28;

    // Ink flash on impact.
    flashMat.current.opacity = hit * 0.5;
    void flashMesh;
  });

  return (
    <group position={POS.core.toArray()}>
      {/* Colon columns — two giant stacked dots each */}
      {[-11, 11].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 3, 0]}>
            <sphereGeometry args={[2.2, 24, 18]} />
            <meshStandardMaterial color={PALETTE.ink} roughness={0.35} />
          </mesh>
          <mesh position={[0, 8.5, 0]}>
            <sphereGeometry args={[2.2, 24, 18]} />
            <meshStandardMaterial color={PALETTE.ink} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Em-dash beam — the platen */}
      <mesh ref={beam} position={[0, 13.5, 0]}>
        <boxGeometry args={[30, 2.6, 2.6]} />
        <meshStandardMaterial color={PALETTE.ink} roughness={0.3} metalness={0.5} />
      </mesh>
      {/* Impact flash under the beam */}
      <mesh ref={flashMesh} position={[0, 0.06, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[26, 8]} />
        <meshStandardMaterial
          ref={flashMat}
          color={PALETTE.vermilion}
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      {/* Flywheel — cobalt, spoked */}
      <group ref={flywheel} position={[16, 6.5, -4]}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[5.4, 0.55, 12, 48]} />
          <meshStandardMaterial color={PALETTE.cobalt} roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k} rotation-z={(k / 6) * Math.PI * 2}>
            <boxGeometry args={[10.2, 0.5, 0.5]} />
            <meshStandardMaterial color={PALETTE.cobalt} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Feeding paper sheet */}
      <mesh ref={sheet} position={[0, 0.08, 3]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[12, 8]} />
        <meshStandardMaterial color={PALETTE.white} roughness={0.8} />
      </mesh>

      <InkStamp
        text="NINE YEARS"
        position={[-13, 0.03, -10]}
        size={7}
        color={PALETTE.ink}
        range={RANGE_FALLBACK}
        at={0.4}
        rotation={0.06}
      />
      <InkStamp
        text="40+ WORLDS"
        position={[14, 0.03, -12]}
        size={7}
        color={PALETTE.cobalt}
        range={RANGE_FALLBACK}
        at={0.62}
        rotation={-0.05}
      />
    </group>
  );
}

/* piecewise smoothstep helper (local to this scene) */
function smooth(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0 || 1e-5)));
  return t * t * (3 - 2 * t);
}

"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  Vector3,
} from "three";
import {
  COUNTS,
  PALETTE,
  POS,
  TIER,
  clamp01,
  easeInCubic,
  localT,
  useStore,
} from "@/lib/store";
import { VESSELS } from "@/lib/data";
import { FakeShadow } from "./stage";

const scratch = new Object3D();
const tmpV = new Vector3();
const tmpV2 = new Vector3();

/** The squiggly closed circuit the toy trains run on. */
function buildTrack(): CatmullRomCurve3 {
  const pts: Vector3[] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    pts.push(
      new Vector3(Math.cos(a) * 16, 1.4 + Math.sin(k * 2.1) * 0.9, Math.sin(a) * 12)
    );
  }
  return new CatmullRomCurve3(pts, true, "catmullrom", 0.6);
}

/**
 * 06 · CIRCUIT TRAIN SET + 07 · LAUNCH PAD
 * Every technology vessel is a candy train car on a squiggly track;
 * the final chapter is a rocket pad that shakes, ignites and launches
 * as the visitor reaches the contact section.
 */
export default function NervousSignal() {
  const track = useMemo(buildTrack, []);
  const sleepers = useRef<InstancedMesh>(null!);
  const trainRefs = useRef<(Group | null)[]>([]);
  const rocket = useRef<Group>(null!);
  const flame = useRef<Mesh>(null!);
  const puffs = useRef<InstancedMesh>(null!);
  const sleeperCount = COUNTS[TIER].sleepers;
  const puffCount = COUNTS[TIER].puffs;

  // Static sleeper layout along the loop.
  useLayoutEffect(() => {
    for (let i = 0; i < sleeperCount; i++) {
      const u = i / sleeperCount;
      track.getPointAt(u, tmpV);
      track.getTangentAt(u, tmpV2);
      scratch.position.copy(tmpV);
      scratch.position.y -= 0.42;
      scratch.rotation.set(0, Math.atan2(tmpV2.x, tmpV2.z), 0);
      scratch.scale.setScalar(1);
      scratch.updateMatrix();
      sleepers.current.setMatrixAt(i, scratch.matrix);
    }
    sleepers.current.instanceMatrix.needsUpdate = true;
  }, [track, sleeperCount]);

  useFrame((st) => {
    const time = st.clock.elapsedTime;

    // Trains: one candy car per technology, spaced around the loop.
    VESSELS.forEach((v, i) => {
      const g = trainRefs.current[i];
      if (!g) return;
      const u = (time * (0.016 + (i % 4) * 0.002) + i / VESSELS.length) % 1;
      track.getPointAt(u, tmpV);
      track.getPointAt((u + 0.02) % 1, tmpV2);
      g.position.copy(tmpV);
      g.position.y += 0.62 + Math.sin(time * 3 + i) * 0.06;
      g.lookAt(tmpV2.x, g.position.y, tmpV2.z);
    });

    // Rocket choreography across the final chapter:
    // idle -> pre-launch shake (0.3-0.55) -> ignition & liftoff (0.55-1).
    const s = useStore.getState();
    const t = localT(s.progress, s.ranges.signal ?? [0.88, 1]);
    const shake = clamp01((t - 0.3) / 0.2) * (1 - clamp01((t - 0.5) / 0.08));
    const launch = easeInCubic(clamp01((t - 0.55) / 0.45));
    rocket.current.position.y = 1.2 + launch * 52;
    rocket.current.position.x = Math.sin(time * 55) * 0.06 * shake;
    rocket.current.rotation.z = Math.sin(time * 47) * 0.02 * shake;
    const flameOn = launch > 0 && launch < 1;
    flame.current.visible = flameOn;
    if (flameOn) {
      flame.current.scale.set(1, 0.9 + Math.sin(time * 32) * 0.35, 1);
    }

    // Launch smoke puffs ringing the pad.
    for (let i = 0; i < puffCount; i++) {
      const ph = i / puffCount;
      const k = launch * 2.4 - ph * 0.9;
      if (k > 0 && k < 1) {
        const a = ph * Math.PI * 2;
        scratch.position.set(
          Math.cos(a) * (1.6 + k * 4),
          0.6 + k * 2.2,
          Math.sin(a) * (1.6 + k * 4)
        );
        scratch.scale.setScalar(k * (1.6 + ph));
      } else {
        scratch.scale.setScalar(0);
      }
      scratch.rotation.set(0, 0, 0);
      scratch.updateMatrix();
      puffs.current.setMatrixAt(i, scratch.matrix);
    }
    puffs.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      {/* ============ 06 · CIRCUIT TRAIN SET ============ */}
      <group position={POS.nervous.toArray()}>
        <FakeShadow size={20} opacity={0.35} />
        {/* Squiggly track */}
        <mesh>
          <tubeGeometry args={[track, 240, 0.34, 10, true]} />
          <meshStandardMaterial color={PALETTE.bg} roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.42, 0]}>
          <tubeGeometry args={[track, 240, 0.14, 8, true]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
        </mesh>
        <instancedMesh
          ref={sleepers}
          args={[undefined!, undefined!, sleeperCount]}
          frustumCulled={false}
        >
          <boxGeometry args={[2.2, 0.14, 0.8]} />
          <meshStandardMaterial color={PALETTE.peach} roughness={0.6} />
        </instancedMesh>
        {/* One candy car per technology vessel */}
        {VESSELS.map((v, i) => (
          <group
            key={v.name}
            ref={(el) => {
              trainRefs.current[i] = el;
            }}
          >
            <mesh position={[0, 0.55, 0]}>
              <boxGeometry args={[2, 1.3, 3.4]} />
              <meshStandardMaterial color={v.color} roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.45, -0.4]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.75, 0.75, 1.6, 14]} />
              <meshStandardMaterial color={PALETTE.panel} roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.5, 1.1]}>
              <cylinderGeometry args={[0.16, 0.22, 0.7, 10]} />
              <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
            </mesh>
            {[
              [-0.85, 1.1],
              [0.85, 1.1],
              [-0.85, -1.1],
              [0.85, -1.1],
            ].map(([x, z], w) => (
              <mesh key={w} position={[x, -0.15, z]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.3, 0.3, 0.22, 12]} />
                <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* ============ 07 · LAUNCH PAD ============ */}
      <group position={POS.signal.toArray()}>
        <FakeShadow size={11} />
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[8, 8.6, 1.2, 36]} />
          <meshStandardMaterial color={PALETTE.sun} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.25, 0]}>
          <cylinderGeometry args={[2.2, 2.2, 0.24, 24]} />
          <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
        </mesh>

        <group ref={rocket} position={[0, 1.2, 0]}>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[1.1, 1.2, 3.6, 24]} />
            <meshStandardMaterial color={PALETTE.panel} roughness={0.3} />
          </mesh>
          <mesh position={[0, 5, 0]}>
            <coneGeometry args={[1.1, 1.8, 24]} />
            <meshStandardMaterial color={PALETTE.coral} roughness={0.35} />
          </mesh>
          <mesh position={[0, 3.4, 1.02]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.42, 0.12, 10, 24]} />
            <meshStandardMaterial color={PALETTE.sky} roughness={0.3} />
          </mesh>
          {[0, 1, 2].map((f) => (
            <mesh
              key={f}
              position={[
                Math.sin((f / 3) * Math.PI * 2) * 1.25,
                0.9,
                Math.cos((f / 3) * Math.PI * 2) * 1.25,
              ]}
              rotation-y={-(f / 3) * Math.PI * 2}
            >
              <boxGeometry args={[0.22, 1.6, 1.3]} />
              <meshStandardMaterial color={PALETTE.ink} roughness={0.5} />
            </mesh>
          ))}
          <mesh ref={flame} position={[0, -1.6, 0]} rotation-x={Math.PI} visible={false}>
            <coneGeometry args={[0.85, 2.4, 14]} />
            <meshStandardMaterial
              color="#FFB347"
              emissive="#FF8C42"
              emissiveIntensity={2.2}
              roughness={0.4}
            />
          </mesh>
        </group>

        <instancedMesh
          ref={puffs}
          args={[undefined!, undefined!, puffCount]}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#F2E9DB" roughness={1} />
        </instancedMesh>
      </group>
    </>
  );
}




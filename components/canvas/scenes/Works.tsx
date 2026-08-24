"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  Object3D,
  ShaderMaterial,
  Vector3,
} from "three";
import { COUNTS, POS, TIER, useStore } from "@/lib/store";
import {
  ATMO_FRAG,
  IRIDESCENT_FRAG,
  NOISE3,
  PLANET_FRAG,
  PLANET_VERT,
  VERT_UV,
} from "../glsl";

/* ------------------------------------------------------------------ */
/* Island — shared shell: hover glow, click → case study, chapter       */
/* visibility window, idle bob, gentle scale response.                  */
/* ------------------------------------------------------------------ */
function Island({ id, children }: { id: string; children: React.ReactNode }) {
  const grp = useRef<Group>(null!);
  const hovered = useStore((s) => s.hovered === id);

  useLayoutEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  useFrame((st, dt) => {
    const s = useStore.getState();
    const r = s.ranges[id];
    if (!r) return;
    // Only render while the camera is anywhere near this chapter.
    grp.current.visible = s.progress > r[0] - 0.07 && s.progress < r[1] + 0.06;
    if (!grp.current.visible) return;

    const target = hovered ? 1.045 : 1;
    const sc = MathUtils.damp(grp.current.scale.x, target, 6, dt);
    grp.current.scale.setScalar(sc);
    grp.current.position.y =
      POS[id as keyof typeof POS].y +
      Math.sin(st.clock.elapsedTime * 0.6 + POS.p1.x) * 0.22;
  });

  return (
    <group ref={grp} position={POS[id as keyof typeof POS].toArray()}>
      <group
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          useStore.getState().setHovered(id);
        }}
        onPointerOut={() => useStore.getState().setHovered(null)}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          useStore
            .getState()
            .openProject(id, e.nativeEvent.clientX, e.nativeEvent.clientY);
        }}
      >
        {/* Invisible oversized hit-disc → generous hover/touch target.
            Lives INSIDE the interactive group so taps actually register. */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
          <circleGeometry args={[8.4, 48]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
        {children}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Platform — dark metallic disc + emissive rim rings + accent light.   */
/* ------------------------------------------------------------------ */
function Platform({ accent }: { accent: string }) {
  const ring = useRef<Mesh>(null!);
  useFrame((st) => {
    if (ring.current) ring.current.rotation.z = st.clock.elapsedTime * 0.15;
  });
  return (
    <group>
      <mesh position-y={-0.26}>
        <cylinderGeometry args={[6.4, 6.9, 0.5, 64]} />
        <meshStandardMaterial
          color="#0c0e15"
          metalness={0.9}
          roughness={0.38}
          envMapIntensity={1.2}
        />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.012}>
        <torusGeometry args={[5.9, 0.02, 8, 128]} />
        <meshBasicMaterial
          color={accent}
          toneMapped={false}
          transparent
          opacity={0.85}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.008}>
        <torusGeometry args={[4.1, 0.012, 8, 96]} />
        <meshBasicMaterial
          color="#7fd4ff"
          toneMapped={false}
          transparent
          opacity={0.28}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight
        color={accent}
        intensity={5}
        distance={16}
        decay={2}
        position={[0, 1.6, 0]}
      />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* AURORA — six thin-film iridescent panels around a spinning gem.      */
/* ------------------------------------------------------------------ */
function Aurora() {
  const accent = "#d8b26a";
  const gem = useRef<Mesh>(null!);

  // One material per panel so each has its own phase offset.
  const mats = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const m = new ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uPhase: { value: i * 1.047 },
            uHover: { value: 0 },
            uAccent: { value: new Color(accent) },
          },
          vertexShader: VERT_UV,
          fragmentShader: IRIDESCENT_FRAG,
          side: DoubleSide,
          transparent: true,
          depthWrite: false,
        });
        return m;
      }),
    [],
  );

  useFrame((st, dt) => {
    const hov = useStore.getState().hovered === "p1" ? 1 : 0;
    mats.forEach((m) => {
      m.uniforms.uTime.value = st.clock.elapsedTime;
      m.uniforms.uHover.value = MathUtils.damp(
        m.uniforms.uHover.value,
        hov,
        6,
        dt,
      );
    });
    if (gem.current) {
      gem.current.rotation.y = st.clock.elapsedTime * 0.7;
      gem.current.rotation.x = Math.sin(st.clock.elapsedTime * 0.4) * 0.3;
    }
  });

  return (
    <group>
      <Platform accent={accent} />
      {mats.map((m, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            material={m}
            renderOrder={5}
            position={[Math.cos(a) * 4.4, 2.3, Math.sin(a) * 4.4]}
            rotation-y={Math.atan2(-Math.cos(a), -Math.sin(a))}
          >
            <planeGeometry args={[2.5, 3.4]} />
          </mesh>
        );
      })}
      <mesh ref={gem} position-y={2.3}>
        <octahedronGeometry args={[0.95, 0]} />
        <meshStandardMaterial
          color="#151009"
          emissive={accent}
          emissiveIntensity={1.5}
          metalness={0.2}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* NEURAL CANVAS — instanced cube field waving under a sine ocean;      */
/* the pointer injects a radial ripple. Colors baked per-instance once. */
/* ------------------------------------------------------------------ */
function NeuralGrid() {
  const n = COUNTS[TIER].grid;
  const count = n * n;
  const grp = useRef<Group>(null!);
  const mesh = useRef<InstancedMesh>(null!);
  const dummy = useMemo(() => new Object3D(), []);
  const col = useMemo(() => new Color(), []);
  const mouse = useRef(new Vector3(999, 0, 999));

  // Bake a static base gradient across the grid (instanceColor).
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const cA = new Color("#131a2a");
    const cB = new Color("#2c5a78");
    for (let i = 0; i < count; i++) {
      const x = i % n;
      const z = (i / n) | 0;
      col.lerpColors(cA, cB, (x + z) / (2 * n));
      m.setColorAt(i, col);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [count, n, col]);

  useFrame((st) => {
    const m = mesh.current;
    if (!m || !grp.current.visible) return;
    const t = st.clock.elapsedTime;
    const SP = 7.6 / n;
    const mx = mouse.current.x;
    const mz = mouse.current.z;
    let idx = 0;
    for (let iz = 0; iz < n; iz++) {
      for (let ix = 0; ix < n; ix++) {
        const x = (ix - (n - 1) / 2) * SP;
        const z = (iz - (n - 1) / 2) * SP;
        let h =
          0.55 * Math.sin(x * 0.55 + t * 1.1) * Math.cos(z * 0.55 + t * 0.9);
        const dx = x - mx;
        const dz = z - mz;
        const d = Math.sqrt(dx * dx + dz * dz);
        h += Math.exp(-d * 0.9) * Math.sin(d * 3.0 - t * 5.0) * 0.9;
        dummy.position.set(x, 1.15 + h, z);
        dummy.scale.setScalar(1 + h * 0.12);
        dummy.updateMatrix();
        m.setMatrixAt(idx++, dummy.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <group
      ref={grp}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        mouse.current.copy(e.point);
        grp.current.worldToLocal(mouse.current);
      }}
      onPointerLeave={() => mouse.current.set(999, 0, 999)}
    >
      <Platform accent="#7fd4ff" />
      <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial
          color="#ffffff"
          metalness={0.55}
          roughness={0.35}
          envMapIntensity={1.1}
        />
      </instancedMesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* ORBITAL — noise-displaced planet (derivative normals), additive      */
/* atmosphere shell, two instanced debris rings, two inclined moons.    */
/* ------------------------------------------------------------------ */
function Orbital() {
  const planetUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIce: { value: new Color("#7fd4ff") },
      uGold: { value: new Color("#d8b26a") },
    }),
    [],
  );

  const ringDefs = useMemo(
    () =>
      [
        { count: 80, radius: 3.3, speed: 0.25, tilt: [0.5, 0, -0.35] as const },
        {
          count: 60,
          radius: 4.2,
          speed: -0.18,
          tilt: [-0.32, 0, 0.42] as const,
        },
      ].map((def) => ({
        ...def,
        wobble: Array.from(
          { length: def.count },
          () => (Math.random() - 0.5) * 0.3,
        ),
        scale: Array.from(
          { length: def.count },
          () => 0.6 + Math.random() * 0.9,
        ),
      })),
    [],
  );

  const ringRefs = useRef<(InstancedMesh | null)[]>([]);
  const moonPivots = useRef<(Group | null)[]>([]);
  const dummy = useMemo(() => new Object3D(), []);

  useFrame((st) => {
    const t = st.clock.elapsedTime;
    planetUniforms.uTime.value = t;
    ringDefs.forEach((def, di) => {
      const im = ringRefs.current[di];
      if (!im || !im.parent?.visible) return;
      for (let i = 0; i < def.count; i++) {
        const a = (i / def.count) * Math.PI * 2 + t * def.speed;
        dummy.position.set(
          Math.cos(a) * def.radius,
          def.wobble[i] * Math.sin(a * 3),
          Math.sin(a) * def.radius,
        );
        dummy.rotation.set(a, a * 0.7, 0);
        dummy.scale.setScalar(def.scale[i]);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    });
    if (moonPivots.current[0]) moonPivots.current[0].rotation.y = t * 0.35;
    if (moonPivots.current[1]) moonPivots.current[1].rotation.y = -t * 0.22;
  });

  return (
    <group>
      <Platform accent="#9fffcf" />
      {/* Planet */}
      <mesh position-y={2.4}>
        <sphereGeometry args={[2.1, 48, 48]} />
        <shaderMaterial
          uniforms={planetUniforms}
          vertexShader={PLANET_VERT}
          fragmentShader={PLANET_FRAG}
        />
      </mesh>
      {/* Atmosphere halo */}
      <mesh position-y={2.4} scale={1.14} renderOrder={4}>
        <sphereGeometry args={[2.1, 32, 32]} />
        <shaderMaterial
          uniforms={{ uIce: { value: new Color("#7fd4ff") } }}
          vertexShader={VERT_UV}
          fragmentShader={ATMO_FRAG}
          side={DoubleSide}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </mesh>
      {/* Debris rings */}
      {ringDefs.map((def, di) => (
        <group
          key={di}
          rotation={[def.tilt[0], def.tilt[1], def.tilt[2]]}
          position-y={2.4}
        >
          <instancedMesh
            ref={(el) => {
              ringRefs.current[di] = el;
            }}
            args={[undefined, undefined, def.count]}
          >
            <tetrahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial
              color="#39424f"
              metalness={0.85}
              roughness={0.3}
              envMapIntensity={1.3}
            />
          </instancedMesh>
        </group>
      ))}
      {/* Moons */}
      <group rotation={[0.4, 0, 0.2]}>
        <group
          ref={(el) => {
            moonPivots.current[0] = el;
          }}
        >
          <mesh position={[3.0, 0, 0]}>
            <sphereGeometry args={[0.17, 16, 16]} />
            <meshStandardMaterial
              color="#8b93a3"
              metalness={0.4}
              roughness={0.6}
            />
          </mesh>
        </group>
      </group>
      <group rotation={[-0.5, 0, -0.3]}>
        <group
          ref={(el) => {
            moonPivots.current[1] = el;
          }}
        >
          <mesh position={[3.9, 0, 0]}>
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial
              color="#aab2c0"
              metalness={0.4}
              roughness={0.6}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function Works() {
  return (
    <group>
      <Island id="p1">
        <Aurora />
      </Island>
      <Island id="p2">
        <NeuralGrid />
      </Island>
      <Island id="p3">
        <Orbital />
      </Island>
    </group>
  );
}

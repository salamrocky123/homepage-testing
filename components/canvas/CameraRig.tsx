"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { POS, frame, useStore } from "@/lib/store";

type Key = { p: number; pos: Vector3; tgt: Vector3; amp: number };
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/**
 * Cinematic camera path.
 *
 * Keys are expressed as (chapter, localT) pairs so they re-anchor to the
 * real DOM layout whenever ranges are re-measured. The path:
 *   wide void → drift in → orbit monolith (3/4 → side → frontal close)
 *   → sweep right into Aurora → arc around it
 *   → cross left to Neural Canvas → arc
 *   → rise to Orbital → arc
 *   → descend into the Forge → half-orbit → push close
 *   → glide to the Portal → slow final dolly onto the contact card.
 * `amp` is mouse-parallax amplitude per key (wide shots float more).
 */
function buildKeys(R: Record<string, [number, number]>): Key[] {
  const seg = (c: string, t: number) => {
    const r = R[c] ?? [0, 1];
    return r[0] + (r[1] - r[0]) * t;
  };
  const { mono, p1, p2, p3, forge, finale } = POS;
  const card = finale.clone().add(V(-2.2, -0.4, 2.5)); // contact card focus
  return [
    { p: 0.0, pos: V(0, 0.6, 30), tgt: V(0, 0.8, 0), amp: 1.0 },
    { p: seg("hero", 0.94), pos: V(0, 1.4, 21), tgt: V(0, 1.2, -6), amp: 0.9 },

    { p: seg("genesis", 0.22), pos: mono.clone().add(V(10, 2.6, 14)), tgt: mono.clone(), amp: 0.7 },
    { p: seg("genesis", 0.5), pos: mono.clone().add(V(-9, 3.4, 6)), tgt: mono.clone(), amp: 0.6 },
    { p: seg("genesis", 0.96), pos: mono.clone().add(V(0.5, 0.9, 11.5)), tgt: mono.clone(), amp: 0.5 },

    { p: seg("p1", 0.35), pos: p1.clone().add(V(11, 3, 10)), tgt: p1.clone(), amp: 0.55 },
    { p: seg("p1", 0.62), pos: p1.clone().add(V(-6, 1.6, 8)), tgt: p1.clone(), amp: 0.5 },
    { p: seg("p1", 0.97), pos: p1.clone().add(V(3, 0.8, 11)), tgt: p1.clone().add(V(0, 0.5, -2)), amp: 0.5 },

    { p: seg("p2", 0.35), pos: p2.clone().add(V(-10, 2.5, 9)), tgt: p2.clone(), amp: 0.55 },
    { p: seg("p2", 0.62), pos: p2.clone().add(V(7, 1.8, 8)), tgt: p2.clone(), amp: 0.5 },
    { p: seg("p2", 0.97), pos: p2.clone().add(V(-2, 1, 10.5)), tgt: p2.clone(), amp: 0.5 },

    { p: seg("p3", 0.35), pos: p3.clone().add(V(9, 3.5, 9)), tgt: p3.clone(), amp: 0.55 },
    { p: seg("p3", 0.62), pos: p3.clone().add(V(-7, 2.2, 7.5)), tgt: p3.clone(), amp: 0.5 },
    { p: seg("p3", 0.97), pos: p3.clone().add(V(0, 1.2, 10)), tgt: p3.clone(), amp: 0.5 },

    { p: seg("skills", 0.3), pos: forge.clone().add(V(0, 3.5, 17)), tgt: forge.clone(), amp: 0.5 },
    { p: seg("skills", 0.62), pos: forge.clone().add(V(6, 2, 12)), tgt: forge.clone(), amp: 0.45 },
    { p: seg("skills", 0.97), pos: forge.clone().add(V(0, 1.8, 9.5)), tgt: forge.clone(), amp: 0.4 },

    { p: seg("finale", 0.25), pos: finale.clone().add(V(0, 2, 15)), tgt: finale.clone().add(V(0, 0.6, 0)), amp: 0.45 },
    { p: seg("finale", 0.6), pos: finale.clone().add(V(-1.5, 1.7, 10.5)), tgt: card, amp: 0.4 },
    { p: 1.0, pos: finale.clone().add(V(-0.8, 1.6, 8.6)), tgt: card, amp: 0.35 },
  ];
}

export default function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const ranges = useStore((s) => s.ranges);
  const reduced = useStore((s) => s.reducedMotion);

  const { posCurve, tgtCurve, amps, anchors } = useMemo(() => {
    const keys = buildKeys(ranges);
    keys[0].p = 0;
    keys[keys.length - 1].p = 1;
    return {
      posCurve: new CatmullRomCurve3(keys.map((k) => k.pos), false, "centripetal"),
      tgtCurve: new CatmullRomCurve3(keys.map((k) => k.tgt), false, "centripetal"),
      amps: keys.map((k) => k.amp),
      anchors: keys.map((k) => k.p),
    };
  }, [ranges]);

  // Normalized pointer for parallax (window-level so overlay never blocks it).
  const ptr = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const f = (e: PointerEvent) => {
      ptr.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", f);
    return () => window.removeEventListener("pointermove", f);
  }, []);

  // Preallocated scratch — zero GC pressure in the frame loop.
  const tmp = useRef({
    pos: new Vector3(),
    tgt: new Vector3(),
    desired: new Vector3(),
    right: new Vector3(),
    up: new Vector3(),
  });
  const cur = useRef({ fov: 42, amp: 1 });
  const first = useRef(true);

  useFrame((state, dt) => {
    const st = useStore.getState();
    const p = MathUtils.clamp(st.progress, 0, 1);

    // Map global progress → curve parameter u via chapter anchors.
    let i = 0;
    while (i < anchors.length - 2 && p > anchors[i + 1]) i++;
    const span = Math.max(1e-5, anchors[i + 1] - anchors[i]);
    const tl = MathUtils.clamp((p - anchors[i]) / span, 0, 1);
    const u = (i + tl) / (anchors.length - 1);

    posCurve.getPoint(u, tmp.current.pos);
    tgtCurve.getPoint(u, tmp.current.tgt);

    const ampTarget = MathUtils.lerp(
      amps[i],
      amps[Math.min(i + 1, amps.length - 1)],
      tl
    );
    cur.current.amp = MathUtils.damp(cur.current.amp, ampTarget, 3, dt);

    // Parallax offset in camera-local space (right/up columns of matrix).
    const mx = reduced ? 0 : ptr.current.x;
    const my = reduced ? 0 : ptr.current.y;
    tmp.current.right.setFromMatrixColumn(camera.matrix, 0);
    tmp.current.up.setFromMatrixColumn(camera.matrix, 1);
    tmp.current.desired
      .copy(tmp.current.pos)
      .addScaledVector(tmp.current.right, mx * cur.current.amp)
      .addScaledVector(tmp.current.up, -my * cur.current.amp * 0.6);

    if (first.current) {
      camera.position.copy(tmp.current.desired);
      first.current = false;
    } else {
      // Exponential damping = framerate-independent smoothing.
      camera.position.lerp(tmp.current.desired, 1 - Math.exp(-3.4 * dt));
    }

    // Look target with slight mouse lead + idle breathing (world feels alive).
    const breath = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.35) * 0.06;
    tmp.current.tgt.x += mx * cur.current.amp * 0.5 + breath;
    tmp.current.tgt.y += -my * cur.current.amp * 0.3 + Math.cos(state.clock.elapsedTime * 0.29) * 0.05;
    camera.lookAt(tmp.current.tgt);
    camera.rotateZ(-mx * 0.035); // subtle banking

    // Velocity-reactive FOV + hyperdrive easter egg punch.
    const hyper = st.hyperdriveUntil > performance.now() ? 1 : 0;
    const targetFov = 42 + Math.min(Math.abs(st.velocity) * 0.22, 9) + hyper * 16;
    cur.current.fov = MathUtils.damp(cur.current.fov, targetFov, 4, dt);
    if (Math.abs(camera.fov - cur.current.fov) > 0.01) {
      camera.fov = cur.current.fov;
      camera.updateProjectionMatrix();
    }

    // Publish look-target distance for DepthOfField (read in Effects).
    frame.target.copy(tmp.current.tgt);
  });

  return null;
}

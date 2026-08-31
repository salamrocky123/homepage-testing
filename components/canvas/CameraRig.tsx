"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { POS, frame, useStore } from "@/lib/store";

type Key = { p: number; pos: Vector3; tgt: Vector3; amp: number };
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/**
 * Springy toy-track dolly.
 *
 * The camera rides a dolly car through the daylight soundstage: high
 * over the toybox as its lid opens -> slow orbit of the gumball hub ->
 * stop by each playset -> swooping flight over the circuit train ->
 * decelerate onto the hill overlooking the launch pad. Everything is
 * damped with springy overshoot; fast scrolls punch the FOV like a
 * zoom burst on a toy camera.
 */
function buildKeys(R: Record<string, [number, number]>): Key[] {
  const seg = (c: string, t: number) => {
    const r = R[c] ?? [0, 1];
    return r[0] + (r[1] - r[0]) * t;
  };
  const { core, o1, o2, o3, o4, nervous, signal } = POS;
  const card = signal.clone().add(V(-1.4, 0.8, 5)); // contact card focus
  return [
    // — The Toybox Lid: arrive high, dive toward the box as it opens
    { p: 0.0, pos: V(0, 7, 30), tgt: V(0, 4, 0), amp: 1.0 },
    { p: seg("membrane", 0.45), pos: V(4, 6, 20), tgt: V(0, 4.5, -2), amp: 0.85 },
    { p: seg("membrane", 0.9), pos: V(0, 5, 11), tgt: core.clone(), amp: 0.55 },

    // — The Gumball Hub: slow half-orbit of the machine
    { p: seg("core", 0.3), pos: core.clone().add(V(11, 3, 12)), tgt: core.clone().add(V(0, 4, 0)), amp: 0.6 },
    { p: seg("core", 0.6), pos: core.clone().add(V(-10, 4, 10)), tgt: core.clone().add(V(0, 4, 0)), amp: 0.55 },
    { p: seg("core", 0.95), pos: core.clone().add(V(-3, 2, 14)), tgt: o1.clone(), amp: 0.5 },

    // — Block Library
    { p: seg("o1", 0.35), pos: o1.clone().add(V(11, 5, 11)), tgt: o1.clone().add(V(0, 2.5, 0)), amp: 0.55 },
    { p: seg("o1", 0.8), pos: o1.clone().add(V(-7, 3.5, 10)), tgt: o1.clone().add(V(0, 2, 0)), amp: 0.5 },

    // — Ball Pit
    { p: seg("o2", 0.35), pos: o2.clone().add(V(-10, 5, 10)), tgt: o2.clone().add(V(0, 1.5, 0)), amp: 0.55 },
    { p: seg("o2", 0.8), pos: o2.clone().add(V(7, 4, 9)), tgt: o2.clone().add(V(0, 1.2, 0)), amp: 0.5 },

    // — Slide World (raised)
    { p: seg("o3", 0.35), pos: o3.clone().add(V(9, 2, 12)), tgt: o3.clone().add(V(0, 1.5, 0)), amp: 0.55 },
    { p: seg("o3", 0.8), pos: o3.clone().add(V(-6, 1, 10)), tgt: o3.clone().add(V(0, 1, 0)), amp: 0.5 },

    // — Greenhouse Playset
    { p: seg("o4", 0.35), pos: o4.clone().add(V(-9, 4, 11)), tgt: o4.clone().add(V(0, 3, 0)), amp: 0.55 },
    { p: seg("o4", 0.85), pos: o4.clone().add(V(3, 3, 10)), tgt: nervous.clone().add(V(0, 1.5, 0)), amp: 0.5 },

    // — Circuit Train: swooping flight over the loop
    { p: seg("nervous", 0.3), pos: nervous.clone().add(V(7, 4, 17)), tgt: nervous.clone().add(V(0, 1.5, 0)), amp: 0.6 },
    { p: seg("nervous", 0.6), pos: nervous.clone().add(V(-6, 3, 9)), tgt: nervous.clone().add(V(0, 1.5, -14)), amp: 0.65 },
    { p: seg("nervous", 0.9), pos: nervous.clone().add(V(0, 2.5, 5)), tgt: signal.clone().add(V(0, 2, 0)), amp: 0.55 },

    // — Launch Pad: decelerate, then watch the launch from the hill
    { p: seg("signal", 0.45), pos: signal.clone().add(V(0, 2.5, 13)), tgt: signal.clone().add(V(0, 3, 0)), amp: 0.45 },
    { p: 1.0, pos: card.clone().add(V(0.8, 1.6, 6.5)), tgt: card, amp: 0.35 },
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
  const cur = useRef({ fov: 45, amp: 1 });
  const first = useRef(true);

  useFrame((state, dt) => {
    const st = useStore.getState();
    const p = MathUtils.clamp(st.progress, 0, 1);

    // Map global progress -> curve parameter u via chapter anchors.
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
    cur.current.amp = MathUtils.damp(cur.current.amp, ampTarget, 4, dt);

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
      // Springy dolly — snappier than the old cinematic drift.
      camera.position.lerp(tmp.current.desired, 1 - Math.exp(-4.6 * dt));
    }

    // Look target with slight mouse lead + idle wobble (the set is alive).
    const wob = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.5) * 0.06;
    tmp.current.tgt.x += mx * cur.current.amp * 0.5 + wob;
    tmp.current.tgt.y +=
      -my * cur.current.amp * 0.3 + Math.cos(state.clock.elapsedTime * 0.42) * 0.05;
    camera.lookAt(tmp.current.tgt);
    camera.rotateZ(-mx * 0.04); // playful banking

    // Velocity-reactive FOV — fast scrolls feel like a zoom-burst toy cam.
    const targetFov = 45 + Math.min(Math.abs(st.velocity) * 0.2, 8);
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


"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { POS, frame, useStore } from "@/lib/store";

type Key = { p: number; pos: Vector3; tgt: Vector3; amp: number };
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

/**
 * The press-track dolly.
 *
 * Mechanical camera work: hard lateral tracks, slow push-ins, stamp-in
 * stops — none of the old swooping. Fast scrolls still punch the FOV,
 * like a press lurching under torque.
 */
function buildKeys(R: Record<string, [number, number]>): Key[] {
  const seg = (c: string, t: number) => {
    const r = R[c] ?? [0, 1];
    return r[0] + (r[1] - r[0]) * t;
  };
  const { core, o1, o2, o3, o4, nervous, signal } = POS;
  const poster = signal.clone().add(V(0, 10, 0));
  return [
    // — The Composing Stick: high, centered on the assembling name
    { p: 0.0, pos: V(0, 8, 26), tgt: V(0, 9, 0), amp: 0.7 },
    { p: seg("membrane", 0.5), pos: V(9, 7, 17), tgt: V(0, 8.5, 0), amp: 0.55 },
    { p: seg("membrane", 0.95), pos: V(0, 6, 11), tgt: core.clone().add(V(0, 6, 0)), amp: 0.45 },

    // — The Press: slow push-in, then a hard lateral track
    { p: seg("core", 0.35), pos: core.clone().add(V(12, 3, 10)), tgt: core.clone().add(V(0, 7, 0)), amp: 0.5 },
    { p: seg("core", 0.7), pos: core.clone().add(V(-12, 4, 9)), tgt: core.clone().add(V(0, 7, 0)), amp: 0.45 },
    { p: seg("core", 0.95), pos: core.clone().add(V(0, 2, 13)), tgt: o1.clone(), amp: 0.4 },

    // — The Editions: frontal, slight lateral drift per poster
    { p: seg("o1", 0.4), pos: o1.clone().add(V(0, 5, 13)), tgt: o1.clone().add(V(0, 6, 0)), amp: 0.45 },
    { p: seg("o1", 0.85), pos: o1.clone().add(V(4, 4, 12)), tgt: o1.clone().add(V(0, 6, 0)), amp: 0.4 },
    { p: seg("o2", 0.4), pos: o2.clone().add(V(-3, 4.5, 13)), tgt: o2.clone().add(V(0, 6, 0)), amp: 0.45 },
    { p: seg("o2", 0.85), pos: o2.clone().add(V(5, 4, 12)), tgt: o2.clone().add(V(0, 6, 0)), amp: 0.4 },
    { p: seg("o3", 0.4), pos: o3.clone().add(V(6, 3, 13)), tgt: o3.clone().add(V(0, 6, 0)), amp: 0.45 },
    { p: seg("o3", 0.85), pos: o3.clone().add(V(-5, 4, 12)), tgt: o3.clone().add(V(0, 6, 0)), amp: 0.4 },
    { p: seg("o4", 0.4), pos: o4.clone().add(V(0, 4.5, 13)), tgt: o4.clone().add(V(0, 6, 0)), amp: 0.45 },
    { p: seg("o4", 0.85), pos: o4.clone().add(V(4, 4, 12)), tgt: nervous.clone().add(V(0, 3, 0)), amp: 0.4 },

    // — The Type Cases: track along the case wall
    { p: seg("nervous", 0.3), pos: nervous.clone().add(V(12, 4, 13)), tgt: nervous.clone().add(V(0, 3.5, 0)), amp: 0.5 },
    { p: seg("nervous", 0.65), pos: nervous.clone().add(V(-12, 4, 11)), tgt: nervous.clone().add(V(0, 3.5, 0)), amp: 0.5 },
    { p: seg("nervous", 0.92), pos: nervous.clone().add(V(0, 3, 7)), tgt: signal.clone().add(V(0, 4, 0)), amp: 0.4 },

    // — The Print Run: dead-center frontal, pull back as the poster prints
    { p: seg("signal", 0.5), pos: signal.clone().add(V(0, 7, 15)), tgt: poster, amp: 0.35 },
    { p: 1.0, pos: signal.clone().add(V(0, 8, 22)), tgt: poster, amp: 0.3 },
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

  const ptr = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const f = (e: PointerEvent) => {
      ptr.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", f);
    return () => window.removeEventListener("pointermove", f);
  }, []);

  const tmp = useRef({
    pos: new Vector3(),
    tgt: new Vector3(),
    desired: new Vector3(),
    right: new Vector3(),
    up: new Vector3(),
  });
  const cur = useRef({ fov: 44, amp: 0.7 });
  const first = useRef(true);

  useFrame((state, dt) => {
    const st = useStore.getState();
    const p = MathUtils.clamp(st.progress, 0, 1);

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
    cur.current.amp = MathUtils.damp(cur.current.amp, ampTarget, 5, dt);

    const mx = reduced ? 0 : ptr.current.x;
    const my = reduced ? 0 : ptr.current.y;
    tmp.current.right.setFromMatrixColumn(camera.matrix, 0);
    tmp.current.up.setFromMatrixColumn(camera.matrix, 1);
    tmp.current.desired
      .copy(tmp.current.pos)
      .addScaledVector(tmp.current.right, mx * cur.current.amp)
      .addScaledVector(tmp.current.up, -my * cur.current.amp * 0.5);

    if (first.current) {
      camera.position.copy(tmp.current.desired);
      first.current = false;
    } else {
      // Snappier than the old drift — the dolly answers like a machine.
      camera.position.lerp(tmp.current.desired, 1 - Math.exp(-6 * dt));
    }

    const lead = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.4) * 0.04;
    tmp.current.tgt.x += mx * cur.current.amp * 0.4 + lead;
    tmp.current.tgt.y += -my * cur.current.amp * 0.25;
    camera.lookAt(tmp.current.tgt);
    camera.rotateZ(-mx * 0.015); // almost no banking — print-plate level

    const targetFov = 44 + Math.min(Math.abs(st.velocity) * 0.16, 6);
    cur.current.fov = MathUtils.damp(cur.current.fov, targetFov, 4, dt);
    if (Math.abs(camera.fov - cur.current.fov) > 0.01) {
      camera.fov = cur.current.fov;
      camera.updateProjectionMatrix();
    }

    frame.target.copy(tmp.current.tgt);
  });

  return null;
}


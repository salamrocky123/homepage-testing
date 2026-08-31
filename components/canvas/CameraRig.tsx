"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { frame, useStore } from "@/lib/store";

const CENTER = new Vector3(0, 7.5, 0);
/** Orbit radius per life — numerals come close, FIN pulls far back. */
const RADII = [26, 24, 21, 21, 21, 21, 26, 31];
const ORDER = ["membrane", "core", "o1", "o2", "o3", "o4", "nervous", "signal"];

/**
 * The still-camera rig.
 *
 * The camera is bolted to the pressroom floor: a slow orbital drift,
 * mouse parallax, and a breathing dolly radius per chapter. All the
 * drama belongs to the monolith — the camera just watches.
 */
export default function CameraRig() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const reduced = useStore((s) => s.reducedMotion);

  const ptr = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const f = (e: PointerEvent) => {
      ptr.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      ptr.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", f);
    return () => window.removeEventListener("pointermove", f);
  }, []);

  const cur = useRef({
    radius: 26,
    angle: 0,
    height: 8,
    fov: 44,
    pos: new Vector3(0, 8, 26),
  });
  const first = useRef(true);
  const tgt = useRef(new Vector3());

  useFrame((state, dt) => {
    const st = useStore.getState();
    const p = MathUtils.clamp(st.progress, 0, 1);

    // Current life + morph window for radius blending.
    let idx = 0;
    for (let i = 0; i < ORDER.length; i++) {
      const r = st.ranges[ORDER[i]];
      if (r && p >= r[0]) idx = i;
    }
    const r = st.ranges[ORDER[idx]] ?? [0, 1];
    const t = MathUtils.clamp((p - r[0]) / (r[1] - r[0] || 1e-5), 0, 1);
    const next = Math.min(idx + 1, RADII.length - 1);
    const local = MathUtils.clamp((t - 0.65) / 0.35, 0, 1);
    const radiusTarget = MathUtils.lerp(RADII[idx], RADII[next], local);

    // Slow orbital drift + mouse parallax.
    const mx = reduced ? 0 : ptr.current.x;
    const my = reduced ? 0 : ptr.current.y;
    cur.current.angle =
      state.clock.elapsedTime * 0.045 + p * 1.1 + mx * 0.22;
    cur.current.radius = MathUtils.damp(
      cur.current.radius,
      radiusTarget,
      3,
      dt
    );
    cur.current.height = MathUtils.damp(
      cur.current.height,
      8 + Math.sin(p * Math.PI * 2) * 1.6 - my * 1.1,
      3,
      dt
    );

    const desired = cur.current.pos;
    desired.set(
      Math.sin(cur.current.angle) * cur.current.radius,
      cur.current.height,
      Math.cos(cur.current.angle) * cur.current.radius
    );

    if (first.current) {
      camera.position.copy(desired);
      first.current = false;
    } else {
      camera.position.lerp(desired, 1 - Math.exp(-4 * dt));
    }

    // Look target: tiny mouse lead on the fixed center.
    tgt.current.copy(CENTER);
    tgt.current.x += mx * 0.5;
    tgt.current.y += -my * 0.3;
    camera.lookAt(tgt.current);

    // Velocity FOV kick — the press lurches.
    const targetFov = 44 + Math.min(Math.abs(st.velocity) * 0.16, 6);
    cur.current.fov = MathUtils.damp(cur.current.fov, targetFov, 4, dt);
    if (Math.abs(camera.fov - cur.current.fov) > 0.01) {
      camera.fov = cur.current.fov;
      camera.updateProjectionMatrix();
    }

    frame.target.copy(CENTER);
  });

  return null;
}

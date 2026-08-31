"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useStore } from "@/lib/store";
import * as THREE from "three";

/**
 * THE PRISM — fixed camera with subtle mouse parallax.
 * No scroll-driven camera movement. The prism rotates, not the camera.
 */
export default function CameraRig() {
  const { camera } = useThree();
  const mouse = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });
  const reduced = useStore((s) => s.reducedMotion);

  if (typeof window !== "undefined") {
    window.addEventListener("mousemove", (e) => {
      mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });
  }

  useFrame((_, delta) => {
    if (reduced) {
      camera.position.lerp(new THREE.Vector3(0, 0.5, 6), 0.05);
      camera.lookAt(0, 0, 0);
      return;
    }

    smoothMouse.current.x = THREE.MathUtils.lerp(
      smoothMouse.current.x,
      mouse.current.x,
      0.05
    );
    smoothMouse.current.y = THREE.MathUtils.lerp(
      smoothMouse.current.y,
      mouse.current.y,
      0.05
    );

    const targetX = smoothMouse.current.x * 0.3;
    const targetY = 0.5 - smoothMouse.current.y * 0.15;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.05);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.05);
    camera.lookAt(0, 0, 0);
  });

  return null;
}


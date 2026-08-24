"use client";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import { useStore } from "@/lib/store";

const PHRASES = [
  "WAKING THE VOID",
  "SEEDING PARTICLES",
  "COMPILING SHADERS",
  "OPENING PORTALS",
  "POLISHING PHOTONS",
];

/**
 * Loading sequence.
 * The displayed percentage is floored by elapsed time (1.5s to 100), so
 * even a warm cache gets the full ritual. Exit is a vertical curtain wipe.
 */
export default function Loader() {
  const { progress, item, total } = useProgress();
  // Fully procedural scene: with zero async assets drei reports 0 forever,
  // so treat "nothing registered" as complete.
  const nothingToLoad = !item && total === 0;
  const [disp, setDisp] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const dispRef = useRef(0);
  const startRef = useRef(0);

  useEffect(() => {
    startRef.current = performance.now();
    let raf = 0;
    const tick = () => {
      const elapsed = performance.now() - startRef.current;
      const cap = Math.min(100, (elapsed / 1500) * 100);
      const target = nothingToLoad ? cap : Math.min(progress, cap);
      dispRef.current += (target - dispRef.current) * 0.12;
      if (target - dispRef.current < 0.05) dispRef.current = target;
      setDisp(dispRef.current);

      if (
        (nothingToLoad || progress >= 100) &&
        elapsed > 1500 &&
        dispRef.current > 99
      ) {
        setDone(true);
        useStore.getState().setEntered(); // unlocks Lenis scrolling
        setTimeout(() => setGone(true), 1100);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress, nothingToLoad]);

  if (gone) return null;

  const phrase =
    PHRASES[
      Math.min(PHRASES.length - 1, Math.floor((disp / 100) * PHRASES.length))
    ];

  return (
    <div className={`loader${done ? " done" : ""}`} aria-hidden={done}>
      <div className="loader-word">KV — MONOLITH</div>
      <div className="loader-inner">
        <div className="loader-num">
          {String(Math.floor(disp)).padStart(3, "0")}
        </div>
        <div className="loader-phrase">{phrase}</div>
        <div className="loader-bar">
          <div
            className="loader-bar-fill"
            style={{ transform: `scaleX(${disp / 100})` }}
          />
        </div>
      </div>
      <div className="loader-foot">A SCROLL-DRIVEN WORLD · BEST FULLSCREEN</div>
    </div>
  );
}

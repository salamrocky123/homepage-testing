"use client";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import { useStore } from "@/lib/store";

/**
 * The loading sequence is not a spinner — it is a JACK-IN-THE-BOX
 * being wound up. The crank turns as assets load; at 100 the lid pops
 * open and a star springs out, then the whole loader bounces away.
 */
const PHASES = [
  "WINDING THE CRANK",
  "SPRINGS COILING",
  "THE LID CREAKS…",
  "POP! HELLO",
  "OPEN THE TOYBOX",
];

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
      // Artificial minimum time for the wind-up pacing (~2.6s to 100).
      const cap = Math.min(100, (elapsed / 2600) * 100);
      const target = nothingToLoad ? cap : Math.min(progress, cap);
      dispRef.current += (target - dispRef.current) * 0.09;
      if (target - dispRef.current < 0.05) dispRef.current = target;
      setDisp(dispRef.current);

      if (
        (nothingToLoad || progress >= 100) &&
        elapsed > 2600 &&
        dispRef.current > 99
      ) {
        setDone(true);
        useStore.getState().setEntered(); // unlocks Lenis scrolling
        setTimeout(() => setGone(true), 1200);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress, nothingToLoad]);

  if (gone) return null;

  const phase =
    PHASES[Math.min(PHASES.length - 1, Math.floor((disp / 100) * PHASES.length))];
  const wound = disp / 100;
  const open = disp > 92 ? 1 : 0;

  return (
    <div className={`loader${done ? " done" : ""}`} aria-hidden={done}>
      {/* Jack-in-the-box scene */}
      <div
        className="loader-scene"
        style={{ "--wound": wound, "--open": open } as React.CSSProperties}
      >
        <div className="jib-lid" />
        <div className="jib-star" aria-hidden>
          ⭐
        </div>
        <div className="jib-box" />
        <div className="crank" />
      </div>

      <div className="loader-word">UMESH — MEMPHIS REBORN</div>
      <div className="loader-inner">
        <div className="loader-num">
          {String(Math.floor(disp)).padStart(3, "0")}
        </div>
        <div className="loader-phrase">{phase}</div>
        <div className="loader-bar">
          <div
            className="loader-bar-fill"
            style={{ transform: `scaleX(${disp / 100})` }}
          />
        </div>
      </div>
      <div className="loader-foot">WINDING UP THE TOYBOX · BEST FULLSCREEN</div>
    </div>
  );
}

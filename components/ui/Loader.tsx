"use client";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import { useStore } from "@/lib/store";

/**
 * The loading sequence is not a spinner — it is MELTING THE LEAD.
 * A crucible tilts and pours molten metal into a letter mold; when
 * the cast letter appears, the press is ready and the loader lifts.
 */
const PHASES = [
  "A CLOUD OF SORTS",
  "GATHERING THE CUBES",
  "THE MONOLITH STIRS",
  "IT BECOMES A NAME",
  "RESHAPE EVERYTHING",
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
      // Artificial minimum time for the pour pacing (~2.6s to 100).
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
        setTimeout(() => setGone(true), 1000);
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
  const pour = disp / 100;

  return (
    <div className={`loader${done ? " done" : ""}`} aria-hidden={done}>
      {/* Lead-pour scene */}
      <div
        className="loader-scene"
        style={{ "--pour": pour } as React.CSSProperties}
      >
        <div className="crucible" />
        <div className="lead-stream" />
        <div className="mold">
          <span className="cast-letter">U</span>
        </div>
      </div>

      <div className="loader-word">UMESH — MONOLITH</div>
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
      <div className="loader-foot">WATCH IT BECOME · BEST FULLSCREEN</div>
    </div>
  );
}

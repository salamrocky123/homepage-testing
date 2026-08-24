"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { CHAPTER_META, DEFAULT_RANGES, ORDER, PROJECTS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { lenisBox } from "@/components/SmoothScroll";

const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
];

export default function Hud() {
  const railFill = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const readout = useRef<HTMLDivElement>(null);
  const lastChapter = useRef("");
  const [toast, setToast] = useState<string | null>(null);

  // Per-frame HUD updates without React re-renders.
  useEffect(() => {
    const tick = () => {
      const st = useStore.getState();
      if (railFill.current) {
        railFill.current.style.transform = `scaleY(${st.progress})`;
      }
      if (hint.current) {
        hint.current.style.opacity = String(Math.max(0, 1 - st.progress * 30));
      }
      let id = "finale";
      for (const [k, r] of Object.entries(st.ranges)) {
        if (st.progress >= r[0] && st.progress < r[1]) {
          id = k;
          break;
        }
      }
      if (id !== lastChapter.current) {
        lastChapter.current = id;
        const m = CHAPTER_META[id];
        if (m) {
          if (num.current) num.current.textContent = m.n;
          if (label.current) label.current.textContent = m.label;
        }
      }
      if (readout.current) {
        readout.current.textContent = st.hovered
          ? (PROJECTS.find((p) => p.id === st.hovered)?.title ?? "").toUpperCase() + " — CLICK TO OPEN"
          : "";
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  // ↑↑↓↓←→←→BA → hyperdrive.
  useEffect(() => {
    let seq: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      seq.push(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      seq = seq.slice(-KONAMI.length);
      if (seq.join(",") === KONAMI.join(",")) {
        useStore.getState().pingHyperdrive();
        setToast("HYPERDRIVE ENGAGED");
        setTimeout(() => setToast(null), 2400);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (sel: string) =>
    lenisBox.current?.scrollTo(sel, { duration: 1.8 });

  return (
    <div className="hud">
      <header className="hud-top">
        <button className="wordmark" onClick={() => go("#top")} aria-label="Back to start">
          KV<span>©25</span>
        </button>
        <nav aria-label="Chapters">
          <button onClick={() => go("#about")}>ABOUT</button>
          <button onClick={() => go("#work")}>WORK</button>
          <button onClick={() => go("#contact")}>CONTACT</button>
        </nav>
      </header>

      {/* Progress rail with chapter ticks */}
      <div className="rail" aria-hidden>
        <div ref={railFill} className="rail-fill" />
        {ORDER.map((id) => (
          <span key={id} className="rail-tick" style={{ top: `${DEFAULT_RANGES[id][0] * 100}%` }} />
        ))}
      </div>

      {/* Chapter indicator */}
      <div className="chapter-ind" aria-live="polite">
        <span ref={num} className="chapter-num">00</span>
        <span ref={label} className="chapter-label">THE VOID</span>
      </div>

      {/* Hovered project readout */}
      <div ref={readout} className="hover-readout" aria-hidden />

      {/* Scroll hint */}
      <div ref={hint} className="hint">
        <span className="mouse" />
        SCROLL TO ENTER
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { PROJECTS } from "@/lib/data";
import { useStore } from "@/lib/store";
import { lenisBox } from "@/components/SmoothScroll";

const WORK_IDS = PROJECTS.map((p) => p.id);

/**
 * Case-study overlay.
 * Opens with a circular clip-path expanding from the exact click origin
 * (stored in the store by whichever button/island was clicked), giving a
 * physical "the world opened here" feeling. Lenis is stopped while open;
 * the panel itself is marked data-lenis-prevent so it scrolls natively.
 */
export default function CaseStudy() {
  const active = useStore((s) => s.active);
  const origin = useStore((s) => s.origin);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!active) return;
    lenisBox.current?.stop();
    // Double rAF → ensure initial clip state is painted before transitioning.
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => panelRef.current?.classList.add("open"))
    );
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      lenisBox.current?.start();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (!active) return null;
  const idx = WORK_IDS.indexOf(active);
  const project = PROJECTS[idx];
  if (!project) return null;

  const close = () => {
    panelRef.current?.classList.remove("open");
    setTimeout(() => useStore.getState().closeProject(), 480);
  };

  const step = (dir: 1 | -1) => {
    const next = PROJECTS[(idx + dir + PROJECTS.length) % PROJECTS.length];
    panelRef.current?.classList.remove("open");
    setTimeout(() => {
      useStore.setState({ active: next.id });
    }, 300);
  };

  return (
    <div className="case-root" role="dialog" aria-modal="true" aria-label={`${project.title} case study`}>
      <div className="case-backdrop" onClick={close} />
      <div className="case-panel">
        <div
          ref={panelRef}
          className="case-card"
          style={{
            // @ts-expect-error CSS custom properties
            "--ox": `${origin.x}px`,
            "--oy": `${origin.y}px`,
          }}
        >
          <button ref={closeRef} className="case-close" onClick={close} aria-label="Close case study">
            ✕
          </button>

          <div className="case-banner" style={{ background: project.gradient }}>
            <span className="case-index">{project.index}</span>
            <span className="case-year">{project.year}</span>
          </div>

          <div className="case-body" data-lenis-prevent>
            <p className="kicker">{project.role.toUpperCase()}</p>
            <h3 className="display-lg">{project.title.toUpperCase()}</h3>
            <p className="tagline serif-i">{project.tagline}</p>

            <div className="metric-grid">
              {project.metrics.map((m) => (
                <div key={m.v}>
                  <b>{m.k}</b>
                  <span>{m.v}</span>
                </div>
              ))}
            </div>

            {project.body.map((para, i) => (
              <p key={i} className="lede dim">{para}</p>
            ))}

            <div className="chip-row">
              {project.stack.map((s) => (
                <span key={s} className="chip">{s}</span>
              ))}
            </div>

            <div className="case-links">
              {project.links.map((l) => (
                <a key={l.label} href={l.href} onClick={(e) => e.preventDefault()}>
                  {l.label} ↗
                </a>
              ))}
            </div>

            <div className="case-nav">
              <button onClick={() => step(-1)}>← PREV</button>
              <span>{project.index} / 03</span>
              <button onClick={() => step(1)}>NEXT →</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

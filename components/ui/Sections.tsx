"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EMAIL, PROJECTS, SECTION_VH, SOCIALS, VESSELS } from "@/lib/data";
import { useStore } from "@/lib/store";

/**
 * The narrative layer.
 * Each chapter is a real <section> (SEO/a11y) whose height exceeds the
 * viewport; a sticky inner wrapper pins the caption while the section
 * scrolls past. GSAP scrubs each caption in/hold/out in perfect sync
 * with the 3D camera path (both read the same scroll progress).
 */
export default function Sections() {
  const root = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  // Kinetic variable type: body weight answers scroll velocity.
  useEffect(() => {
    const reduced = useStore.getState().reducedMotion;
    if (reduced) return;
    let w = 400;
    const tick = () => {
      const v = Math.min(Math.abs(useStore.getState().velocity) * 0.9, 300);
      w += (400 + v - w) * 0.12;
      root.current
        ?.querySelectorAll<HTMLElement>("[data-kinetic]")
        .forEach((el) => {
          el.style.fontVariationSettings = `"wght" ${Math.round(w)}`;
        });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      /* clipboard unavailable — mailto link below still works */
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduced = useStore.getState().reducedMotion;
    const y = reduced ? 0 : 56;

    const ctx = gsap.context(() => {
      root.current?.querySelectorAll<HTMLElement>("[data-chapter]").forEach((sec) => {
        const cap = sec.querySelector<HTMLElement>("[data-caption]");
        if (!cap) return;
        const isMembrane = sec.dataset.chapter === "membrane";

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: sec,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        if (isMembrane) {
          // Visible on arrival; dissolve as the membrane opens.
          tl.fromTo(cap, { autoAlpha: 1, y: 0 }, { autoAlpha: 1, y: 0, duration: 0.72 }).to(
            cap,
            { autoAlpha: 0, y: -y, duration: 0.28 }
          );
        } else {
          tl.fromTo(cap, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration: 0.2 })
            .to(cap, { autoAlpha: 1, y: 0, duration: 0.6 })
            .to(cap, { autoAlpha: 0, y: -y, duration: 0.2 });
        }
      });
    }, root);

    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      clearTimeout(t);
      ctx.revert();
    };
  }, []);

  const openCase = (id: string) => (e: React.MouseEvent) =>
    useStore.getState().openProject(id, e.clientX, e.clientY);

  return (
    <div ref={root}>
      {/* 00 · THE MEMBRANE --------------------------------------------- */}
      <section id="top" data-chapter="membrane" style={{ height: `${SECTION_VH.membrane}vh` }} aria-label="Introduction">
        <div className="sticky-wrap">
          <div className="caption caption-hero" data-caption>
            <p className="kicker">MERN ARCHITECT — SET IN HOT METAL</p>
            <h1 className="display-xl">
              <span className="stamped">UMESH</span>
            </h1>
            <p className="lede" data-kinetic>
              A letterpress shop made of living type. Nine years of
              engineering, set by hand — every project an edition, every
              system a machine that still runs.
            </p>
            <div className="meta-row">
              <span>FULL-STACK · MERN</span>
              <span>REALTIME 3D</span>
              <span className="pop">THE PRESS IS RUNNING</span>
            </div>
            <div className="ribbon" aria-hidden>
              <span className="ribbon-inner">
                {Array(4)
                  .fill(
                    "MERN · REALTIME 3D · CREATIVE DEVELOPER · NODE · REACT · INK ON PAPER · "
                  )
                  .join("")}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 01 · CORE PROCESSOR ------------------------------------------- */}
      <section id="about" data-chapter="core" style={{ height: `${SECTION_VH.core}vh` }} aria-label="About">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">01 — THE PRESS</p>
            <h2 className="display-lg">A working press at the center.</h2>
            <p className="lede" data-kinetic>
              Node.js is the motor; Express is the crank. Around them,
              nine years of engineering locked into one chase — every
              sort set, every line justified.
            </p>
            <p className="lede dim" data-kinetic>
              I build systems that hold under pressure: APIs with torque,
              interfaces with register, data you can print and hold.
            </p>
            <div className="stat-row">
              <div><b>09</b><span>YEARS OF CRAFT</span></div>
              <div><b>40+</b><span>WORLDS SHIPPED</span></div>
              <div><b>MERN</b><span>NATIVE LANGUAGE</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* 02–05 · ORGANS ------------------------------------------------ */}
      {PROJECTS.map((p, i) => (
        <section
          key={p.id}
          id={i === 0 ? "work" : undefined}
          data-chapter={p.id}
          style={{ height: `${SECTION_VH[p.id]}vh` }}
          aria-label={`Edition ${p.title}`}
        >
          <div className="sticky-wrap">
            <div className="caption" data-caption>
              <p className="kicker">EDITION {p.index} / 04</p>
              <h2 className="display-lg">{p.title.toUpperCase()}</h2>
              <p className="tagline serif-i">{p.tagline}</p>
              <p className="lede dim">{p.summary}</p>
              <div className="chip-row">
                {p.stack.map((s) => (
                  <span key={s} className="chip">{s}</span>
                ))}
              </div>
              <button className="btn-line" onClick={openCase(p.id)}>
                OPEN CASE STUDY ↗
              </button>
            </div>
          </div>
        </section>
      ))}

      {/* 06 · NERVOUS SYSTEM ------------------------------------------- */}
      <section id="skills" data-chapter="nervous" style={{ height: `${SECTION_VH.nervous}vh` }} aria-label="Skills">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">06 — THE TYPE CASES</p>
            <h2 className="display-lg">Every technology is a drawer of type.</h2>
            <div className="vessel-grid">
              {VESSELS.map((v) => (
                <div key={v.name} className="vessel-item">
                  <span
                    className="vessel-dot"
                    style={{ background: v.color, boxShadow: `2px 2px 0 var(--ink)` }}
                  />
                  <div>
                    <p className="vessel-name">{v.name}</p>
                    <p className="vessel-desc">{v.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="lede dim">…and whatever the job demands next.</p>
          </div>
        </div>
      </section>

      {/* 07 · OUTWARD SIGNAL ------------------------------------------- */}
      <section id="contact" data-chapter="signal" style={{ height: `${SECTION_VH.signal}vh` }} aria-label="Contact">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">07 — THE PRINT RUN</p>
            <h2 className="display-lg">Send something wonderful.</h2>
            <div className="cta-row">
              <button className="cta" onClick={copyEmail}>
                {copied ? "COPIED ✓" : EMAIL}
              </button>
              <a className="btn-line" href={`mailto:${EMAIL}`}>
                OPEN MAIL APP ↗
              </a>
            </div>
            <div className="social-row">
              {SOCIALS.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label} ↗
                </a>
              ))}
            </div>
            <p className="micro">
              © 2025 UMESH — SET IN HOT METAL WITH NODES &amp; INK
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

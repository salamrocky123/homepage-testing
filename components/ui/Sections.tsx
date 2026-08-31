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
            <p className="kicker">MERN ARCHITECT — WELCOME TO THE TOYBOX</p>
            <h1 className="display-xl">
              PLAY
              <br />
              <span className="hollow">SERIOUS</span>
            </h1>
            <p className="lede">
              You just climbed into Umesh&apos;s toybox — a bright little
              universe where every project is a toy I engineered to survive
              playtime. Open the lid and look around.
            </p>
            <div className="meta-row">
              <span>FULL-STACK · MERN</span>
              <span>REALTIME 3D</span>
              <span className="pop">THE BOX IS OPEN</span>
            </div>
          </div>
        </div>
      </section>

      {/* 01 · CORE PROCESSOR ------------------------------------------- */}
      <section id="about" data-chapter="core" style={{ height: `${SECTION_VH.core}vh` }} aria-label="About">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">01 — THE GUMBALL HUB</p>
            <h2 className="display-lg">A gumball machine runs the show.</h2>
            <p className="lede">
              Node.js is the motor; Express is the crank. Around them,
              nine years of engineering orbit like gumballs in a glass dome —
              every one earned, every one still spinning.
            </p>
            <p className="lede dim">
              I build systems that feel like toys: APIs with springs,
              interfaces with bounce, data you can pick up and shake.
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
          aria-label={`Playset ${p.title}`}
        >
          <div className="sticky-wrap">
            <div className="caption" data-caption>
              <p className="kicker">TOY {p.index} / 04</p>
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
            <p className="kicker">06 — CIRCUIT TRAIN SET</p>
            <h2 className="display-lg">Every technology gets a train.</h2>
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
            <p className="lede dim">…and whatever the playset demands next.</p>
          </div>
        </div>
      </section>

      {/* 07 · OUTWARD SIGNAL ------------------------------------------- */}
      <section id="contact" data-chapter="signal" style={{ height: `${SECTION_VH.signal}vh` }} aria-label="Contact">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">07 — LAUNCH PAD</p>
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
              © 2025 UMESH — BUILT WITH NODES, CONFETTI &amp; PLAYTIME
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

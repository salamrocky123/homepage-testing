"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EMAIL, PROJECTS, SECTION_VH, SOCIALS } from "@/lib/data";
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
        const isHero = sec.dataset.chapter === "hero";

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: sec,
            start: "top top",
            end: "bottom top",
            scrub: true,
          },
        });

        if (isHero) {
          // Visible on arrival; dissolve as we leave the Void.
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
      {/* 00 · THE VOID ------------------------------------------------ */}
      <section id="top" data-chapter="hero" style={{ height: `${SECTION_VH.hero}vh` }} aria-label="Introduction">
        <div className="sticky-wrap">
          <div className="caption caption-hero" data-caption>
            <p className="kicker">CREATIVE DEVELOPER — EST. 2016</p>
            <h1 className="display-xl">
              KAEL
              <br />
              <span className="hollow">VOSS</span>
            </h1>
            <p className="lede">
              I build cinematic worlds for the browser — where engineering
              discipline meets art direction.
            </p>
            <div className="meta-row">
              <span>BASED EVERYWHERE</span>
              <span>UTC ± ANY</span>
              <span className="gold">AVAILABLE Q3</span>
            </div>
          </div>
        </div>
      </section>

      {/* 01 · GENESIS ------------------------------------------------- */}
      <section id="about" data-chapter="genesis" style={{ height: `${SECTION_VH.genesis}vh` }} aria-label="About">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">01 — GENESIS</p>
            <h2 className="display-lg serif-i">Order is just noise that found its purpose.</h2>
            <p className="lede">
              For nine years I&rsquo;ve been folding chaos into interfaces — turning raw
              syntax into spaces people can feel. My work lives where real-time 3D,
              shader craft and product thinking overlap.
            </p>
            <p className="lede dim">
              Every project below began exactly like this page did: as noise,
              waiting for a shape.
            </p>
            <div className="stat-row">
              <div><b>09</b><span>YEARS OF CRAFT</span></div>
              <div><b>47</b><span>WORLDS SHIPPED</span></div>
              <div><b>12</b><span>INTL AWARDS</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* 02–04 · WORK -------------------------------------------------- */}
      {PROJECTS.map((p, i) => (
        <section
          key={p.id}
          id={i === 0 ? "work" : undefined}
          data-chapter={p.id}
          style={{ height: `${SECTION_VH[p.id]}vh` }}
          aria-label={`Project ${p.title}`}
        >
          <div className="sticky-wrap">
            <div className="caption" data-caption>
              <p className="kicker">PROJECT {p.index} / 03</p>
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

      {/* 05 · THE FORGE ------------------------------------------------ */}
      <section id="skills" data-chapter="skills" style={{ height: `${SECTION_VH.skills}vh` }} aria-label="Skills">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">05 — THE FORGE</p>
            <h2 className="display-lg">Raw syntax, forged into craft.</h2>
            <div className="skill-groups">
              <div>
                <p className="kicker dim">CORE</p>
                <div className="chip-row">
                  {["TypeScript", "React 19", "Next.js 15", "Node.js", "GraphQL", "PostgreSQL", "Rust / WASM"].map((s) => (
                    <span key={s} className="chip">{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <p className="kicker dim">SURFACE</p>
                <div className="chip-row">
                  {["Three.js / R3F", "GLSL", "GSAP", "Blender", "TouchDesigner", "Figma"].map((s) => (
                    <span key={s} className="chip">{s}</span>
                  ))}
                </div>
              </div>
            </div>
            <p className="lede dim">…and whatever the idea demands next.</p>
          </div>
        </div>
      </section>

      {/* 06 · TRANSMISSION --------------------------------------------- */}
      <section id="contact" data-chapter="finale" style={{ height: `${SECTION_VH.finale}vh` }} aria-label="Contact">
        <div className="sticky-wrap">
          <div className="caption" data-caption>
            <p className="kicker">06 — TRANSMISSION</p>
            <h2 className="display-lg serif-i">Let&rsquo;s build your world.</h2>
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
              © 2025 KAEL VOSS — HANDCRAFTED WITH WEBGL, COFFEE &amp; STUBBORNNESS
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

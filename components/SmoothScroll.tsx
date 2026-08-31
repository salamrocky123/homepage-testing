"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { useStore } from "@/lib/store";

/** Global Lenis handle so HUD navigation can call scrollTo() from anywhere. */
export const lenisBox: { current: Lenis | null } = { current: null };

/**
 * Measure each [data-chapter] section's normalized scroll range.
 * The CameraRig rebuilds its spline anchors from these values, which keeps
 * the 3D choreography locked to the real DOM layout at any viewport size.
 */
function measureRanges() {
  const doc = document.documentElement;
  const total = doc.scrollHeight - window.innerHeight;
  if (total <= 0) return;
  const ranges: Record<string, [number, number]> = {};
  document.querySelectorAll<HTMLElement>("[data-chapter]").forEach((sec) => {
    const id = sec.dataset.chapter;
    if (!id) return;
    const start = sec.offsetTop / total;
    const end = Math.min(
      1,
      (sec.offsetTop + sec.offsetHeight - window.innerHeight) / total,
    );
    ranges[id] = [start, end];
  });
  // Ranges no longer stored in zustand — HUD computes chapter from progress.
}

export default function SmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const reduced = useStore.getState().reducedMotion;

    // With reduced motion we keep native scrolling (lerp 1 = no smoothing).
    const lenis = new Lenis({
      lerp: reduced ? 1 : 0.09,
      smoothWheel: !reduced,
      wheelMultiplier: 1,
      touchMultiplier: 1.4,
    });
    lenisBox.current = lenis;
    lenis.stop(); // locked until the loader finishes

    lenis.on("scroll", (l: Lenis) => {
      ScrollTrigger.update();
      useStore.setState({
        progress: l.limit > 0 ? l.scroll / l.limit : 0,
        velocity: l.velocity,
      });
    });

    // One ticker to rule them all — GSAP drives Lenis, ScrollTrigger reads it.
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let started = false;
    const unsub = useStore.subscribe((s) => {
      if (s.entered && !started) {
        started = true;
        lenis.start();
      }
    });

    measureRanges();
    let resizeTimer: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        measureRanges();
        ScrollTrigger.refresh();
      }, 150);
    };
    window.addEventListener("resize", onResize);
    // Fonts change layout metrics → re-measure once they settle.
    document.fonts?.ready.then(() => {
      measureRanges();
      ScrollTrigger.refresh();
    });

    return () => {
      unsub();
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisBox.current = null;
    };
  }, []);

  return null;
}

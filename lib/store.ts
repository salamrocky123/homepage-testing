import { create } from "zustand";
import { Vector3 } from "three";
import { DEFAULT_RANGES } from "./data";

/* ------------------------------------------------------------------ */
/* Device capability detection — runs once at module load on the client.
 * SSR always reports "medium", which is fine: only <Canvas> children
 * consume TIER/COUNTS, and they never render on the server.           */
/* ------------------------------------------------------------------ */
export type Tier = "high" | "medium" | "low";

export function detectTier(): Tier {
  if (typeof window === "undefined") return "medium";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  const mem =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (coarse) return cores <= 6 ? "low" : "medium";
  if (cores <= 4 || mem <= 4) return "low";
  if (cores <= 8) return "medium";
  return "high";
}

export const REDUCED =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const TIER = detectTier();

/** Adaptive particle/instance budgets per tier. */
export const COUNTS = {
  high: { dust: 24000, stars: 3200, rain: 850, nodes: 150, grid: 26 },
  medium: { dust: 13000, stars: 2000, rain: 520, nodes: 110, grid: 20 },
  low: { dust: 6000, stars: 1100, rain: 280, nodes: 70, grid: 14 },
} as const;

/* ------------------------------------------------------------------ */
/* World layout — every chapter's anchor point in scene space.
 * The camera spline weaves between these; islands sit slightly off-axis
 * so the path feels like a flight through a museum, not an elevator.   */
/* ------------------------------------------------------------------ */
export const POS = {
  hero: new Vector3(0, 0, 0),
  mono: new Vector3(0, 1.6, -70), // genesis monolith
  p1: new Vector3(-26, 0, -138),
  p2: new Vector3(24, 0, -204),
  p3: new Vector3(-6, 2, -272),
  forge: new Vector3(0, 1.2, -338),
  finale: new Vector3(0, 1.4, -406),
};

/** Mutable per-frame bridge shared across components (zero re-renders).
 * frame.target is written by CameraRig each frame and read by DepthOfField. */
export const frame = { target: new Vector3() };

/* ------------------------------------------------------------------ */
/* Store                                                                */
/* ------------------------------------------------------------------ */
interface State {
  tier: Tier;
  reducedMotion: boolean;
  progress: number; // whole-page scroll progress 0..1 (drives everything)
  velocity: number; // lenis velocity → FOV kick + chromatic aberration
  entered: boolean; // loader finished, scroll unlocked
  ranges: Record<string, [number, number]>; // measured chapter ranges
  hovered: string | null; // hovered island id
  active: string | null; // open case-study id
  origin: { x: number; y: number }; // click origin → overlay clip-path
  hyperdriveUntil: number; // easter-egg timestamp (performance.now)

  openProject: (id: string, x: number, y: number) => void;
  closeProject: () => void;
  setHovered: (id: string | null) => void;
  pingHyperdrive: () => void;
  setEntered: () => void;
}

export const useStore = create<State>()((set, get) => ({
  tier: TIER,
  reducedMotion: REDUCED,
  progress: 0,
  velocity: 0,
  entered: false,
  ranges: DEFAULT_RANGES,
  hovered: null,
  active: null,
  origin: { x: 0, y: 0 },
  hyperdriveUntil: 0,

  openProject: (id, x, y) => set({ active: id, origin: { x, y } }),
  closeProject: () => set({ active: null }),
  setHovered: (id) => {
    if (get().hovered !== id) set({ hovered: id });
  },
  pingHyperdrive: () => set({ hyperdriveUntil: performance.now() + 2600 }),
  setEntered: () => set({ entered: true }),
}));

/* ------------------------------------------------------------------ */
/* Math helpers                                                         */
/* ------------------------------------------------------------------ */
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0 || 1e-5));
  return t * t * (3 - 2 * t);
}
/** Local progress of global `p` inside chapter range r (0..1). */
export const localT = (p: number, r: [number, number]) =>
  clamp01((p - r[0]) / (r[1] - r[0] || 1e-5));
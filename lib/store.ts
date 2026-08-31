import { create } from "zustand";
import { Color, Vector3 } from "three";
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
  high: {
    sprinkles: 3000,
    gumballs: 150,
    blocks: 210,
    balls: 900,
    plants: 130,
    puffs: 26,
    clouds: 44,
    sleepers: 64,
  },
  medium: {
    sprinkles: 1900,
    gumballs: 110,
    blocks: 150,
    balls: 620,
    plants: 96,
    puffs: 18,
    clouds: 30,
    sleepers: 64,
  },
  low: {
    sprinkles: 900,
    gumballs: 70,
    blocks: 100,
    balls: 380,
    plants: 60,
    puffs: 12,
    clouds: 18,
    sleepers: 64,
  },
} as const;

/* ------------------------------------------------------------------ */
/* MEMPHIS REBORN palette — the visual identity, non-negotiable.        */
/* Bright daylight soundstage: cream set, candy props, ink outlines.    */
/* ------------------------------------------------------------------ */
export const PALETTE = {
  bg: "#FFF7EC",
  panel: "#FFFDF7",
  ink: "#2B1B3D",
  coral: "#FF6B6B",
  sun: "#FFD93D",
  mint: "#6BCB77",
  sky: "#4D96FF",
  lilac: "#C77DFF",
  peach: "#FFB482",
  white: "#FFFFFF",
} as const;

/** The six candy colors every toy is painted from. */
export const CANDY = [
  PALETTE.coral,
  PALETTE.sun,
  PALETTE.mint,
  PALETTE.sky,
  PALETTE.lilac,
  PALETTE.peach,
] as const;

export const COL = {
  ink: new Color(PALETTE.ink),
  white: new Color(PALETTE.white),
  bg: new Color(PALETTE.bg),
};

/* ------------------------------------------------------------------ */
/* World layout — every chapter's anchor point in scene space.
 * The camera rides a toy dolly-track through a daylight soundstage:
 * toybox lid -> gumball hub -> four playsets -> circuit train ->
 * rocket launch pad. Ground level is y = 0.                            */
/* ------------------------------------------------------------------ */
export const POS = {
  membrane: new Vector3(0, 0, 0), // the toybox sits at origin
  core: new Vector3(0, 4, -95), // gumball hub
  o1: new Vector3(-26, 0, -185), // Block Library
  o2: new Vector3(26, 0, -255), // The Ball Pit
  o3: new Vector3(-12, 4, -330), // Slide World (raised)
  o4: new Vector3(14, 0, -405), // Greenhouse Playset
  nervous: new Vector3(0, 0, -495), // Circuit Train loop
  signal: new Vector3(0, 0, -585), // Launch Pad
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
  velocity: number; // lenis velocity -> FOV kick + confetti turbulence
  entered: boolean; // wind-up finished, scroll unlocked
  ranges: Record<string, [number, number]>; // measured chapter ranges
  hovered: string | null; // hovered project id
  active: string | null; // open case-study id
  origin: { x: number; y: number }; // click origin -> overlay clip-path

  openProject: (id: string, x: number, y: number) => void;
  closeProject: () => void;
  setHovered: (id: string | null) => void;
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

  openProject: (id, x, y) => set({ active: id, origin: { x, y } }),
  closeProject: () => set({ active: null }),
  setHovered: (id) => {
    if (get().hovered !== id) set({ hovered: id });
  },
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
/** Toy-land overshoot easing — everything arrives with a bounce. */
export function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}
export const easeInCubic = (t: number) => clamp01(t) * clamp01(t) * clamp01(t);

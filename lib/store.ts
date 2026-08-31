import { create } from "zustand";
import { Color, Vector3 } from "three";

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

export const COUNTS = {
  high: { cubes: 24000 },
  medium: { cubes: 16000 },
  low: { cubes: 9000 },
} as const;

/* THE PRISM palette — glass, light, paper, brass */
export const PALETTE = {
  bg: "#FAFAF7",
  ink: "#1A1A1A",
  accent: "#C8A96B",
  secondary: "#8B7355",
  muted: "#A8A29E",
  white: "#FFFFFF",
  glass: "#E8E4DC",
} as const;

export const COL = {
  ink: new Color(PALETTE.ink),
  bg: new Color(PALETTE.bg),
  white: new Color(PALETTE.white),
  accent: new Color(PALETTE.accent),
};

/* The prism sits at the origin. Camera is fixed. */
export const PRISM_POS = new Vector3(0, 0, 0);

export const frame = { target: new Vector3() };

interface State {
  tier: Tier;
  reducedMotion: boolean;
  progress: number;
  velocity: number;
  entered: boolean;
  hovered: string | null;
  active: string | null;
  origin: { x: number; y: number };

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

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export function smoothstep(e0: number, e1: number, x: number) {
  const t = clamp01((x - e0) / (e1 - e0 || 1e-5));
  return t * t * (3 - 2 * t);
}
export const localT = (p: number, r: [number, number]) =>
  clamp01((p - r[0]) / (r[1] - r[0] || 1e-5));
export function easeOutQuint(t: number) {
  const u = clamp01(t) - 1;
  return 1 + u * u * u * u * u;
}
export function easeInOutCubic(t: number) {
  const u = clamp01(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

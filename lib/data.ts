/**
 * Single source of truth for the narrative structure.
 * SECTION_VH drives BOTH the DOM layout (section heights in vh) and the
 * default RANGES fallback, so the 3D choreography can never drift out of
 * sync with the copy.
 */

export const SECTION_VH: Record<string, number> = {
  hero: 220,
  genesis: 220,
  p1: 170,
  p2: 170,
  p3: 170,
  skills: 240,
  finale: 160,
};

export const ORDER = ["hero", "genesis", "p1", "p2", "p3", "skills", "finale"] as const;
export type ChapterId = (typeof ORDER)[number];

/** Normalized [start,end] scroll ranges per chapter, derived from section heights. */
function deriveRanges(): Record<string, [number, number]> {
  const total = Object.values(SECTION_VH).reduce((a, b) => a + b, 0);
  const usable = total - 100; // last viewport still needs to reach progress 1
  let acc = 0;
  const ranges: Record<string, [number, number]> = {};
  for (const id of ORDER) {
    const start = acc / usable;
    acc += SECTION_VH[id];
    ranges[id] = [start, Math.min(1, (acc - 100) / usable)];
  }
  return ranges;
}

export const DEFAULT_RANGES = deriveRanges();

export const CHAPTER_META: Record<string, { n: string; label: string }> = {
  hero: { n: "00", label: "THE VOID" },
  genesis: { n: "01", label: "GENESIS" },
  p1: { n: "02", label: "AURORA" },
  p2: { n: "03", label: "NEURAL CANVAS" },
  p3: { n: "04", label: "ORBITAL" },
  skills: { n: "05", label: "THE FORGE" },
  finale: { n: "06", label: "TRANSMISSION" },
};

export interface Project {
  id: string;
  index: string;
  title: string;
  tagline: string;
  year: string;
  role: string;
  stack: string[];
  summary: string;
  body: string[];
  metrics: { k: string; v: string }[];
  links: { label: string; href: string }[];
  accent: string;
  gradient: string;
}

export const PROJECTS: Project[] = [
  {
    id: "p1",
    index: "01",
    title: "Aurora",
    tagline: "Headless commerce with a soul.",
    year: "2024",
    role: "Lead Creative Developer",
    stack: ["Next.js", "Shopify Hydrogen", "GLSL", "GSAP"],
    summary:
      "A flagship storefront for a Scandinavian fashion house — cloth simulated at 60fps, shader-driven product reveals, and a checkout that feels like a fitting room.",
    body: [
      "The brief asked for luxury without latency. We rebuilt the entire purchase journey as one continuous WebGL scene: garments drape in real time via position-based dynamics, and every product transition is a shader morph rather than a page load.",
      "Under the hood, a Hydrogen backend streams edge-cached product graphs into an R3F scene graph. Custom depth-aware refraction sells the glass UI, while a strict instancing budget keeps the whole experience under 1.4 MB.",
    ],
    metrics: [
      { k: "+38%", v: "CONVERSION" },
      { k: "0.8s", v: "LCP" },
      { k: "SOTD", v: "FWA" },
    ],
    links: [
      { label: "LIVE SITE", href: "#" },
      { label: "CASE FILM", href: "#" },
    ],
    accent: "#d8b26a",
    gradient: "linear-gradient(135deg,#1a1206 0%,#3a2a10 45%,#0c0c14 100%)",
  },
  {
    id: "p2",
    index: "02",
    title: "Neural Canvas",
    tagline: "A generative playground painted with math.",
    year: "2023",
    role: "Creator & Engineer",
    stack: ["React", "WebGL2", "GPGPU", "WASM"],
    summary:
      "A browser-native art tool where brushstrokes become particle systems — 120k particles simulated entirely on the GPU, curated prints, zero installs.",
    body: [
      "Every stroke is a force field. Velocity fields are baked into float textures each frame; a curl-noise advection pass moves 120,000 particles through them at ~4 ms per frame on integrated graphics.",
      "The export pipeline rasterizes any frame to gallery-grade prints; a tiny WASM module handles color management so browser colors match print colors exactly.",
    ],
    metrics: [
      { k: "120K", v: "PARTICLES" },
      { k: "4ms", v: "PER FRAME" },
      { k: "#1", v: "PRODUCT HUNT" },
    ],
    links: [
      { label: "OPEN STUDIO", href: "#" },
      { label: "SOURCE", href: "#" },
    ],
    accent: "#7fd4ff",
    gradient: "linear-gradient(135deg,#04121f 0%,#0a3550 50%,#05060d 100%)",
  },
  {
    id: "p3",
    index: "03",
    title: "Orbital",
    tagline: "A product launch in zero gravity.",
    year: "2025",
    role: "Technical Director",
    stack: ["Three.js", "R3F", "Physics", "Drei"],
    summary:
      "An immersive reveal for a satellite-IoT startup — physics-accurate orbits, live telemetry, and a hardware configurator that closes deals from orbit.",
    body: [
      "Prospects don't read spec sheets; they fly the constellation. Each satellite obeys Keplerian propagation and dragging time scrubs ground-station passes computed live in the browser.",
      "The configurator mounts customer payloads onto a physically-simulated bus with mass and power budgets enforced in real time — quotes generate themselves as you build.",
    ],
    metrics: [
      { k: "3.2M", v: "SESSIONS" },
      { k: "6:40", v: "AVG TIME" },
      { k: "SOTM", v: "AWWWARDS" },
    ],
    links: [
      { label: "ENTER ORBIT", href: "#" },
      { label: "TELEMETRY DEMO", href: "#" },
    ],
    accent: "#9fffcf",
    gradient: "linear-gradient(135deg,#03130b 0%,#0b3a24 55%,#06070e 100%)",
  },
];

export const EMAIL = "hello@kaelvoss.dev";

export const SOCIALS = [
  { label: "GITHUB", href: "https://github.com" },
  { label: "X / TWITTER", href: "https://x.com" },
  { label: "READ.CV", href: "https://read.cv" },
  { label: "RESUME.PDF", href: "#" },
];

/**
 * THE PRISM — single source of truth.
 * A single glass prism rotates as you scroll. Light splits into
 * rainbows on a white marble floor. Content is editorial, minimal.
 *
 * Narrative arc (scroll 0 → 1):
 *   hero     0.00–0.12  The prism catches light
 *   about    0.12–0.25  The craftsman
 *   p1–p4    0.25–0.75  Four facets, four projects
 *   skills   0.75–0.88  The instruments
 *   contact  0.88–1.00  The light continues
 */

export const SECTION_VH: Record<string, number> = {
  hero: 200,
  about: 200,
  p1: 160,
  p2: 160,
  p3: 160,
  p4: 160,
  skills: 200,
  contact: 200,
};

export const ORDER = [
  "hero",
  "about",
  "p1",
  "p2",
  "p3",
  "p4",
  "skills",
  "contact",
] as const;
export type ChapterId = (typeof ORDER)[number];

function deriveRanges(): Record<string, [number, number]> {
  const total = Object.values(SECTION_VH).reduce((a, b) => a + b, 0);
  const usable = total - 100;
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
  hero: { n: "01", label: "IT CATCHES LIGHT" },
  about: { n: "02", label: "THE CRAFTSMAN" },
  p1: { n: "03", label: "FACET ONE" },
  p2: { n: "04", label: "FACET TWO" },
  p3: { n: "05", label: "FACET THREE" },
  p4: { n: "06", label: "FACET FOUR" },
  skills: { n: "07", label: "THE INSTRUMENTS" },
  contact: { n: "08", label: "THE LIGHT CONTINUES" },
};

export const MIND_NAME = "UMESH";

export interface Project {
  id: string;
  index: string;
  title: string;
  facet: string;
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
    title: "Crystalline Archive",
    facet: "A library rendered as light through glass.",
    tagline: "Ten million documents, each one a crystal you can hold.",
    year: "2025",
    role: "MERN Architect",
    stack: ["MongoDB", "Express", "React", "Node.js", "Redis"],
    summary:
      "A research platform where a 10M-document MongoDB grid is browsed as a navigable crystalline lattice — faceted search rendered as refraction, aggregations as light.",
    body: [
      "The archive indexes ten million research documents into a geometric schema: every facet of every crystal is a query dimension. Sharded MongoDB clusters stream aggregation pipelines over change streams, so the lattice re-crystallizes live as filters shift.",
      "A Node.js worker mesh pre-computes hot facets into Redis; Express serves delta-compressed patches over SSE. The React client renders the lattice with instanced meshes — sixty frames per second on a mid-range laptop.",
    ],
    metrics: [
      { k: "10M", v: "DOCUMENTS INDEXED" },
      { k: "60fps", v: "LATTICE RENDER" },
      { k: "<80ms", v: "FACET LATENCY" },
    ],
    links: [
      { label: "ENTER THE ARCHIVE", href: "#" },
      { label: "CASE STUDY", href: "#" },
    ],
    accent: "#C8A96B",
    gradient: "linear-gradient(135deg,#FAFAF7 0%,#E8E0D0 55%,#FAFAF7 100%)",
  },
  {
    id: "p2",
    index: "02",
    title: "React Storm",
    facet: "A storm of components, tamed into architecture.",
    tagline: "Three hundred components, one coherent climate.",
    year: "2024",
    role: "Lead Frontend Engineer",
    stack: ["React", "TypeScript", "Zustand", "Vite", "Tailwind"],
    summary:
      "A fintech dashboard rebuilt from a tangled SPA into a typed, testable, design-system-driven climate — three hundred components breathing as one.",
    body: [
      "The legacy dashboard was a single 40,000-line component tree with state in prop-drilling chains. We carved it into a typed component architecture: Zustand stores for climate state, a headless design system for the sky, and a strict module boundary that made the build self-enforcing.",
      "Vite replaced webpack; cold start dropped from 28s to 1.4s. A visual-regression harness of 1,200 screenshots guards every PR. The storm still rages — but now it's weather, not wreckage.",
    ],
    metrics: [
      { k: "300", v: "TYPED COMPONENTS" },
      { k: "-95%", v: "COLD START" },
      { k: "1.2K", v: "VISUAL TESTS" },
    ],
    links: [
      { label: "WALK THE CLIMATE", href: "#" },
      { label: "CASE STUDY", href: "#" },
    ],
    accent: "#8B7355",
    gradient: "linear-gradient(135deg,#FAFAF7 0%,#D8D0C0 55%,#FAFAF7 100%)",
  },
  {
    id: "p3",
    index: "03",
    title: "Liquid River",
    facet: "A river of transactions, flowing without loss.",
    tagline: "Forty-two hundred transactions per second, zero lost.",
    year: "2024",
    role: "Backend Architect",
    stack: ["Node.js", "Kafka", "PostgreSQL", "Redis", "Docker"],
    summary:
      "A payment river processing $2M daily across distributed ledgers — built for exactly-once semantics, visible as flow, resilient as water.",
    body: [
      "Transactions enter as tributaries, merge into Kafka streams, and settle through idempotent workers with sagas compensating every failure path. Exactly-once semantics enforced via transactional outbox — no dropped drops, ever.",
      "An Express control plane exposes live flow telemetry; backpressure is visible as viscosity. When volume spikes, the river widens instead of breaking its banks.",
    ],
    metrics: [
      { k: "$2M", v: "DAILY VOLUME" },
      { k: "4.2K", v: "TX / SECOND PEAK" },
      { k: "0", v: "LOST TRANSACTIONS" },
    ],
    links: [
      { label: "FOLLOW THE RIVER", href: "#" },
      { label: "CASE STUDY", href: "#" },
    ],
    accent: "#A8A29E",
    gradient: "linear-gradient(135deg,#FAFAF7 0%,#D0D0D0 55%,#FAFAF7 100%)",
  },
  {
    id: "p4",
    index: "04",
    title: "Server Garden",
    facet: "A garden that grows in data, wilts in truth.",
    tagline: "An IoT farm monitored like a living ecosystem.",
    year: "2023",
    role: "Full-Stack Engineer",
    stack: ["React", "Node.js", "MQTT", "MongoDB", "Timeseries"],
    summary:
      "Twelve thousand sensors across three vertical farms, visualized as a garden that grows in data — wilting in truth when systems struggle.",
    body: [
      "MQTT telemetry lands in a Node ingestion service, downsamples into MongoDB timeseries collections, and blooms upward through a React garden where every plant is a live circuit. Health is color, growth is uptime, wilt is incident.",
      "Anomaly detection runs at the edge on the same Node runtime — the garden doesn't just show problems, it grows thorns around them so nobody scrolls past.",
    ],
    metrics: [
      { k: "12K", v: "LIVE SENSORS" },
      { k: "-31%", v: "WATER USAGE" },
      { k: "24/7", v: "SELF-HEALING" },
    ],
    links: [
      { label: "WALK THE GARDEN", href: "#" },
      { label: "CASE STUDY", href: "#" },
    ],
    accent: "#C8A96B",
    gradient: "linear-gradient(135deg,#FAFAF7 0%,#E0D8C8 55%,#FAFAF7 100%)",
  },
];

export const VESSELS: {
  name: string;
  color: string;
  desc: string;
  group: "CORE" | "SURFACE";
}[] = [
  { name: "MongoDB", color: "#C8A96B", desc: "the data cabinets", group: "CORE" },
  { name: "Express", color: "#8B7355", desc: "the fast jobbing press", group: "CORE" },
  { name: "React", color: "#A8A29E", desc: "branching ligature sorts", group: "CORE" },
  { name: "Node.js", color: "#1A1A1A", desc: "the driving engine", group: "CORE" },
  { name: "TypeScript", color: "#C8A96B", desc: "gauge-true body type", group: "CORE" },
  { name: "GraphQL", color: "#8B7355", desc: "single-root query trees", group: "CORE" },
  { name: "Redis", color: "#A8A29E", desc: "blazing display capitals", group: "SURFACE" },
  { name: "Kafka", color: "#1A1A1A", desc: "persistent event columns", group: "SURFACE" },
  { name: "Three.js", color: "#C8A96B", desc: "the spatial reasoning fount", group: "SURFACE" },
  { name: "GLSL", color: "#8B7355", desc: "pure composed light", group: "SURFACE" },
  { name: "Docker", color: "#A8A29E", desc: "locked-in chase frames", group: "SURFACE" },
  { name: "AWS", color: "#1A1A1A", desc: "distributed foundry rows", group: "SURFACE" },
];

export const EMAIL = "hello@umesh.build";

export const SOCIALS = [
  { label: "GITHUB", href: "https://github.com" },
  { label: "LINKEDIN", href: "https://linkedin.com" },
  { label: "X / TWITTER", href: "https://x.com" },
  { label: "RESUME.PDF", href: "#" },
];

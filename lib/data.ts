/**
 * LUMINOUS DARKNESS — single source of truth for the narrative structure.
 * SECTION_VH drives BOTH the DOM layout (section heights in vh) and the
 * default RANGES fallback, so the 3D choreography can never drift out of
 * sync with the copy.
 *
 * Narrative arc (scroll 0 → 1):
 *   membrane  0.00–0.12  The living threshold
 *   core      0.12–0.28  The Node.js crystalline heart
 *   o1..o4    0.28–0.72  Four project organs, each its own biology
 *   nervous   0.72–0.88  The technology nervous system
 *   signal    0.88–1.00  The outward communication aperture
 */

export const SECTION_VH: Record<string, number> = {
  membrane: 190,
  core: 230,
  o1: 155,
  o2: 155,
  o3: 155,
  o4: 155,
  nervous: 250,
  signal: 170,
};

export const ORDER = [
  "membrane",
  "core",
  "o1",
  "o2",
  "o3",
  "o4",
  "nervous",
  "signal",
] as const;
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
  membrane: { n: "00", label: "THE TOYBOX LID" },
  core: { n: "01", label: "THE GUMBALL HUB" },
  o1: { n: "02", label: "BLOCK LIBRARY" },
  o2: { n: "03", label: "THE BALL PIT" },
  o3: { n: "04", label: "SLIDE WORLD" },
  o4: { n: "05", label: "GREENHOUSE PLAYSET" },
  nervous: { n: "06", label: "CIRCUIT TRAIN SET" },
  signal: { n: "07", label: "LAUNCH PAD" },
};

/** The name bounced as balloon blocks above the open toybox. */
export const MIND_NAME = "UMESH";

export interface Project {
  id: string;
  index: string;
  title: string;
  organ: string;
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
    id: "o1",
    index: "01",
    title: "Crystalline Archive",
    organ: "A library of soft sorting blocks stacked to the sky.",
    tagline: "Ten million documents, each one a crystal you can hold.",
    year: "2025",
    role: "MERN Architect",
    stack: ["MongoDB", "Express", "React", "Node.js", "Redis"],
    summary:
      "A research platform where a 10M-document MongoDB grid is browsed as a navigable crystalline lattice — faceted search rendered as refraction, aggregations as light.",
    body: [
      "The archive indexes ten million research documents into a geometric schema: every facet of every crystal is a query dimension. Sharded MongoDB clusters stream aggregation pipelines over change streams, so the lattice re-crystallizes live as filters shift.",
      "A Node.js worker mesh pre-computes hot facets into Redis; Express serves delta-compressed patches over SSE. The React client renders the lattice with instanced meshes — sixty frames per second on a five-year-old laptop.",
    ],
    metrics: [
      { k: "10M", v: "DOCUMENTS" },
      { k: "38ms", v: "P95 QUERY" },
      { k: "60fps", v: "ON INTEGRATED GPU" },
    ],
    links: [
      { label: "LIVE ARCHIVE", href: "#" },
      { label: "CASE STUDY", href: "#" },
    ],
    accent: "#4D96FF",
    gradient: "linear-gradient(135deg,#EAF4FF 0%,#CFE6FF 50%,#FFF7EC 100%)",
  },
  {
    id: "o2",
    index: "02",
    title: "React Storm",
    organ: "A pit of pastel balls that ripple with every gesture.",
    tagline: "A real-time collaboration engine that thinks in weather.",
    year: "2024",
    role: "Lead Full-Stack Engineer",
    stack: ["React", "Socket.IO", "Node.js", "CRDTs", "Canvas"],
    summary:
      "A multiplayer design surface where hundreds of cursors converge and scatter like charged particles — CRDT-synced, conflict-free, alive.",
    body: [
      "Every gesture broadcasts through a Node.js fan-out tree; Yjs CRDTs merge concurrent edits without a lock in sight. Presence is modeled as a particle field — idle collaborators drift, active ones arc like lightning finding ground.",
      "The React layer renders through a single canvas with a retained scene graph, so two hundred simultaneous editors cost less than one animated div each. Latency budget: one frame.",
    ],
    metrics: [
      { k: "200+", v: "CONCURRENT EDITORS" },
      { k: "16ms", v: "SYNC LATENCY" },
      { k: "99.98%", v: "UPTIME" },
    ],
    links: [
      { label: "ENTER THE STORM", href: "#" },
      { label: "CASE STUDY", href: "#" },
    ],
    accent: "#C77DFF",
    gradient: "linear-gradient(135deg,#F6EFFF 0%,#E7D4FF 50%,#FFF7EC 100%)",
  },
  {
    id: "o3",
    index: "03",
    title: "Liquid River",
    organ: "Chrome marbles racing down loops of glossy slide.",
    tagline: "Payment infrastructure that flows like water.",
    year: "2024",
    role: "Backend Engineer",
    stack: ["Node.js", "Express", "Kafka", "PostgreSQL", "Docker"],
    summary:
      "A high-throughput transaction pipeline moving $2M daily — event-sourced, exactly-once, observable down to the individual droplet.",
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
    accent: "#6BCB77",
    gradient: "linear-gradient(135deg,#EAFBF0 0%,#CFF3DD 50%,#FFF7EC 100%)",
  },
  {
    id: "o4",
    index: "04",
    title: "Server Garden",
    organ: "A toy greenhouse where gummy plants grow on uptime.",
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
    accent: "#FFD93D",
    gradient: "linear-gradient(135deg,#FFF9E3 0%,#FFEFB8 50%,#FFF7EC 100%)",
  },
];

/** Nervous-system vessels — technologies as cars on the circuit train. */
export const VESSELS: {
  name: string;
  color: string;
  desc: string;
  group: "CORE" | "SURFACE";
}[] = [
  { name: "MongoDB", color: "#4D96FF", desc: "the block-stacked freight cars", group: "CORE" },
  { name: "Express", color: "#6BCB77", desc: "the fast switchyard engine", group: "CORE" },
  { name: "React", color: "#C77DFF", desc: "branching brick arches", group: "CORE" },
  { name: "Node.js", color: "#FF6B6B", desc: "the warm high-pressure locomotive", group: "CORE" },
  { name: "TypeScript", color: "#2B1B3D", desc: "track-gauge-hardened pathways", group: "CORE" },
  { name: "GraphQL", color: "#FFB482", desc: "single-root branch lines", group: "CORE" },
  { name: "Redis", color: "#FFD93D", desc: "blazing short-term sparks", group: "SURFACE" },
  { name: "Kafka", color: "#FF8F5C", desc: "persistent event wagons", group: "SURFACE" },
  { name: "Three.js", color: "#3ECFB2", desc: "the spatial reasoning caboose", group: "SURFACE" },
  { name: "GLSL", color: "#8FD3FF", desc: "pure playful language", group: "SURFACE" },
  { name: "Docker", color: "#9BB0FF", desc: "containment toyboxes", group: "SURFACE" },
  { name: "AWS", color: "#7ED98F", desc: "distributed dandelions", group: "SURFACE" },
];

export const EMAIL = "hello@umesh.build";

export const SOCIALS = [
  { label: "GITHUB", href: "https://github.com" },
  { label: "LINKEDIN", href: "https://linkedin.com" },
  { label: "X / TWITTER", href: "https://x.com" },
  { label: "RESUME.PDF", href: "#" },
];
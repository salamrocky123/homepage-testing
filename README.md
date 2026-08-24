# MONOLITH — A Cinematic 3D Portfolio

> One continuous world. Seven chapters. Zero page loads.
> The visitor doesn't browse a website — they fly through a mind.

**Stack:** Next.js 15 (App Router) · TypeScript · React Three Fiber v9 · drei v10 · Three.js r175 · GSAP + ScrollTrigger · Lenis · zustand · @react-three/postprocessing · custom GLSL throughout.

---

## Quickstart

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

Add `public/og.jpg` (1200×630) for social previews. Replace the identity in `lib/data.ts` and the copy in `components/ui/Sections.tsx`.

---

## 1 · Architecture

```
app/
  layout.tsx            fonts (Fraunces/Space Grotesk/JetBrains Mono) + SEO metadata
  page.tsx              composition + JSON-LD Person schema
  globals.css           design tokens, editorial type scale, HUD/loader/case styles
  icon.svg              monolith favicon
lib/
  data.ts               SINGLE SOURCE OF TRUTH: section heights → chapter ranges,
                        projects, copy anchors. DOM layout and camera path share it.
  store.ts              zustand store + device-tier detection + particle budgets
                        + POS (world layout) + frame (mutable per-frame bridge)
components/
  SmoothScroll.tsx      Lenis driven by gsap.ticker; progress/velocity → store;
                        measures real [data-chapter] ranges from the DOM
  canvas/
    Experience.tsx      Canvas, procedural HDRI (Lightformers), adaptive DPR,
                        post stack (Bloom/DOF/CA/Grain/Vignette)
    CameraRig.tsx       centripetal Catmull-Rom spline, 19 keys anchored to ranges
    glsl.ts             all shaders (simplex/fbm library + 12 materials)
    scenes/
      Cosmos.tsx        starfield · morphing dust (24k) · glass monolith
      Works.tsx         island system + Aurora / NeuralGrid / Orbital
      Forge.tsx         code-rain→torus-knot morph · neural pulse web
      Finale.tsx        portal swirl · glass contact card · rising motes
  ui/
    Loader.tsx          time-floored counter ritual → curtain wipe → unlocks scroll
    Hud.tsx             rail/chapter indicator/hover readout (gsap.ticker, no re-renders)
    Sections.tsx        semantic sticky captions scrubbed by ScrollTrigger
    CaseStudy.tsx       clip-path circle expansion from click origin
```

### Key techniques

- **One scroll value rules everything.** Lenis emits `progress ∈ [0,1]`; the camera spline, every shader uniform window, and every caption timeline derive from it. Nothing can desync.
- **Measured ranges.** `SmoothScroll` measures each `[data-chapter]` section's normalized offset; `CameraRig` rebuilds its spline anchors from those values on resize. Choreography is locked to real layout at any viewport.
- **Zero-GC frame loop.** All per-frame reads go through `useStore.getState()` and preallocated `Vector3`s; HUD updates mutate DOM via `gsap.ticker`. React re-renders only on discrete events (hover/open/chapter change).
- **Procedural everything.** No GLTF/HDR downloads: environment reflections are baked once from drei `Lightformer`s (`frames={1}`); all geometry is parametric. Initial payload ≈ JS only (~450 KB gz).

---

## 2 · Scene Graph & World Layout

All chapters live along −Z; the camera weaves between them like a museum flight.

| Chapter | Anchor (POS) | Contents |
|---|---|---|
| 00 THE VOID | `(0,0,0)` | 3.2k-star shell (r 240–340) · 24k dust sphere (r 34) |
| 01 GENESIS | `(0,1.6,−70)` | Glass monolith 3.2×8×3.2 + edge wireframe + base ring + gold core light |
| 02 AURORA | `(−26,0,−138)` | Platform r6.4 · 6 iridescent panels (r4.4 ring) · emissive octahedron gem |
| 03 NEURAL CANVAS | `(24,0,−204)` | Instanced cube field n²(26²=676 high tier) sine-ocean + pointer ripple |
| 04 ORBITAL | `(−6,2,−272)` | Displaced planet r2.1 + atmosphere shell + 2 instanced debris rings (80/60 tetra) + 2 moons |
| 05 THE FORGE | `(0,1.2,−338)` | 850-instance code rain → P(2,3) torus knot · neural web (150 nodes, ~300 edges, gaussian pulses) |
| 06 TRANSMISSION | `(0,1.4,−406)` | Portal ring r3.1 + fbm swirl disc · glass contact card · 550 rising motes |

Visibility windows: each group toggles `visible` when global progress is within `[start−pad, end+pad]` — off-screen chapters cost nothing.

---

## 3 · Camera Path

A single `CatmullRomCurve3` (centripetal, no overshoot through keys) for position and a second for look-targets. 19 keys expressed as `(chapter, localT)` pairs so they re-anchor to measured ranges:

1. Wide void establishing shot → slow drift-in
2. Genesis: ¾ approach → lateral orbit → frontal close-up on the monolith
3. Each project: enter wide from alternating sides → arc around the island → push slightly past (parallax reveal of the next island)
4. Forge: descend from above → half-orbit → intimate close-up as rain crystallizes
5. Finale: glide to the portal → final dolly settling on the contact card

Per-frame pipeline: spline sample → mouse parallax offset in camera-local space (amplitude interpolated per key: 1.0 wide → 0.35 close) → exponential damping (`1−e^(−3.4·dt)`) → lookAt with slight mouse lead + idle breathing → subtle roll bank (`rotateZ(−mx·0.035)`) → FOV damped toward `42 + min(|velocity|·0.22, 9) + hyperdrive·16`.

The look-target is published to `frame.target`, consumed by `DepthOfField` — focus always sits exactly on the narrative subject.

---

## 4 · Scroll Orchestration Outline

```
Lenis(scroll) ──► store.progress ──┬─► CameraRig.useFrame   (spline u = piecewise map over anchors)
                                   ├─► scene useFrames      (morph/opacity windows per chapter)
                                   └─► Effects.useFrame     (CA amount, DOF target)
ScrollTrigger.update() ◄────────── lenis.on('scroll')
Sections timelines: per-section scrubbed tl (in 20% → hold 60% → out 20%)
Loader: lenis.stop() until entered → curtain wipe → lenis.start()
```

Chapter heights (vh): hero 220 · genesis 220 · p1/p2/p3 170 each · skills 240 · finale 160 → ~13.5 viewports total, ≈5–8 minutes of dwell.

---

## 5 · Shader Inventory (glsl.ts)

| Material | Trick |
|---|---|
| DUST | two uploaded position sets; GPU `mix(scatter→monolith-grid)` by `uMorph`; radial burst by `uBurst`; additive soft sprites |
| GLASS (monolith/card) | fresnel rim ×2 tones + fbm energy bands + vertex breathing |
| IRIDESCENT | thin-film approx: cosine palette driven by `dot(N,V)+uv+time+phase` |
| PLANET | vertex fbm displacement; fragment normals from `dFdx/dFdy` cross → free faceting |
| ATMO | backside additive fresnel halo |
| RAIN | analytic falling columns (`mod(time·speed)`) blended to knot targets; streak→spark morph in point sprite |
| PORTAL | domain-warped fbm swirl, hot core for bloom |
| EDGE/NODE | traveling gaussian pulses via per-element phase attribute |
| MOTE | wrapped vertical drift, top-fade alpha |

---

## 6 · Performance & Asset Optimization Guidelines

**Budgets:** ≤ 500 KB gz initial JS · ≤ 40 draw calls typical · 60 fps desktop-high, 45+ mid mobile.

Already implemented:
- DPR clamp per tier + `PerformanceMonitor` adaptive resolution (±0.25 steps)
- Particle budgets per tier (24k/13k/6k dust; 26²/20²/14² grid; …)
- Chapter visibility culling; `frustumCulled=false` only where shaders move vertices
- Additive points: `depthWrite:false`, sorted `renderOrder`
- Procedural env map (no HDR download); no shadow maps (grounding via emissive rings + fog)
- HalfFloat HDR composer, `multisampling=0`

If you add GLTF assets:
```bash
# Draco geometry + Meshopt fallback + KTX2/Basis textures, in one pass:
npx gltf-transform optimize in.glb out.glb \
  --compress draco --texture-compress ktx2 \
  --instance --prune --weld
# Target: < 300 KB per hero asset, < 80 KB per prop.
```
Then in code: `<Canvas>` + `useGLTF(url)` with `draco`/`meshopt`/`ktx2` decoder paths set; wrap heavy models in `<Suspense>`; prefer `KTX2Loader` from three examples; keep mip-mapped power-of-two textures; reuse materials across instances.

LOD strategy: swap high-poly heroes for impostor planes beyond ~60 units (fog hides the seam). Texture rule: never ship > 1024² unless it's the case-study poster.

WebGPU roadmap: R3F v9 supports the `three/webgpu` renderer behind a flag — migrate materials to TSL nodes incrementally; the scene graph here is renderer-agnostic.

---

## 7 · Mobile Adaptation Strategy

- **Tiering:** coarse-pointer or ≤4 cores → medium/low budgets; low tier also enlarges point sprites to preserve density perception.
- **Touch:** Lenis `touchMultiplier 1.4`; islands have an invisible oversized hit-disc (r 8.4) so taps land generously; tap = same open-case flow with clip-path origin at touch point.
- **Layout:** captions fluid-clamp down; rail hidden; hover-readout hidden; chapter indicator raised above iOS home bar; sticky wrappers use `100dvh` to survive address-bar collapse.
- **No gyro by default** (permission prompt on iOS is hostile); add optional deviceorientation parallax behind a user toggle if desired.
- Reduced-motion users get native scroll, opacity-only caption transitions, and CA/DOF disabled.

---

## 8 · Accessibility & SEO

- Real semantic sections with headings; screen readers get the full story regardless of WebGL.
- Skip-link to contact; visible focus rings; ESC closes overlay; overlay focuses its close button.
- `prefers-reduced-motion` honored end-to-end (scroll smoothing, autonomous drift, post FX).
- JSON-LD Person schema; OG/Twitter metadata; title template.

---

## 9 · Easter Egg

↑ ↑ ↓ ↓ ← → ← → B A — engage hyperdrive. (FOV punch + chromatic spike + toast.)

---

## 10 · Roadmap Ideas

Theatre.js master timeline · WebAudio ambient drone + reactive uniforms · view-transitions between case studies · WebGPU/TSL migration · i18n narrative tracks.

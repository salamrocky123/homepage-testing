/**
 * MONOLITH — formation generators.
 * Nine target formations baked into a single float DataTexture; the
 * vertex shader morphs every cube between rows. Formation 0 is the
 * scattered cloud the monolith wakes up from.
 *
 *  0 cloud   1 "UMESH"   2 gear   3 "01"   4 "02"   5 "03"
 *  6 "04"    7 mind      8 "FIN."
 */

import { DataTexture, FloatType, RGBAFormat } from "three";

export const TEX_W = 16384;
export const FORMATIONS = 9;
export const TEX_H = FORMATIONS * 2; // two id-bands per formation
export const CAP = TEX_W * 2; // max instances the texture can address

type Vec3 = [number, number, number];

/** Sample a word from a canvas into `count` cube targets on a plane. */
function textTargets(word: string, count: number, width = 28): Float32Array {
  const cw = 560;
  const ch = 280;
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = "#fff";
  ctx.font = "900 225px 'Arial Black', 'Anton', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(word, cw / 2, ch / 2 + 8);
  const data = ctx.getImageData(0, 0, cw, ch).data;
  const pts: Vec3[] = [];
  const step = 3;
  for (let y = 0; y < ch; y += step) {
    for (let x = 0; x < cw; x += step) {
      if (data[(y * cw + x) * 4 + 3] > 128) {
        pts.push([x, y, 0]);
      }
    }
  }
  const out = new Float32Array(count * 3);
  if (pts.length === 0) return out;
  for (let i = 0; i < count; i++) {
    const [px, py] = pts[Math.floor(Math.random() * pts.length)];
    out[i * 3] = (px / cw - 0.5) * width;
    out[i * 3 + 1] = (0.5 - py / ch) * width * (ch / cw) + 7.5;
    out[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
  }
  return out;
}

/** A working gear: ring, 24 teeth, 6 spokes, hub. */
function gearTargets(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const a = Math.random() * Math.PI * 2;
    let x = 0;
    let y = 0;
    let z = 0;
    if (r < 0.5) {
      const rr = 9.4 + (Math.random() - 0.5) * 1.0;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr;
      z = (Math.random() - 0.5) * 1.6;
    } else if (r < 0.7) {
      const tooth = Math.floor(Math.random() * 24);
      const aa = (tooth / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.1;
      const rr = 10.6 + (Math.random() - 0.5) * 1.2;
      x = Math.cos(aa) * rr;
      y = Math.sin(aa) * rr;
      z = (Math.random() - 0.5) * 2.2;
    } else if (r < 0.88) {
      const spoke = Math.floor(Math.random() * 6);
      const sa = (spoke / 6) * Math.PI * 2;
      const t = 2.4 + Math.random() * 6.4;
      x = Math.cos(sa) * t + (Math.random() - 0.5) * 0.9;
      y = Math.sin(sa) * t + (Math.random() - 0.5) * 0.9;
      z = (Math.random() - 0.5) * 1.6;
    } else {
      const rr = Math.random() * 2.6;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr;
      z = (Math.random() - 0.5) * 2.2;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y + 7.5;
    out[i * 3 + 2] = z;
  }
  return out;
}

/** A mind: dense neural shell + far-flung synapse outliers. */
function brainTargets(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    if (Math.random() < 0.75) {
      const y = 1 - (i / count) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - y * y));
      const th = golden * i;
      const rr = 8 + (Math.random() - 0.5) * 1.4;
      out[i * 3] = Math.cos(th) * rad * rr;
      out[i * 3 + 1] = y * rr + 7.5;
      out[i * 3 + 2] = Math.sin(th) * rad * rr;
    } else {
      const a = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const rr = 10 + Math.random() * 4;
      out[i * 3] = Math.sin(ph) * Math.cos(a) * rr;
      out[i * 3 + 1] = Math.cos(ph) * rr * 0.8 + 7.5;
      out[i * 3 + 2] = Math.sin(ph) * Math.sin(a) * rr;
    }
  }
  return out;
}

/** The waking cloud: a loose shell of sorted chaos. */
function cloudTargets(count: number): Float32Array {
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const rr = 24 + Math.random() * 22;
    out[i * 3] = Math.sin(ph) * Math.cos(a) * rr;
    out[i * 3 + 1] = Math.cos(ph) * rr * 0.75 + 7.5;
    out[i * 3 + 2] = Math.sin(ph) * Math.sin(a) * rr;
  }
  return out;
}

/** Bake all formations into one RGBA-float DataTexture. */
export function buildMorphTexture(formations: Float32Array[]): DataTexture {
  const data = new Float32Array(TEX_W * TEX_H * 4);
  for (let f = 0; f < FORMATIONS; f++) {
    const src = formations[f];
    for (let i = 0; i < CAP; i++) {
      const col = i % TEX_W;
      const band = i >= TEX_W ? 1 : 0;
      const idx = ((f * 2 + band) * TEX_W + col) * 4;
      data[idx] = src[i * 3];
      data[idx + 1] = src[i * 3 + 1];
      data[idx + 2] = src[i * 3 + 2];
      data[idx + 3] = 1;
    }
  }
  const tex = new DataTexture(data, TEX_W, TEX_H, RGBAFormat, FloatType);
  tex.needsUpdate = true;
  return tex;
}

/** All nine formations, sized for `count` instances. */
export function makeFormations(count: number): Float32Array[] {
  return [
    cloudTargets(count),
    textTargets("UMESH", count, 28),
    gearTargets(count),
    textTargets("01", count, 20),
    textTargets("02", count, 20),
    textTargets("03", count, 20),
    textTargets("04", count, 20),
    brainTargets(count),
    textTargets("FIN.", count, 24),
  ];
}

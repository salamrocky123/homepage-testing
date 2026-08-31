/**
 * HOT METAL — central GLSL library.
 * A letterpress universe: billboarded glyph storms sampled from a
 * canvas atlas, falling type spray, and a paper floor with grain,
 * ink specks and faint cobalt register lines.
 */

export const ATLAS_COLS = 8;

/* Charset baked into the glyph atlas (index = char id). */
export const CHARSET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .&?!:+-*/#";

/* ================================================================== */
/* GLYPH FIELD — instanced billboard quads, one draw call.             */
/* Swarms by default; assembles into the hero word with staggered     */
/* mechanical snaps; scroll velocity shatters it into spray.          */
/* ================================================================== */
export const GLYPH_VERT = /* glsl */ `
attribute vec3 aOffset;
attribute vec3 aHeroTarget;
attribute float aChar;
attribute float aScale;
attribute float aSeed;
attribute float aColor;
uniform float uTime, uAssemble, uVel;
varying vec2 vUv;
varying float vChar;
varying float vColor;
void main(){
  float t = uTime;
  vec3 p = aOffset;
  float s1 = fract(aSeed * 7.31);
  float s2 = fract(aSeed * 13.77);
  float s3 = fract(aSeed * 3.19);
  p.x += sin(t * (0.20 + s1 * 0.30) + aSeed * 40.0) * 4.0;
  p.y += sin(t * (0.15 + s2 * 0.25) + aSeed * 70.0) * 3.0;
  p.z += cos(t * (0.18 + s3 * 0.20) + aSeed * 90.0) * 4.0;
  vec3 dir = normalize(vec3(sin(aSeed * 99.0), cos(aSeed * 55.0), sin(aSeed * 31.0)));
  p += dir * uVel * (2.0 + aSeed * 6.0);
  float stag = clamp(uAssemble * 1.5 - aSeed * 0.5, 0.0, 1.0);
  stag = stag * stag * (3.0 - 2.0 * stag);
  vec3 pos = mix(p, aHeroTarget, stag);
  vec2 corner = position.xy;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  mv.xy += corner * aScale;
  gl_Position = projectionMatrix * mv;
  vUv = corner + 0.5;
  vChar = aChar;
  vColor = aColor;
}
`;

export const GLYPH_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uOpacity;
varying vec2 vUv;
varying float vChar;
varying float vColor;
void main(){
  float cols = ${ATLAS_COLS}.0;
  float ci = mod(vChar, cols);
  float ri = floor(vChar / cols);
  vec2 uv = vec2(
    (ci + vUv.x) / cols,
    1.0 - (ri + 1.0 - vUv.y) / cols
  );
  float a = texture2D(uMap, uv).a;
  vec3 ink = vColor < 0.5 ? vec3(0.078, 0.078, 0.078)
           : vColor < 1.5 ? vec3(1.0, 0.239, 0.0)
           : vec3(0.114, 0.306, 0.847);
  float alpha = a * uOpacity;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(ink, alpha);
}
`;

/* ================================================================== */
/* TYPE SPRAY — glyphs pouring from open type-case drawers.            */
/* ================================================================== */
export const SPRAY_VERT = /* glsl */ `
attribute vec3 aOffset;
attribute float aChar;
attribute float aScale;
attribute float aSeed;
attribute float aColor;
uniform float uTime;
varying vec2 vUv;
varying float vChar;
varying float vColor;
void main(){
  float speed = 1.5 + fract(aSeed * 7.0) * 2.0;
  vec3 p = aOffset;
  p.y = p.y - mod(uTime * speed + aSeed * 12.0, 9.0);
  p.x += sin(uTime * 2.0 + aSeed * 20.0) * 0.4;
  vec2 corner = position.xy;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  mv.xy += corner * aScale;
  gl_Position = projectionMatrix * mv;
  vUv = corner + 0.5;
  vChar = aChar;
  vColor = aColor;
}
`;

/* ================================================================== */
/* PAPER FLOOR — grain, sparse ink specks, cobalt register lines.      */
/* ================================================================== */
export const FLOOR_VERT = /* glsl */ `
varying vec3 vW;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const FLOOR_FRAG = /* glsl */ `
varying vec3 vW;
uniform vec3 uPaper, uPaperDeep, uLine, uSpeck;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 col = uPaper;
  float g = hash(floor(vW.xz * 24.0));
  col -= g * 0.014;
  float sp = hash(floor(vW.xz * 0.9));
  col = mix(col, uSpeck, step(0.986, sp) * 0.5);
  vec2 lg = abs(fract(vW.xz / 14.0) - 0.5);
  float line = smoothstep(0.4975, 0.5, max(lg.x, lg.y));
  col = mix(col, uLine, line * 0.06);
  float dist = length(vW.xz);
  col = mix(col, uPaperDeep, smoothstep(140.0, 480.0, dist));
  gl_FragColor = vec4(col, 1.0);
}
`;

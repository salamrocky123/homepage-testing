/**
 * MONOLITH — GLSL.
 * One instanced cube field that morphs between formations read from a
 * float DataTexture, with staggered mechanical blends, mid-morph
 * turbulence, and fake lambert shading tuned for ink-on-paper.
 */

export const CUBE_VERT = /* glsl */ `
attribute float aId;
attribute float aSeed;
attribute float aTint;
attribute float aSize;
attribute vec3 aRot;
uniform sampler2D uMap;
uniform float uTime, uFrom, uTo, uBlend, uTexRows;
varying float vTint;
varying vec3 vN;
void main(){
  float band = step(16384.0, aId);
  float col = mod(aId, 16384.0);
  vec2 uvF = vec2((col + 0.5) / 16384.0, (uFrom * 2.0 + band + 0.5) / uTexRows);
  vec2 uvT = vec2((col + 0.5) / 16384.0, (uTo * 2.0 + band + 0.5) / uTexRows);
  vec3 A = texture2D(uMap, uvF).xyz;
  vec3 B = texture2D(uMap, uvT).xyz;

  // Staggered mechanical blend — cubes leave in waves, arrive in order.
  float stag = clamp(uBlend * 1.6 - aSeed * 0.6, 0.0, 1.0);
  stag = stag * stag * (3.0 - 2.0 * stag);
  vec3 pos = mix(A, B, stag);

  // Turbulence peaks mid-morph.
  float mid = sin(3.14159 * stag);
  pos += vec3(
    sin(aSeed * 91.0 + uTime * 0.7),
    cos(aSeed * 57.0 + uTime * 0.6),
    sin(aSeed * 23.0 + uTime * 0.5)
  ) * mid * 5.0;

  // Idle breathing.
  pos += vec3(
    sin(uTime * 0.5 + aSeed * 40.0),
    cos(uTime * 0.4 + aSeed * 60.0),
    sin(uTime * 0.3 + aSeed * 80.0)
  ) * 0.28;

  // Fixed per-instance orientation.
  float cx = cos(aRot.x), sx = sin(aRot.x);
  float cy = cos(aRot.y), sy = sin(aRot.y);
  float cz = cos(aRot.z), sz = sin(aRot.z);
  mat3 R = mat3(cz, -sz, 0.0, sz, cz, 0.0, 0.0, 0.0, 1.0)
         * mat3(cy, 0.0, sy, 0.0, 1.0, 0.0, -sy, 0.0, cy)
         * mat3(1.0, 0.0, 0.0, 0.0, cx, -sx, 0.0, sx, cx);
  vec3 local = R * (position * aSize * (1.0 + mid * 0.8));
  vec3 nrm = R * normal;

  vec4 wp = modelMatrix * vec4(pos + local, 1.0);
  vN = normalize(mat3(modelMatrix) * nrm);
  vTint = aTint;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const CUBE_FRAG = /* glsl */ `
uniform vec3 uInk, uVerm, uCob;
varying float vTint;
varying vec3 vN;
void main(){
  vec3 base = vTint < 0.5 ? uInk : (vTint < 1.5 ? uVerm : uCob);
  vec3 N = normalize(vN);
  float key = max(dot(N, normalize(vec3(-0.5, 0.8, 0.6))), 0.0);
  float fill = max(dot(N, normalize(vec3(0.7, 0.2, -0.6))), 0.0);
  vec3 col = base * (0.5 + key * 0.6) + vec3(1.0, 0.98, 0.94) * fill * 0.14;
  gl_FragColor = vec4(col, 1.0);
}
`;

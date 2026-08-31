/**
 * MEMPHIS REBORN — central GLSL library.
 * A daylight soundstage: gradient sky with a hand-drawn sun, terrazzo
 * studio floor, and wind-drifting candy sprinkles. Bright by design.
 */

/* Ashima 3D simplex noise — available for set pieces that need it. */
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(
      i.z+vec4(0.0,i1.z,i2.z,1.0))
    + i.y+vec4(0.0,i1.y,i2.y,1.0))
    + i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

const FBM = /* glsl */ `
float fbm(vec3 p){
  float f=0.0,a=0.5;
  for(int i=0;i<4;i++){f+=a*snoise(p);p*=2.02;a*=0.5;}
  return f;
}
`;

export const NOISE3 = SIMPLEX + FBM;

/* ================================================================== */
/* SKY DOME — daylight gradient, sun disc, slow hand-drawn rays.        */
/* Rendered on a giant inverted sphere.                                 */
/* ================================================================== */
export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uTop, uHorizon, uSunCol;
uniform vec3 uSunDir;
uniform float uTime;
void main(){
  vec3 d = normalize(vDir);
  float up = max(d.y, 0.0);
  vec3 col = mix(uHorizon, uTop, pow(up, 0.65));
  float s = dot(d, normalize(uSunDir));
  col += uSunCol * smoothstep(0.99920, 0.99975, s) * 1.35;
  col += uSunCol * pow(max(s, 0.0), 48.0) * 0.28;
  float ang = atan(d.x, d.z);
  float rays = 0.5 + 0.5 * sin(ang * 14.0 + uTime * 0.12);
  col += uSunCol * rays * 0.045 * smoothstep(0.15, 0.9, up);
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ================================================================== */
/* STUDIO FLOOR — cream terrazzo with candy confetti chips and soft     */
/* ink seams, fading into the horizon haze.                             */
/* ================================================================== */
export const GROUND_VERT = /* glsl */ `
varying vec3 vW;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const GROUND_FRAG = /* glsl */ `
varying vec3 vW;
uniform vec3 uBase, uAlt, uLine, uHorizon;
uniform vec3 uDotA, uDotB, uDotC, uDotD;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 g = vW.xz;
  vec2 cid = floor(g / 7.0);
  float chk = mod(cid.x + cid.y, 2.0);
  vec3 col = mix(uBase, uAlt, chk * 0.75);
  vec2 did = floor(g / 1.7);
  vec2 f = fract(g / 1.7) - 0.5;
  float h = hash(did);
  vec2 off = vec2(hash(did + 1.1), hash(did + 2.2)) - 0.5;
  float r = 0.10 + 0.13 * hash(did + 7.3);
  float dotty = 1.0 - smoothstep(r - 0.05, r, length(f + off * 0.55));
  vec3 dotCol = h < 0.25 ? uDotA : h < 0.5 ? uDotB : h < 0.75 ? uDotC : uDotD;
  col = mix(col, dotCol, dotty * step(0.42, h));
  vec2 lg = abs(fract(g / 7.0) - 0.5);
  float seam = smoothstep(0.487, 0.5, max(lg.x, lg.y));
  col = mix(col, uLine, seam * 0.16);
  float dist = length(g);
  col = mix(col, uHorizon, smoothstep(170.0, 520.0, dist));
  gl_FragColor = vec4(col, 1.0);
}
`;

/* ================================================================== */
/* SPRINKLES — wind-drifting confetti (capsules + dots), candy colored. */
/* Replaces the old starfield entirely.                                 */
/* ================================================================== */
export const SPRINKLE_VERT = /* glsl */ `
attribute float aScale;
attribute float aSeed;
uniform float uTime, uSize, uHeight;
varying float vSeed;
void main(){
  vec3 p = position;
  float speed = 0.25 + aSeed * 0.55;
  p.y = mod(p.y + uTime * speed, uHeight);
  p.x += sin(uTime * 0.4 + aSeed * 40.0) * (1.0 + aSeed * 2.0);
  p.z += cos(uTime * 0.3 + aSeed * 60.0) * (1.0 + aSeed * 1.5);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale * (140.0 / max(1.0, -mv.z));
  vSeed = aSeed;
}
`;

export const SPRINKLE_FRAG = /* glsl */ `
varying float vSeed;
uniform float uOpacity;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float a = vSeed * 6.2831;
  float c = cos(a), s = sin(a);
  p = mat2(c, -s, s, c) * p;
  float m;
  if (vSeed > 0.5) {
    vec2 q = abs(p);
    float dcap = length(vec2(max(q.x - 0.16, 0.0), q.y));
    m = 1.0 - smoothstep(0.07, 0.12, dcap);
  } else {
    m = 1.0 - smoothstep(0.17, 0.25, length(p));
  }
  float band = fract(vSeed * 7.0);
  vec3 col = band < 0.2 ? vec3(1.0, 0.42, 0.42)
           : band < 0.4 ? vec3(1.0, 0.85, 0.24)
           : band < 0.6 ? vec3(0.42, 0.80, 0.47)
           : band < 0.8 ? vec3(0.30, 0.59, 1.0)
           : vec3(0.78, 0.49, 1.0);
  float tw = 0.78 + 0.22 * sin(vSeed * 90.0);
  gl_FragColor = vec4(col, m * uOpacity * tw);
}
`;

/**
 * Central GLSL library.
 * Every custom material on the site composes from these chunks.
 * Technique notes are inline where a trick is non-obvious.
 */

/* Ashima 3D simplex noise — the workhorse for organic motion. */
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

/** 4-octave fractal Brownian motion built on snoise. */
const FBM = /* glsl */ `
float fbm(vec3 p){
  float f=0.0,a=0.5;
  for(int i=0;i<4;i++){f+=a*snoise(p);p*=2.02;a*=0.5;}
  return f;
}
`;

export const NOISE3 = SIMPLEX + FBM;

/* Shared vertex stage: world pos / normal / view vector / uv. */
export const VERT_UV = /* glsl */ `
varying vec3 vN;varying vec3 vV;varying vec3 vW;varying vec2 vUv;
void main(){
  vec4 wp=modelMatrix*vec4(position,1.0);
  vW=wp.xyz;vUv=uv;
  vN=normalize(mat3(modelMatrix)*normal);
  vV=cameraPosition-wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`;

/* ------------------------------------------------------------------ */
/* GLASS — fresnel-rimmed dark glass with drifting energy bands.
 * Used by the Genesis monolith and the finale contact card.
 * uBandScale retunes band frequency per use.                          */
/* ------------------------------------------------------------------ */
export const MONO_VERT = /* glsl */ `
varying vec3 vN;varying vec3 vV;varying vec3 vW;
uniform float uTime;
${NOISE3}
void main(){
  // Subtle surface breathing — geometry feels alive without deforming silhouette.
  vec3 p=position+normal*0.06*snoise(position*0.8+uTime*0.18);
  vec4 wp=modelMatrix*vec4(p,1.0);
  vW=wp.xyz;
  vN=normalize(mat3(modelMatrix)*normal);
  vV=cameraPosition-wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`;

export const GLASS_FRAG = /* glsl */ `
varying vec3 vN;varying vec3 vV;varying vec3 vW;
uniform float uTime,uOpacity,uBandScale;
uniform vec3 uBase,uAccent;
${NOISE3}
void main(){
  vec3 N=normalize(vN),V=normalize(vV);
  float fres=pow(1.0-abs(dot(N,V)),2.6);          // grazing-angle rim
  float bands=fbm(vec3(vW.y*uBandScale,vW.x*0.35,uTime*0.12));
  vec3 col=uBase + uAccent*fres*1.35;             // gold rim → bloom picks it up
  col+=uAccent*smoothstep(0.55,0.95,bands)*0.40;  // internal aurora bands
  col+=vec3(0.45,0.75,1.0)*pow(fres,3.0)*0.5;     // cool fringe for chromatic depth
  gl_FragColor=vec4(col,uOpacity);
}
`;

/* ------------------------------------------------------------------ */
/* IRIDESCENT — thin-film approximation via cosine palette driven by
 * view angle + uv + time. Cheap, gorgeous, unique per panel (uPhase). */
/* ------------------------------------------------------------------ */
export const IRIDESCENT_FRAG = /* glsl */ `
varying vec3 vN;varying vec3 vV;varying vec2 vUv;
uniform float uTime,uPhase,uHover;
uniform vec3 uAccent;
void main(){
  vec3 N=normalize(vN),V=normalize(vV);
  float ndv=abs(dot(N,V));
  float film=ndv*3.5+vUv.x*1.6+vUv.y*0.9+uTime*0.18+uPhase;
  vec3 iri=0.5+0.5*cos(6.28318*(film+vec3(0.0,0.33,0.67)));
  vec3 col=mix(uAccent*0.22,iri,0.60)
         + vec3(1.0)*pow(1.0-ndv,3.0)*(0.9+uHover*0.8)
         + uAccent*uHover*0.35;
  float a=0.72+0.22*pow(1.0-ndv,2.0);
  gl_FragColor=vec4(col,a);
}
`;

/* ------------------------------------------------------------------ */
/* PLANET — vertex-displaced terrain; normals reconstructed in fragment
 * via screen-space derivatives → crisp low-poly faceting for free.    */
/* ------------------------------------------------------------------ */
export const PLANET_VERT = /* glsl */ `
varying vec3 vW;varying vec3 vObj;
uniform float uTime;
${NOISE3}
void main(){
  vObj=position;
  vec3 p=position+normal*fbm(position*1.5+uTime*0.02)*0.32;
  vec4 wp=modelMatrix*vec4(p,1.0);
  vW=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`;

export const PLANET_FRAG = /* glsl */ `
varying vec3 vW;varying vec3 vObj;
uniform vec3 uIce,uGold;
${NOISE3}
void main(){
  vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));   // faceted normal
  vec3 V=normalize(cameraPosition-vW);
  float cont=fbm(vObj*1.7+13.7);
  vec3 col=mix(vec3(0.02,0.04,0.08),vec3(0.10,0.14,0.19),smoothstep(0.42,0.62,cont));
  vec3 L=normalize(vec3(0.55,0.75,0.45));
  col*=0.12+1.05*max(dot(N,L),0.0);
  float rim=pow(1.0-abs(dot(N,V)),3.0);
  col+=uIce*rim*0.8+uGold*pow(rim,2.0)*0.25;
  gl_FragColor=vec4(col,1.0);
}
`;

/** Backside atmosphere halo (additive fresnel shell). */
export const ATMO_FRAG = /* glsl */ `
varying vec3 vN;varying vec3 vV;
uniform vec3 uIce;
void main(){
  float i=pow(clamp(0.66-dot(normalize(vN),normalize(vV)),0.0,1.0),2.4);
  gl_FragColor=vec4(uIce*i*1.5,i);
}
`;

/* ------------------------------------------------------------------ */
/* DUST — hero particle field that MORPHS from scattered noise into the
 * monolith's surface grid during Genesis, then bursts into nothing.
 * CPU uploads two position sets once; GPU mixes per-frame.            */
/* ------------------------------------------------------------------ */
export const DUST_VERT = /* glsl */ `
attribute vec3 aTarget;attribute float aSeed;attribute float aScale;
uniform float uTime,uMorph,uBurst,uSize;
uniform vec3 uCenter;
varying float vTw;varying float vSeed;
void main(){
  float m=smoothstep(0.0,1.0,uMorph);
  vec3 p=mix(position,aTarget,m);
  float drift=1.0-m*0.8;
  p+=drift*0.45*vec3(
    sin(uTime*0.50+aSeed*31.0),
    cos(uTime*0.43+aSeed*47.0),
    sin(uTime*0.37+aSeed*59.0));
  // Genesis exit: radial burst away from the monolith.
  p+=normalize(p-uCenter+vec3(0.001))*uBurst*(6.0+aSeed*8.0);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*(150.0/max(1.0,-mv.z));
  vTw=0.6+0.4*sin(uTime*(1.2+aSeed*2.0)+aSeed*80.0);
  vSeed=aSeed;
}
`;

export const DUST_FRAG = /* glsl */ `
uniform float uOpacity;
varying float vTw;varying float vSeed;
void main(){
  float d=length(gl_PointCoord-0.5);
  float a=smoothstep(0.5,0.08,d);
  vec3 gold=vec3(1.0,0.78,0.45),ice=vec3(0.55,0.80,1.0);
  vec3 col=mix(gold,ice,step(0.72,vSeed))*(0.7+0.6*vTw);
  gl_FragColor=vec4(col,a*uOpacity*vTw);
}
`;

/* Ambient starfield — persists across the whole journey for parallax depth. */
export const STAR_VERT = /* glsl */ `
attribute float aScale;attribute float aSeed;
uniform float uTime,uSize;
varying float vTw;varying float vSeed;
void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*(120.0/max(1.0,-mv.z));
  vTw=0.55+0.45*sin(uTime*(0.6+aSeed)+aSeed*90.0);
  vSeed=aSeed;
}
`;

export const STAR_FRAG = /* glsl */ `
varying float vTw;varying float vSeed;
void main(){
  float d=length(gl_PointCoord-0.5);
  float m=smoothstep(0.5,0.1,d);
  vec3 col=mix(vec3(0.75,0.85,1.0),vec3(1.0,0.9,0.75),step(0.8,vSeed));
  gl_FragColor=vec4(col,m*vTw*0.9);
}
`;

/* ------------------------------------------------------------------ */
/* RAIN — Matrix-style glyph streaks that converge into a torus knot.
 * Falling position computed analytically in the vertex shader (zero CPU
 * per frame); aMorph blends to precomputed knot targets. Streaks become
 * round sparks as they crystallize.                                   */
/* ------------------------------------------------------------------ */
export const RAIN_VERT = /* glsl */ `
attribute float aX,aZ,aPhase,aSpeed,aScale,aSeed;
attribute vec3 aTarget;
uniform float uTime,uMorph,uSize;
varying float vM;varying float vSeed;
void main(){
  float fall=mod(aPhase-uTime*aSpeed,30.0)-15.0;
  vec3 src=vec3(aX,fall,aZ);
  float m=smoothstep(0.0,1.0,uMorph);
  vec3 p=mix(src,aTarget,m);
  p+=(1.0-m)*vec3(sin(uTime+aSeed*20.0)*0.05,0.0,cos(uTime*0.8+aSeed*17.0)*0.05);
  p+=sin(uTime*0.6+aSeed*40.0)*0.04*m;            // shimmer on the knot
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*(1.0+(1.0-m)*2.4)*(150.0/max(1.0,-mv.z));
  vM=m;vSeed=aSeed;
}
`;

export const RAIN_FRAG = /* glsl */ `
uniform float uTime,uOpacity;
varying float vM;varying float vSeed;
void main(){
  vec2 c=gl_PointCoord-0.5;
  c.x*=mix(3.5,1.0,vM);                            // stretch x → vertical streak
  float d=length(c);
  float head=smoothstep(0.5,0.05,d);
  float tail=mix(max(0.0,1.0-abs(c.y)*1.6),1.0,vM);
  float a=head*tail*uOpacity;
  vec3 col=mix(vec3(0.35,1.0,0.62),vec3(1.0,0.80,0.45),vM);
  col*=0.85+0.5*sin(uTime*3.0+vSeed*40.0);
  gl_FragColor=vec4(col,a);
}
`;

/* ------------------------------------------------------------------ */
/* PORTAL — domain-warped fbm swirl inside the finale ring.            */
/* ------------------------------------------------------------------ */
export const PORTAL_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
${NOISE3}
void main(){
  vec2 p=vUv*2.0-1.0;
  float r=length(p);
  float ang=atan(p.y,p.x);
  float wob=fbm(vec3(p*2.4,uTime*0.07));
  float sw=ang*1.6+r*3.5-uTime*0.22+wob*2.4;
  vec3 deep=vec3(0.03,0.05,0.12);
  vec3 teal=vec3(0.10,0.42,0.46);
  vec3 gold=vec3(0.98,0.76,0.42);
  vec3 col=mix(deep,teal,smoothstep(0.95,0.25,r));
  col=mix(col,gold,smoothstep(0.62,0.05,r)*(0.55+0.45*sin(sw)));
  col+=gold*exp(-r*3.2)*1.5;                       // hot core → bloom halo
  float a=smoothstep(1.0,0.88,r);
  gl_FragColor=vec4(col,a);
}
`;

/* ------------------------------------------------------------------ */
/* NEURAL — traveling gaussian pulses along graph edges & nodes.
 * Each edge/node carries aT ∈ [0,1]; pulse phase = fract(time*k + aT).*/
/* ------------------------------------------------------------------ */
export const VERT_PASS_T = /* glsl */ `
attribute float aT;
varying float vT;
void main(){vT=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;

export const EDGE_FRAG = /* glsl */ `
varying float vT;
uniform float uTime,uOpacity;
uniform vec3 uColor;
void main(){
  float ph=fract(uTime*0.07+vT);
  float pulse=exp(-pow((ph-0.5)*7.0,2.0));
  gl_FragColor=vec4(uColor,(0.05+0.90*pulse)*uOpacity);
}
`;

export const NODE_VERT = /* glsl */ `
attribute float aT;attribute float aScale;
uniform float uSize;
varying float vT;
void main(){
  vT=aT;
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*(120.0/max(1.0,-mv.z));
}
`;

export const NODE_FRAG = /* glsl */ `
varying float vT;
uniform float uTime,uOpacity;
uniform vec3 uColor;
void main(){
  float ph=fract(uTime*0.07+vT);
  float pulse=exp(-pow((ph-0.5)*7.0,2.0));
  float d=length(gl_PointCoord-0.5);
  float m=smoothstep(0.5,0.1,d);
  gl_FragColor=vec4(uColor*(0.7+0.8*pulse),m*(0.35+0.65*pulse)*uOpacity);
}
`;

/* Finale rising motes. */
export const MOTE_VERT = /* glsl */ `
attribute float aSeed;attribute float aScale;
uniform float uTime,uSize;
varying float vA;
void main(){
  vec3 p=position;
  float sp=0.12+aSeed*0.25;
  p.y=mod(position.y+uTime*sp,9.0)-2.0;
  p.x+=sin(uTime*0.4+aSeed*40.0)*0.3;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*aScale*(120.0/max(1.0,-mv.z));
  vA=1.0-(p.y+2.0)/9.0;
}
`;

export const MOTE_FRAG = /* glsl */ `
uniform float uOpacity;
varying float vA;
void main(){
  float d=length(gl_PointCoord-0.5);
  float m=smoothstep(0.5,0.1,d);
  gl_FragColor=vec4(vec3(1.0,0.82,0.55),m*vA*0.5*uOpacity);
}
`;
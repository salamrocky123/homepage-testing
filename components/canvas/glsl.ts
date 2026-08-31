/**
 * THE PRISM — shaders for glass, light and marble.
 * Everything here is light-theme: bright, airy, premium.
 */

export const PRISM_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const PRISM_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uRotation;
  uniform vec3 uAccent;
  uniform float uScrollVelocity;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  vec3 hue2rgb(float h) {
    h = fract(h);
    vec3 rgb = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    return rgb * rgb * (3.0 - 2.0 * rgb);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);
    float fresnel = pow(1.0 - abs(dot(N, V)), 3.0);

    float angle = atan(vWorldPos.z, vWorldPos.x);
    float hue = fract((angle + uRotation * 0.5) / 6.28318 + uTime * 0.02);
    vec3 rainbow = hue2rgb(hue);

    vec3 glass = vec3(0.92, 0.90, 0.85);
    vec3 color = mix(glass, rainbow, fresnel * 0.6);
    color += rainbow * uScrollVelocity * 0.15 * fresnel;

    vec3 L = normalize(vec3(0.5, 1.0, 0.3));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 64.0);
    color += vec3(1.0) * spec * 0.4;

    float edge = pow(1.0 - abs(dot(N, V)), 1.5);
    color += vec3(1.0) * edge * 0.1;

    gl_FragColor = vec4(color, 0.85);
  }
`;

export const FLOOR_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const FLOOR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uRotation;
  uniform float uScrollVelocity;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  vec3 hue2rgb(float h) {
    h = fract(h);
    vec3 rgb = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
    return rgb * rgb * (3.0 - 2.0 * rgb);
  }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
  }

  void main() {
    vec3 base = vec3(0.98, 0.97, 0.95);

    float grain = noise(vWorldPos.xz * 0.5 + vec2(uTime * 0.01));
    grain += noise(vWorldPos.xz * 2.0) * 0.3;
    vec3 marble = mix(base, base * 0.95, grain * 0.3);

    float dist = length(vWorldPos.xz);
    float angle = atan(vWorldPos.z, vWorldPos.x);
    float caustic = sin(dist * 3.0 - uTime * 0.5 + angle * 2.0 + uRotation) * 0.5 + 0.5;
    caustic *= caustic;
    caustic *= smoothstep(8.0, 0.0, dist);

    float hue = fract((angle + uRotation) / 6.28318 + dist * 0.05);
    vec3 rainbow = hue2rgb(hue);

    vec3 color = marble + rainbow * caustic * 0.12;
    color += rainbow * caustic * uScrollVelocity * 0.08;

    float vign = smoothstep(12.0, 4.0, dist);
    color = mix(vec3(0.985, 0.98, 0.96), color, vign);

    gl_FragColor = vec4(color, 1.0);
  }
`;

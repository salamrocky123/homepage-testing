/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The whole world is procedural (no external GLTF/HDR fetches at runtime),
  // so we keep the default optimizer settings and rely on tree-shaking.
  devIndicators: false,
};

export default nextConfig;
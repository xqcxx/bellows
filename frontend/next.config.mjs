/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  distDir: process.env.BELLOWS_DEMO === "1" ? ".next-demo" : ".next",
  ...(process.env.BELLOWS_DEMO === "1" ? { devIndicators: false } : {}),
};

export default nextConfig;

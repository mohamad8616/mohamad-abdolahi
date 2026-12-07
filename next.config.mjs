/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    // Portfolio and hero images come from arbitrary external hosts (Vercel
    // Blob, the owner's own server), so the optimiser has no fixed allowlist to
    // work from — it throws for every hostname that is not configured. Turn
    // this off once those hosts are pinned with `remotePatterns`.
    unoptimized: true,
  },
};

export default nextConfig;

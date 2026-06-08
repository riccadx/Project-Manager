/** @type {import('next').NextConfig} */
const uploadMaxMb = Number(process.env.NEXT_PUBLIC_UPLOAD_MAX_MB) || 20;

const nextConfig = {
  reactCompiler: true,
  experimental: {
    serverActions: {
      bodySizeLimit: `${uploadMaxMb}mb`,
    },
    proxyClientMaxBodySize: `${uploadMaxMb}mb`,
  },
};

export default nextConfig;

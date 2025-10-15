/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // Disable ESLint completely during build
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Disable type checking during build
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
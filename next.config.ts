import type { NextConfig } from 'next';
const config: NextConfig = {
  devIndicators: false,
  agentRules: false,
  distDir: process.env.HUB_BUILD_DIR || '.next',
  poweredByHeader: false,
  experimental: { agentUpgrade: false, cpus: 2 },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          ...(process.env.VERCEL_ENV === 'production'
            ? []
            : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};
export default config;

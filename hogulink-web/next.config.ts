import type { NextConfig } from 'next';
import { networkInterfaces } from 'node:os';
const api = process.env.API_INTERNAL_URL || 'http://127.0.0.1:4000';
const config: NextConfig = {
  // Dev assets and hot reload also need loopback and this computer's private LAN addresses.
  allowedDevOrigins: [
    '127.0.0.1',
    ...Object.values(networkInterfaces())
      .flatMap((entries) => entries ?? [])
      .filter(
        (entry) =>
          entry.family === 'IPv4' &&
          !entry.internal &&
          /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address),
      )
      .map((entry) => entry.address),
  ],
  distDir:
    process.env.HOGULINK_QA_BUILD === '1'
      ? '.next-h5-qa'
      : process.env.NODE_ENV === 'production'
        ? '.next-production'
        : '.next',
  devIndicators: false,
  transpilePackages: ['@hogulink/contracts'],
  poweredByHeader: false,
  // Put titles, descriptions and share cards in <head> for every visitor, not only known crawlers.
  htmlLimitedBots: /.*/,
  images: { formats: ['image/avif', 'image/webp'], minimumCacheTTL: 604800 },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
          ...(process.env.PUBLIC_HTTPS === '1'
            ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]
            : []),
        ],
      },
      ...['/images/:path*', '/portraits/:path*', '/og/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      })),
    ];
  },
  async rewrites() {
    return [{ source: '/v1/:path*', destination: `${api}/v1/:path*` }];
  },
};
export default config;

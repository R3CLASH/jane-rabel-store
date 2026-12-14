import type { NextConfig } from 'next';

const strapi = new URL(process.env.NEXT_PUBLIC_STRAPI_URL || process.env.STRAPI_URL || 'http://localhost:1337');
const isLocal = ['localhost', '127.0.0.1'].includes(strapi.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: strapi.protocol.replace(':', '') as 'http' | 'https', hostname: strapi.hostname, port: strapi.port, pathname: '/uploads/**' },
      // Add your media CDN here if you move Strapi uploads to S3/R2/Cloudinary.
    ],
    // Only needed when Strapi runs on localhost during development.
    dangerouslyAllowLocalIP: isLocal,
  },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    ] }];
  },
};

export default nextConfig;

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['@prisma/client', 'bcryptjs'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'imagedelivery.net', // Cloudflare Images
      },
      {
        protocol: 'https', 
        hostname: 'pub-*.r2.dev', // Cloudflare R2
      },
      {
        protocol: 'https',
        hostname: 'utfs.io', // UploadThing
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com', // Google OAuth avatars
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com', // Demo images
      },
    ],
  },
  env: {
    NEXTAUTH_URL: process.env.NEXTAUTH_URL,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  eslint: {
    ignoreDuringBuilds: false,
  },
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self)',
          },
        ],
      },
    ];
  },
  // API routes configuration
  async rewrites() {
    return [
      {
        source: '/api/webhooks/stripe',
        destination: '/api/billing/stripe/webhook',
      },
      {
        source: '/api/webhooks/mpesa',
        destination: '/api/billing/mpesa/callback',
      },
    ];
  },
  // Sitemap generation
  async redirects() {
    return [
      {
        source: '/admin',
        destination: '/admin/dashboard',
        permanent: false,
      },
      {
        source: '/vendor',
        destination: '/vendor/dashboard', 
        permanent: false,
      },
    ];
  },
};

// Sentry configuration
import { withSentryConfig } from '@sentry/nextjs';

module.exports = process.env.NODE_ENV === 'production' 
  ? withSentryConfig(nextConfig, {
      silent: true,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
    })
  : nextConfig;
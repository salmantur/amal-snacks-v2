import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
})

const localStorageUrl = 'http://127.0.0.1:54321'
const storageHosts = new Set(['eejlqdydoilbjpegxvbq.supabase.co'])
if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
  const storageUrl = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  if (storageUrl.protocol === 'https:' && !storageUrl.port) storageHosts.add(storageUrl.hostname)
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
      {
        source: '/confirmation',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ]
  },
  // Compress responses
  compress: true,

  images: {
    // Serve WebP (fast encoding, great mobile compression without slow local CPU AVIF stalls)
    formats: ['image/webp'],
    remotePatterns: [
      ...[...storageHosts].map((hostname) => ({
        protocol: 'https',
        hostname,
        port: '',
        pathname: '/storage/v1/object/public/**',
      })),
      ...(process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_SUPABASE_URL === localStorageUrl
        ? [new URL(`${localStorageUrl}/storage/v1/object/public/**`)]
        : []),
    ],
    // Cache images for 7 days
    minimumCacheTTL: 604800,
    // Reasonable device sizes for mobile-first
    deviceSizes: [390, 414, 768, 1024, 1280],
    imageSizes: [32, 64, 128, 256],
  },

  // Experimental features for faster builds and smaller bundles
  experimental: {
    optimizePackageImports: ['lucide-react', '@supabase/supabase-js'],
  },
}

export default withBundleAnalyzer(nextConfig)

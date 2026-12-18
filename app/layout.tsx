import { StoreAnalytics } from "@/components/store-analytics"
import React from "react"
import type { Metadata, Viewport } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { Tajawal } from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'
import { CartProvider } from '@/components/cart-provider'
import { ThemeLoader } from '@/components/theme-loader'
import { StorefrontFontsLoader } from '@/components/storefront-fonts-loader'
import { WebVitalsReporter } from "@/components/web-vitals-reporter"

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
  preload: false,
})

const thmanyahSerifText = localFont({
  src: [
    {
      path: './fonts/thmanyah-serif-text/thmanyahseriftext-Light.woff2',
      weight: '300',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-serif-text/thmanyahseriftext-Regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-serif-text/thmanyahseriftext-Medium.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-serif-text/thmanyahseriftext-Bold.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-serif-text/thmanyahseriftext-Black.woff2',
      weight: '900',
      style: 'normal',
    },
  ],
  variable: '--font-thmanyah-serif-text',
  display: 'swap',
  // Preloading this family eagerly fetches every weight, even on pages that use only one.
  preload: false,
})

const thmanyahSans = localFont({
  src: [
    {
      path: './fonts/thmanyah-sans/thmanyahsans-Light.woff2',
      weight: '300',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-sans/thmanyahsans-Regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-sans/thmanyahsans-Medium.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-sans/thmanyahsans-Bold.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: './fonts/thmanyah-sans/thmanyahsans-Black.woff2',
      weight: '900',
      style: 'normal',
    },
    ],
  variable: '--font-thmanyah-sans',
  display: 'swap',
  preload: false,
})

const alexandriaFont = localFont({
  src: [
    { path: './fonts/alexandria/Alexandria-Light.ttf', weight: '300', style: 'normal' },
    { path: './fonts/alexandria/Alexandria-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/alexandria/Alexandria-Medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/alexandria/Alexandria-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: './fonts/alexandria/Alexandria-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-alexandria',
  display: 'swap',
  preload: false,
})

const dongolFont = localFont({
  src: [
    { path: './fonts/dongol/Dongol_Regular.otf', weight: '400', style: 'normal' },
  ],
  variable: '--font-dongol',
  display: 'swap',
  preload: false,
})

const harmattanFont = localFont({
  src: [
    { path: './fonts/harmattan/Harmattan_Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/harmattan/Harmattan_Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/harmattan/Harmattan_SemiBold.woff2', weight: '600', style: 'normal' },
    { path: './fonts/harmattan/Harmattan_Bold.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-harmattan',
  display: 'swap',
  preload: false,
})

const bmFont = localFont({
  src: [
    { path: './fonts/bm/BM_Light.woff2', weight: '300', style: 'normal' },
    { path: './fonts/bm/BM_Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/bm/BM_Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/bm/BM_SemiBold.woff2', weight: '600', style: 'normal' },
    { path: './fonts/bm/BM_Bold.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-bm',
  display: 'swap',
  preload: false,
})

const adapterFont = localFont({
  src: [
    { path: './fonts/adapter-arabic-display/AdapterArabicDisplayTrial-Light.otf', weight: '300', style: 'normal' },
    { path: './fonts/adapter-arabic-display/AdapterArabicDisplayTrial-Regular.otf', weight: '400', style: 'normal' },
    { path: './fonts/adapter-arabic-display/AdapterArabicDisplayTrial-Medium.otf', weight: '500', style: 'normal' },
    { path: './fonts/adapter-arabic-display/AdapterArabicDisplayTrial-SemiBold.otf', weight: '600', style: 'normal' },
    { path: './fonts/adapter-arabic-display/AdapterArabicDisplayTrial-Bold.otf', weight: '700', style: 'normal' },
  ],
  variable: '--font-adapter',
  display: 'swap',
  preload: false,
})

export const metadata: Metadata = {
  title: 'أمل سناك | Amal Snacks',
  description: 'أفضل الوجبات المثلجة والساخنة بجودة عالمية مختارة لك',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'أمل سناك' },
  openGraph: {
    title: 'أمل سناك | Amal Snacks',
    description: 'أفضل الوجبات المثلجة والساخنة بجودة عالمية مختارة لك',
    type: 'website',
    locale: 'ar_SA',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'أمل سناك | Amal Snacks',
    description: 'أفضل الوجبات المثلجة والساخنة بجودة عالمية مختارة لك',
  },
  formatDetection: { telephone: false },
}

const SUPABASE_HOST = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').host
  } catch {
    return 'eejlqdydoilbjpegxvbq.supabase.co'
  }
})()

export const viewport: Viewport = {
  themeColor: '#FFFFFF',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const themePreloadScript = `
    (function () {
      try {
        var raw = localStorage.getItem("amal_theme_colors");
        if (!raw) return;
        var cfg = JSON.parse(raw);
        if (!cfg) return;
        var root = document.documentElement;
        function hexToHsl(hex) {
          if (!hex || typeof hex !== "string" || hex.length < 7) return null;
          var r = parseInt(hex.slice(1, 3), 16) / 255;
          var g = parseInt(hex.slice(3, 5), 16) / 255;
          var b = parseInt(hex.slice(5, 7), 16) / 255;
          var max = Math.max(r, g, b), min = Math.min(r, g, b);
          var h = 0, s = 0, l = (max + min) / 2;
          if (max !== min) {
            var d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
            else if (max === g) h = ((b - r) / d + 2) / 6;
            else h = ((r - g) / d + 4) / 6;
          }
          return Math.round(h * 360) + " " + Math.round(s * 100) + "% " + Math.round(l * 100) + "%";
        }
        if (cfg.primary) root.style.setProperty("--primary", hexToHsl(cfg.primary));
        if (cfg.primary_foreground) root.style.setProperty("--primary-foreground", hexToHsl(cfg.primary_foreground));
        if (cfg.primary) root.style.setProperty("--ring", hexToHsl(cfg.primary));
        if (cfg.checkout_green) root.style.setProperty("--checkout-green", cfg.checkout_green);
        if (cfg.background) {
          var bg = hexToHsl(cfg.background);
          root.style.setProperty("--background", bg);
          root.style.setProperty("--card", bg);
        }
        if (cfg.bar_background) {
          root.style.setProperty("--bar-background", cfg.bar_background);
          var bar = hexToHsl(cfg.bar_background);
          root.style.setProperty("--muted", bar);
          root.style.setProperty("--amal-grey", bar);
        }
        if (cfg.item_card_background) root.style.setProperty("--item-card-bg", cfg.item_card_background);
        if (cfg.item_card_title) root.style.setProperty("--item-card-title", cfg.item_card_title);
        if (cfg.item_card_description) root.style.setProperty("--item-card-desc", cfg.item_card_description);
        if (cfg.item_card_price) root.style.setProperty("--item-card-price", cfg.item_card_price);
      } catch (e) {}
    })();
  `

  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href={`https://${SUPABASE_HOST}`} />
        <link rel="dns-prefetch" href={`https://${SUPABASE_HOST}`} />
        {process.env.NEXT_PUBLIC_AMAL_ENV !== "staging" && (
          <>
            <link rel="preconnect" href="https://wa.me" />
            <link rel="dns-prefetch" href="https://wa.me" />
          </>
        )}
        <script dangerouslySetInnerHTML={{ __html: themePreloadScript }} />
      </head>
      <body className={`${tajawal.variable} ${thmanyahSerifText.variable} ${thmanyahSans.variable} ${alexandriaFont.variable} ${dongolFont.variable} ${harmattanFont.variable} ${bmFont.variable} ${adapterFont.variable} font-sans antialiased`}>
        <CartProvider>
          <WebVitalsReporter />
          <ThemeLoader />
          <StorefrontFontsLoader />
          {children}
          <StoreAnalytics />
          <Analytics />
        </CartProvider>
      </body>
    </html>
  )
}

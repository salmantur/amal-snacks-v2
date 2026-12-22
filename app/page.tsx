import { Suspense } from "react"
import { unstable_cache } from "next/cache"
import { SWRConfig } from "swr"
import { Header } from "@/components/header"
import { HeroBanner } from "@/components/hero-banner"
import { TrustSignals } from "@/components/trust-signals"
import { CartBar } from "@/components/cart-bar"
import { HomeContent } from "@/components/home-content"
import { HomeLayoutPreview } from "@/components/home-layout-preview"
import { fetchMenuItems } from "@/lib/fetch-menu"
import { decodeMenuItems } from "@/lib/text"
import { getStorefrontHomeData } from "@/lib/storefront-home-data"

type HomePageProps = {
  searchParams?: Promise<{
    homeui?: string
  }>
}

// The home page used to await this directly with no Suspense boundary,
// blocking the entire response on a fresh, uncached full-table query on
// every single visit - bypassing the 30s ISR cache /api/menu already has.
// Caching it here too (same window, same "menu" tag so both can be
// invalidated together later) means most visits hit warm data instead of
// a cold Supabase round trip.
const getCachedMenu = unstable_cache(async () => fetchMenuItems(), ["home-page-menu"], {
  revalidate: 30,
  tags: ["menu"],
})

async function HomeData({ homeui }: { homeui?: string }) {
  const legacyVariant = homeui === "studio" || homeui === "soft" || homeui === "market"
  const [{ data, error }, storefrontData] = await Promise.all([
    getCachedMenu(),
    getStorefrontHomeData(),
  ])
  const menuFallback = { data: decodeMenuItems(data), error }

  if (legacyVariant) {
    return (
      <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
        <HomeLayoutPreview variant={homeui} storefrontData={storefrontData} />
      </SWRConfig>
    )
  }

  if (homeui === "classic") {
    return (
      <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
        <main className="min-h-screen bg-[linear-gradient(180deg,#fffdf9_0%,#ffffff_18rem)] pb-[calc(9rem+env(safe-area-inset-bottom))] md:bg-background md:pb-24">
          <Header />
          <HeroBanner config={storefrontData.banner} />
          <TrustSignals />
          <Suspense fallback={null}>
            <HomeContent />
          </Suspense>
          <CartBar />
        </main>
      </SWRConfig>
    )
  }

  return (
    <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
      <HomeLayoutPreview variant="editorial" storefrontData={storefrontData} />
    </SWRConfig>
  )
}

// Mirrors the default "hero" design (48px bar, same brand name and position)
// so the header doesn't jump when HomeData streams in.
function HomeFallback() {
  return (
    <div className="min-h-dvh bg-[#FAF8F5]" dir="rtl" aria-busy="true">
      <div dir="ltr" className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4 text-[#1A1718]">
        <span className="px-2 text-[17px] font-semibold">أمل سناكس</span>
        <span className="flex flex-col gap-[6px] px-1" aria-hidden="true">
          <span className="h-[1.4px] w-[17px] rounded-full bg-current" />
          <span className="h-[1.4px] w-[17px] rounded-full bg-current" />
        </span>
      </div>
      <div className="mx-auto max-w-5xl px-4 pt-6 motion-safe:animate-pulse sm:pt-10" aria-hidden="true">
        <div className="h-[18px] w-48 rounded bg-[#F2EDE4]" />
        <div className="mt-2 h-[78px] w-64 rounded-xl bg-[#F2EDE4]" />
        <div className="mt-2 h-6 w-56 rounded bg-[#F2EDE4]" />
        <div className="mt-4 h-12 rounded-[14px] bg-[#F2EDE4]" />
        <div className="mt-5 aspect-[16/10] rounded-[20px] bg-[#F2EDE4] sm:aspect-[21/9]" />
      </div>
    </div>
  )
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : undefined
  const homeui = params?.homeui

  // Reading searchParams is fast (no network) - only the data fetch inside
  // HomeData needs the Suspense boundary, so the shell below streams
  // immediately on every request instead of blocking on Supabase.
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeData homeui={homeui} />
    </Suspense>
  )
}

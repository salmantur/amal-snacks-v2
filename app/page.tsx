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
    <div className="min-h-dvh bg-[#F5F5F7]" dir="rtl" aria-busy="true">
      <div dir="ltr" className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4 text-[#1D1D1F]">
        <span className="px-2 text-[17px] font-semibold">أمل سناكس</span>
        <span className="flex flex-col gap-[6px] px-1" aria-hidden="true">
          <span className="h-[1.4px] w-[17px] rounded-full bg-current" />
          <span className="h-[1.4px] w-[17px] rounded-full bg-current" />
        </span>
      </div>
      <div className="motion-safe:animate-pulse" aria-hidden="true">
        <div className="mx-auto mt-8 h-[52px] w-3/5 max-w-xs rounded-xl bg-[#E8E8ED] sm:mt-11" />
        <div className="mx-auto mt-4 h-11 w-32 rounded-[14px] bg-[#E8E8ED]" />
        <div className="mt-6 aspect-[4/3.1] w-full bg-[#E8E8ED] sm:mx-auto sm:mt-8 sm:aspect-[16/9] sm:max-w-5xl" />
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

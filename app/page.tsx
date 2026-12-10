import { Suspense } from "react"
import { unstable_cache } from "next/cache"
import { SWRConfig } from "swr"
import { createClient } from "@supabase/supabase-js"
import { Header } from "@/components/header"
import { HeroBanner } from "@/components/hero-banner"
import { TrustSignals } from "@/components/trust-signals"
import { CartBar } from "@/components/cart-bar"
import { HomeContent } from "@/components/home-content"
import { HomeLayoutPreview } from "@/components/home-layout-preview"
import { HomeSkeleton } from "@/components/home-skeleton"
import { fetchMenuItems } from "@/lib/fetch-menu"
import { decodeMenuItems } from "@/lib/text"
import { BEST_SELLERS_ORDER_KEY, normalizeBestSellerOrder } from "@/lib/best-sellers"
import { getSupabaseConfig } from "@/lib/supabase/config"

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

const getCachedBestSellerOrder = unstable_cache(async () => {
  const { url, publishableKey } = getSupabaseConfig()
  const { data, error } = await createClient(url, publishableKey)
    .from("app_settings")
    .select("value")
    .eq("key", BEST_SELLERS_ORDER_KEY)
    .abortSignal(AbortSignal.timeout(2500))
    .maybeSingle()

  if (error) throw error
  return normalizeBestSellerOrder(data?.value)
}, ["home-best-seller-order"], { revalidate: 30 })

async function HomeData({ homeui }: { homeui?: string }) {
  const legacyVariant = homeui === "studio" || homeui === "soft" || homeui === "market"
  const [{ data, error }, bestSellerOrder] = await Promise.all([
    getCachedMenu(),
    legacyVariant || homeui === "classic"
      ? undefined
      : getCachedBestSellerOrder().catch(() => {
          console.warn("Unable to load the homepage best-seller order")
          return undefined
        }),
  ])
  const menuFallback = { data: decodeMenuItems(data), error }

  if (legacyVariant) {
    return (
      <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
        <HomeLayoutPreview variant={homeui} />
      </SWRConfig>
    )
  }

  if (homeui === "classic") {
    return (
      <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
        <main className="min-h-screen bg-[linear-gradient(180deg,#fffdf9_0%,#ffffff_18rem)] pb-[calc(9rem+env(safe-area-inset-bottom))] md:bg-background md:pb-24">
          <Header />
          <HeroBanner />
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
      <HomeLayoutPreview variant="editorial" bestSellerOrder={bestSellerOrder} />
    </SWRConfig>
  )
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : undefined
  const homeui = params?.homeui

  // Reading searchParams is fast (no network) - only the data fetch inside
  // HomeData needs the Suspense boundary, so the shell below streams
  // immediately on every request instead of blocking on Supabase.
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <HomeData homeui={homeui} />
    </Suspense>
  )
}

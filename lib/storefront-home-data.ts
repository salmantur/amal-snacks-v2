import { activeBanner, BANNER_KEY } from "@/lib/banner"
import { createClient } from "@supabase/supabase-js"
import { unstable_cache } from "next/cache"
import { BEST_SELLERS_ORDER_KEY, normalizeBestSellerOrder } from "@/lib/best-sellers"
import { CATEGORY_ICONS_KEY, normalizeIconsMap } from "@/lib/category-icons"
import { CATERING_PHOTOS_KEY, normalizeCateringPhotosConfig } from "@/lib/catering-photos-config"
import { normalizeCategories } from "@/lib/storefront-categories"
import { STOREFRONT_DESIGN_KEY, normalizeStorefrontDesign } from "@/lib/storefront-design"
import { getSupabaseConfig } from "@/lib/supabase/config"

const SETTINGS_KEYS = [BANNER_KEY, STOREFRONT_DESIGN_KEY, BEST_SELLERS_ORDER_KEY, CATEGORY_ICONS_KEY, CATERING_PHOTOS_KEY]
const CACHE_SECONDS = 30
const QUERY_TIMEOUT_MS = 2500

const getCachedSettings = unstable_cache(async () => {
  const { url, publishableKey } = getSupabaseConfig()
  const { data, error } = await createClient(url, publishableKey)
    .from("app_settings")
    .select("key,value")
    .in("key", SETTINGS_KEYS)
    .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS))

  if (error) throw error
  const values = new Map(data.map((row) => [row.key, row.value]))
  return {
    banner: activeBanner(values.get(BANNER_KEY)),
    design: normalizeStorefrontDesign(values.get(STOREFRONT_DESIGN_KEY)),
    bestSellerOrder: normalizeBestSellerOrder(values.get(BEST_SELLERS_ORDER_KEY)),
    categoryIcons: normalizeIconsMap(values.get(CATEGORY_ICONS_KEY)),
    cateringPhotos: normalizeCateringPhotosConfig(values.get(CATERING_PHOTOS_KEY)),
  }
}, ["storefront-home-settings-banner"], { revalidate: CACHE_SECONDS, tags: [BANNER_KEY] })

const getCachedCategories = unstable_cache(async () => {
  const { url, publishableKey } = getSupabaseConfig()
  const { data, error } = await createClient(url, publishableKey)
    .from("categories")
    .select("id,label,db_categories,is_visible,sort_order,is_custom")
    .order("sort_order")
    .abortSignal(AbortSignal.timeout(QUERY_TIMEOUT_MS))

  if (error) throw error
  return normalizeCategories(data)
}, ["storefront-home-categories"], { revalidate: CACHE_SECONDS })

export async function getStorefrontHomeData() {
  const [settings, categories] = await Promise.all([
    getCachedSettings().catch(() => {
      console.warn("Unable to load homepage storefront settings")
      return undefined
    }),
    getCachedCategories().catch(() => {
      console.warn("Unable to load homepage categories")
      return undefined
    }),
  ])

  return { ...settings, categories }
}

export type StorefrontHomeData = Awaited<ReturnType<typeof getStorefrontHomeData>>

"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import dynamic from "next/dynamic"
import { useRouter, useSearchParams } from "next/navigation"
import { ProductCard, type TrayCardDesign } from "@/components/product-card"
import { PackageCard } from "@/components/package-card"
import { CategoryFilter } from "@/components/category-filter"
import { useBestSellerCardConfig } from "@/hooks/use-best-seller-card-config"
import { useCategories, type Category } from "@/hooks/use-categories"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { useMenu } from "@/hooks/use-menu"
import type { MenuItem } from "@/components/cart-provider"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import { smartFilterMenuItems } from "@/lib/smart-search"
import { trackStorefrontEvent } from "@/lib/storefront-events"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"
import { cn } from "@/lib/utils"

const ProductDrawer = dynamic(
  () => import("@/components/product-drawer").then((mod) => ({ default: mod.ProductDrawer })),
  { ssr: false }
)

const INITIAL_VISIBLE_ITEMS = 6
const SEARCH_SUGGESTIONS = ["سمبوسة", "سخانات", "باقة العيد", "Spring Rolls"]
const BEST_SELLERS_CATEGORY_ID = "best_sellers"
const BEST_SELLERS_CATEGORY: Category = {
  id: BEST_SELLERS_CATEGORY_ID,
  label: "الأكثر طلبًا",
  dbCategories: [],
  isVisible: true,
  sortOrder: 0,
  isCustom: false,
  sections: undefined,
}

interface MenuGridProps {
  searchQuery: string
  onSearchQueryChange: (value: string) => void
}

export function MenuGrid({ searchQuery, onSearchQueryChange }: MenuGridProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { categories: allCategories, loading: loadingCategories } = useCategories()
  const categories = allCategories.filter((c) => c.isVisible)
  const categoriesForUi = useMemo<Category[]>(
    () => (categories.some((c) => c.id === BEST_SELLERS_CATEGORY_ID) ? categories : [BEST_SELLERS_CATEGORY, ...categories]),
    [categories]
  )
  const trayUiParam = searchParams.get("trayui")
  const trayCardDesign: TrayCardDesign =
    trayUiParam === "d2" || trayUiParam === "d3" || trayUiParam === "d1" ? trayUiParam : "d1"

  const { menuItems, error, isLoading: loading } = useMenu()
  const { orderIds: bestSellerOrder } = useBestSellersConfig()
  const { config: bestSellerCardConfig } = useBestSellerCardConfig()

  const [selectedCategory, setSelectedCategory] = useState(BEST_SELLERS_CATEGORY_ID)
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null)
  const [showAllItems, setShowAllItems] = useState(false)

  // Tray products sized via ingredients ("label::price" options, exactly one pick) get their
  // own full page (the TrayPicker layout with its 7-of-N item grid) instead of the drawer.
  const openProduct = useCallback(
    (item: MenuItem) => {
      if (isTraySizeVariantItem(item)) {
        rememberMenuPosition()
        router.push(`/product/${item.id}`)
        return
      }
      setSelectedProduct(item)
    },
    [router]
  )

  useEffect(() => {
    if (loading || loadingCategories) return
    const frame = requestAnimationFrame(restoreMenuPosition)
    return () => cancelAnimationFrame(frame)
  }, [loading, loadingCategories])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    setShowAllItems(false)
  }, [selectedCategory, debouncedSearch])

  useEffect(() => {
    if (categoriesForUi.length === 0) return
    setSelectedCategory((prev) =>
      categoriesForUi.some((cat) => cat.id === prev) ? prev : BEST_SELLERS_CATEGORY_ID
    )
  }, [categoriesForUi])

  useEffect(() => {
    const handler = (e: Event) => {
      const catId = (e as CustomEvent).detail
      setSelectedCategory(catId)
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
    window.addEventListener("selectCategory", handler)
    return () => window.removeEventListener("selectCategory", handler)
  }, [])

  const categoryConfig = useMemo(() => categoriesForUi.find((c) => c.id === selectedCategory), [selectedCategory, categoriesForUi])
  const dbCategories = useMemo(() => categoryConfig?.dbCategories || [], [categoryConfig])
  const sections = categoryConfig?.sections
  const isBestSellersCategory = selectedCategory === BEST_SELLERS_CATEGORY_ID
  const globalSearchResults = useMemo(() => {
    if (!debouncedSearch) return []
    return smartFilterMenuItems(menuItems, debouncedSearch)
  }, [menuItems, debouncedSearch])

  const isSearching = debouncedSearch.length > 0
  const shouldLimitItems = !isSearching && !showAllItems

  const getItemsForCategory = useCallback(
    (dbCategory: string) => {
      return menuItems.filter((item) => item.category === dbCategory)
    },
    [menuItems]
  )

  const featuredItems = useMemo(() => {
    return getBestSellerCandidates(menuItems, bestSellerOrder)
  }, [menuItems, bestSellerOrder])

  const filteredItems = useMemo(
    () => (isBestSellersCategory ? featuredItems : menuItems.filter((item) => dbCategories.includes(item.category))),
    [isBestSellersCategory, featuredItems, menuItems, dbCategories]
  )
  const visibleFilteredItems = useMemo(
    () => (shouldLimitItems ? filteredItems.slice(0, INITIAL_VISIBLE_ITEMS) : filteredItems),
    [filteredItems, shouldLimitItems]
  )
  const hiddenFilteredItemsCount = Math.max(0, filteredItems.length - visibleFilteredItems.length)
  const hiddenSectionItemsCount = useMemo(
    () =>
      sections && shouldLimitItems
        ? sections.reduce((count, section) => {
            const sectionCount = getItemsForCategory(section.dbCategory).length
            return count + Math.max(0, sectionCount - INITIAL_VISIBLE_ITEMS)
          }, 0)
        : 0,
    [getItemsForCategory, sections, shouldLimitItems]
  )
  const catalogGridClass = "grid grid-cols-1 gap-3 min-[390px]:grid-cols-2 sm:gap-4 md:grid-cols-3 md:gap-8"
  const bestSellerGridClass = isBestSellersCategory
    ? "grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 md:gap-8"
    : catalogGridClass
  const renderShowMoreButton = (hiddenCount: number) =>
    hiddenCount > 0 ? (
      <div className="mt-6 flex justify-center" dir="rtl">
        <button
          type="button"
          onClick={() => setShowAllItems(true)}
          className="min-h-12 rounded-full border border-primary/25 bg-primary/10 px-6 text-sm font-black text-primary shadow-sm transition-transform active:scale-95"
        >
          {"عرض المزيد"} ({hiddenCount})
        </button>
      </div>
    ) : null

  return (
    <div className="min-h-screen bg-background">
      {error ? (
        <div className="mx-4 mt-4 p-4 bg-red-500 text-white rounded-lg font-medium">
          <p className="text-sm">{error}</p>
        </div>
      ) : null}

      <div
        className="sticky z-30 border-b border-black/5 bg-background/88 backdrop-blur-xl"
        style={{ top: "calc(7.75rem + env(safe-area-inset-top))" }}
      >
        <div className="mx-auto max-w-6xl pb-3 md:pb-4">
          <CategoryFilter
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            categories={categoriesForUi}
          />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-5 pb-40 md:px-6 md:py-8 md:pb-32">
        {loading ? (
          <div className={catalogGridClass}>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-3 md:space-y-4">
                <div className="aspect-square bg-gray-200 rounded-xl md:rounded-2xl animate-pulse" />
                <div className="h-3 md:h-4 bg-gray-200 rounded animate-pulse w-3/4" />
                <div className="h-2 md:h-3 bg-gray-200 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : isSearching ? (
          globalSearchResults.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center" dir="rtl">
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-bold text-xl">لا توجد نتائج</p>
              <p className="text-[#4b5563] text-base mt-1">جرّب كتابة اسم الصنف بالعربي أو بالإنجليزي</p>
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {SEARCH_SUGGESTIONS.map((suggestion) => (
                  <button
                    type="button"
                    key={suggestion}
                    onClick={() => {
                      trackStorefrontEvent("search_suggestion_selected", {
                        suggestion,
                      })
                      onSearchQueryChange(suggestion)
                    }}
                    className="px-4 py-2 rounded-full border border-[#1e5631]/30 bg-white text-[var(--checkout-green)] text-sm hover:bg-[#1e5631]/5 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-muted-foreground mb-4 text-right" dir="rtl">
                {globalSearchResults.length} نتيجة لـ "{debouncedSearch}"
              </p>
              <div className={catalogGridClass}>
                {globalSearchResults.map((item, idx) => (
                  <ProductCard
                    key={item.id}
                    item={item}
                    onSelect={openProduct}
                    priority={idx < 2}
                    trayDesign={trayCardDesign}
                    forceUnifiedStyle={isBestSellersCategory}
                  />
                ))}
              </div>
            </div>
          )
        ) : sections ? (
          <div className="space-y-10 md:space-y-16">
            {sections.map((section) => {
              const sectionItems = getItemsForCategory(section.dbCategory)
              const visibleSectionItems = shouldLimitItems ? sectionItems.slice(0, INITIAL_VISIBLE_ITEMS) : sectionItems
              if (sectionItems.length === 0) return null

              return (
                <div key={section.dbCategory} className={cn("contain-layout", section.dbCategory !== sections[0]?.dbCategory && "[content-visibility:auto] [contain-intrinsic-size:1px_1200px]")}>
                  <h2 className="text-xl md:text-2xl font-bold text-[#1e293b] text-right mb-4 md:mb-8">{section.label}</h2>
                  <div className={catalogGridClass}>
                    {visibleSectionItems.map((item, idx) =>
                      item.category === "eid" ? (
                        <PackageCard key={item.id} item={item} onSelect={openProduct} priority={idx < 4 && section.dbCategory === sections[0]?.dbCategory} />
                      ) : (
                        <ProductCard key={item.id} item={item} onSelect={openProduct} priority={idx < 4 && section.dbCategory === sections[0]?.dbCategory} trayDesign={trayCardDesign} />
                      )
                    )}
                  </div>
                </div>
              )
            })}
            {renderShowMoreButton(hiddenSectionItemsCount)}
          </div>
        ) : (
          <>
            <div className={bestSellerGridClass}>
              {visibleFilteredItems.map((item, idx) =>
                item.category === "eid" && !isBestSellersCategory ? (
                  <PackageCard key={item.id} item={item} onSelect={openProduct} priority={idx < 2} />
                ) : (
                  <ProductCard
                    key={item.id}
                    item={item}
                    onSelect={openProduct}
                    priority={idx < 2}
                    trayDesign={trayCardDesign}
                    bestSellerStyle={isBestSellersCategory ? "s4" : undefined}
                    bestSellerCardConfig={isBestSellersCategory ? bestSellerCardConfig : undefined}
                  />
                )
              )}
            </div>
            {renderShowMoreButton(hiddenFilteredItemsCount)}
          </>
        )}
      </div>

      {selectedProduct ? (
        <ProductDrawer product={selectedProduct} open={!!selectedProduct} onClose={() => setSelectedProduct(null)} />
      ) : null}
    </div>
  )
}

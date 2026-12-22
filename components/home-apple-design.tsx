"use client"

import { useProductView } from "@/components/store-analytics"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Search,
  ShoppingBag,
  X,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCart, type MenuItem } from "@/components/cart-provider"
import {
  AppleAtelierHeroStage,
  AppleFlagshipHeroStage,
  AppleHeroFullBleedStage,
  ThemedAppleGridCard,
  ThemedEditorialSpotlight,
  getAppleVariationTheme,
  type AppleVariationId,
  type AppleVariationTheme,
} from "@/components/home-apple-variations"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { bannerPhoto, editableBanner, hasCustomBanner } from "@/lib/banner"
import { FeaturedBanner } from "@/components/featured-banner"
import { useCategories, type Category } from "@/hooks/use-categories"
import { useCategoryIcons } from "@/hooks/use-category-icons"
import { useCateringPhotosConfig } from "@/hooks/use-catering-photos-config"
import { useDeliveryAreas } from "@/hooks/use-delivery-areas"
import { useMenu } from "@/hooks/use-menu"
import { useOrderScheduleConfig } from "@/hooks/use-order-schedule-config"
import { getEarliestDeliverySlotLabel } from "@/lib/checkout-schedule"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import type { StorefrontHomeData } from "@/lib/storefront-home-data"
import { CATERING_TIERS } from "@/lib/catering"
import { trapFocusOnTab } from "@/lib/dialog-focus"
import { smartFilterMenuItems } from "@/lib/smart-search"
import { cn } from "@/lib/utils"
import { getSelectedTrayAddonTotal, getTrayAddonPrice } from "@/lib/tray-addons"
import { isTraySizeVariantItem, parseVariantOption } from "@/lib/tray-configurator"

// Base Apple Store Typography + Sheet Neutrals
const APPLE_FONT = 'var(--app-font-body, var(--font-tajawal), var(--font-thmanyah-sans), system-ui, sans-serif)'
const APPLE_WHITE = "#FFFFFF"
const APPLE_GRAY = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BORDER = "#D2D2D7"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_GREEN = "#1E6B45"

const BEST_ID = "editorial_best"
const CATERING_ID = "editorial_catering"
const AUTO_DISMISS_MS = 4000
const EXIT_ANIMATION_MS = 180

type ChapterCategory = { id: string; label: string; dbCategories?: string[] }

function useDialogA11y(open: boolean, setOpen: (open: boolean) => void) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    const previousTouchAction = document.body.style.touchAction
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.body.style.overflow = "hidden"
    document.body.style.touchAction = "none"

    const focusTimeout = window.setTimeout(() => containerRef.current?.focus(), 0)
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      window.clearTimeout(focusTimeout)
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.style.touchAction = previousTouchAction
      returnFocusRef.current?.focus()
    }
  }, [open, setOpen])

  return containerRef
}

function ApplePhoto({
  src,
  alt,
  className,
  sizes = "320px",
  priority = false,
}: {
  src?: string
  alt: string
  className?: string
  sizes?: string
  priority?: boolean
}) {
  if (!src) {
    return (
      <div
        className={cn("flex items-center justify-center rounded-[inherit]", className)}
        style={{ background: APPLE_GRAY }}
      >
        <ImageIcon className="h-6 w-6" style={{ color: APPLE_BORDER }} aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className={cn("relative overflow-hidden rounded-[inherit]", className)} style={{ background: APPLE_GRAY }}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  )
}

function updateMenuUrl(query: string, category?: string) {
  const url = new URL(window.location.href)
  if (category !== undefined) {
    if (category === BEST_ID) url.searchParams.delete("category")
    else url.searchParams.set("category", category)
  }
  if (query) url.searchParams.set("q", query)
  else url.searchParams.delete("q")
  window.history.replaceState(null, "", url)
}

/** Delivery fee, covered areas and the next bookable time, from the same settings checkout uses. */
function DeliveryInfoStrip({ minMinutes, theme }: { minMinutes: number; theme: AppleVariationTheme }) {
  const { areas, loading: loadingAreas, isUsingFallback } = useDeliveryAreas()
  const { config, loading: loadingSchedule } = useOrderScheduleConfig()
  const showAreas = !loadingAreas && !isUsingFallback && areas.length > 0
  const slot = loadingSchedule ? null : getEarliestDeliverySlotLabel(minMinutes, config.closedDates, config.windows)

  return (
    <details className="group rounded-[20px] bg-[#F2EDE4] px-4 text-start" style={{ color: theme.ink }}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] leading-[1.5]" style={{ color: theme.muted }}>التوصيل</span>
          <span className="flex items-center gap-1 text-[14px] font-bold leading-[1.5]">
            {showAreas ? <>من <PriceWithRiyalLogo value={Math.min(...areas.map((area) => area.price))} /></> : "حسب المنطقة"}
          </span>
        </span>
        <span className="min-w-0 flex-[1.6]">
          <span className="block text-[12px] leading-[1.5]" style={{ color: theme.muted }}>أقرب موعد</span>
          <span className="block text-[14px] font-bold leading-[1.5]">{slot ?? (loadingSchedule ? "…" : "يحدد عند الطلب")}</span>
        </span>
        <ChevronDown className="h-4 w-4 flex-shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <ul className="m-0 list-none space-y-2 border-t border-[#E5DFD6] p-0 py-3 text-[14px]">
        {showAreas ? areas.map((area) => (
          <li key={area.id} className="flex justify-between gap-3">
            <span>{area.name}</span>
            <PriceWithRiyalLogo value={area.price} />
          </li>
        )) : <li>الدمام والخبر والظهران، وتظهر الرسوم عند إتمام الطلب.</li>}
      </ul>
    </details>
  )
}

function AppleCateringSection({
  onSelectTier,
  photos,
  theme,
}: {
  onSelectTier: (tierId: string) => void
  photos: (string | null)[]
  theme: AppleVariationTheme
}) {
  return (
    <div className="space-y-8 pb-14 pt-3">
      <section className="mx-auto max-w-5xl">
        <div className="mb-3.5 px-4 text-start">
          <h2
            className="m-0 text-[24px] font-semibold leading-tight"
            style={{ color: theme.ink, fontFamily: theme.headingFont }}
          >
            من مناسباتنا.{" "}
            <span style={{ color: theme.muted }}>ضيافة تليق بضيوفك.</span>
          </h2>
        </div>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <div
              key={i}
              className="relative h-[250px] w-[205px] flex-shrink-0 snap-start overflow-hidden rounded-[22px]"
              style={{
                background: theme.surface,
                border: theme.isDark ? `1px solid ${theme.border}` : "none",
                boxShadow: theme.isDark ? "none" : "0 2px 14px rgba(0,0,0,0.04)",
              }}
            >
              {url ? (
                <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="205px" className="object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
                  <ImageIcon className="h-6 w-6" style={{ color: theme.muted }} />
                  <span className="text-xs" style={{ color: theme.muted }}>
                    صورة حقيقية من إحدى مناسباتنا
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4">
        <div className="mb-4 px-1 text-start">
          <h2
            className="m-0 text-[24px] font-semibold leading-tight"
            style={{ color: theme.ink, fontFamily: theme.headingFont }}
          >
            اختر باقتك.{" "}
            <span style={{ color: theme.muted }}>أحجام تناسب كل مناسبة.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {CATERING_TIERS.map((tier) => {
            const popular = tier.highlighted
            return (
              <div
                key={tier.id}
                className="flex flex-col rounded-[22px] p-5"
                style={{
                  background: theme.surface,
                  border: popular
                    ? `1.5px solid ${theme.accent}`
                    : theme.isDark
                      ? `1px solid ${theme.border}`
                      : "1px solid transparent",
                  boxShadow: theme.isDark ? "none" : "0 2px 14px rgba(0,0,0,0.035)",
                }}
              >
                {popular ? (
                  <span className="mb-1 text-[11.5px] font-semibold" style={{ color: theme.eyebrow }}>
                    الأكثر طلبًا
                  </span>
                ) : null}
                <h3 className="m-0 text-[21px] font-semibold" style={{ color: theme.ink }}>
                  {tier.label}
                </h3>
                <p className="mt-1 text-[13.5px] font-normal" style={{ color: theme.muted }}>
                  تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
                </p>
                <p className="mt-3 text-[25px] font-semibold" style={{ color: theme.ink }}>
                  <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                </p>
                <div className="my-4 h-px" style={{ background: theme.border }} />
                <div className="flex flex-1 flex-col gap-2.5">
                  {tier.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-[13.5px] font-normal" style={{ color: theme.ink }}>
                      <Check className="h-4 w-4 flex-shrink-0" style={{ color: theme.accent }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTier(tier.id)}
                  className="mt-5 flex h-12 w-full items-center justify-center rounded-[12px] border-none text-[15px] font-normal text-white"
                  style={{ background: popular ? theme.accent : theme.isDark ? "#2C2C2E" : theme.ink }}
                >
                  اختر هذه الباقة
                </button>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export function HomeAppleDesign({
  variationId = "hero",
  storefrontData,
}: {
  variationId?: AppleVariationId
  storefrontData?: StorefrontHomeData
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const variantQs = searchParams.get("variant") ? `&variant=${variationId}` : ""
  const isCateringMode = pathname === "/catering"

  const { menuItems, isLoading, error } = useMenu()
  const { categories, loading: loadingCategories } = useCategories(storefrontData?.categories)
  const { icons: categoryIcons } = useCategoryIcons(storefrontData?.categoryIcons)
  const { orderIds: bestSellerOrder } = useBestSellersConfig(storefrontData?.bestSellerOrder)
  const { config: cateringPhotosConfig } = useCateringPhotosConfig(storefrontData?.cateringPhotos)
  const { items: cartItems, addItem, updateQuantity, removeItem, totalItems, totalPrice } = useCart()

  const theme = useMemo(() => getAppleVariationTheme(variationId), [variationId])
  const sheetAccent = theme.accent

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "")
  useEffect(() => {
    const restoreSearch = () => setSearchQuery(new URLSearchParams(location.search).get("q") ?? "")
    window.addEventListener("popstate", restoreSearch)
    return () => window.removeEventListener("popstate", restoreSearch)
  }, [])

  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null)
  useProductView(drawerOpen ? selectedProduct?.id : undefined)
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [drawerQty, setDrawerQty] = useState(1)
  const [drawerIngredients, setDrawerIngredients] = useState<string[]>([])
  const [addedPopup, setAddedPopup] = useState<{ key: number; item: MenuItem; totalItems: number; totalPrice: number } | null>(null)
  const [addedPopupClosing, setAddedPopupClosing] = useState(false)

  const addedPopupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const addedPopupExitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chapterStripRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolledPastHero, setScrolledPastHero] = useState(false)
  useEffect(() => {
    if (variationId !== "hero-full-bar") {
      setScrolledPastHero(false)
      return
    }
    const onScroll = () => setScrolledPastHero(window.scrollY > 260)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [variationId])
  const openSearch = () => {
    setSearchOpen(true)
    setTimeout(() => searchInputRef.current?.focus(), 0)
  }

  useEffect(() => {
    return () => {
      if (addedPopupTimeoutRef.current) clearTimeout(addedPopupTimeoutRef.current)
      if (addedPopupExitTimeoutRef.current) clearTimeout(addedPopupExitTimeoutRef.current)
    }
  }, [])

  const chapterCategories = useMemo<ChapterCategory[]>(
    () => [
      { id: BEST_ID, label: "الأكثر طلبًا" },
      { id: CATERING_ID, label: "كاترينج" },
      ...categories
        .filter((c: Category) => c.isVisible)
        .map((c) => ({
          id: c.id,
          label:
            c.id === "platters_breakfast" || c.label === "بلاتر وسخانات الفطور"
              ? "فطور وبلاتر"
              : c.id === "trays" || c.label === "صواني تقديمات"
                ? "صواني"
                : c.label,
          dbCategories: c.dbCategories,
        })),
    ],
    [categories]
  )

  const requestedCategory = searchParams.get("category")
  const selectedCategory = chapterCategories.find((c) => c.id === requestedCategory)?.id ?? BEST_ID

  useEffect(() => {
    if (isLoading || loadingCategories || isCateringMode) return
    const frame = requestAnimationFrame(restoreMenuPosition)
    return () => cancelAnimationFrame(frame)
  }, [isLoading, loadingCategories, isCateringMode])

  useEffect(() => {
    router.prefetch(isCateringMode ? "/" : "/catering")
  }, [isCateringMode, router])

  const selectCategory = useCallback(
    (id: string) => {
      if (id === CATERING_ID) {
        setMenuOpen(false)
        router.push(`/catering?design=apple${variantQs}`)
        return
      }
      if (isCateringMode) {
        setMenuOpen(false)
        router.push(
          id === BEST_ID
            ? `/?design=apple${variantQs}`
            : `/?design=apple${variantQs}&category=${encodeURIComponent(id)}`
        )
        return
      }
      setSearchQuery("")
      updateMenuUrl("", id)
      setMenuOpen(false)
    },
    [isCateringMode, router, variantQs]
  )

  useEffect(() => {
    const activeId = isCateringMode ? CATERING_ID : selectedCategory
    const strip = chapterStripRef.current
    const pill = strip?.querySelector<HTMLButtonElement>(`[data-cat-id="${activeId}"]`)
    if (strip && pill) {
      const bounds = strip.getBoundingClientRect()
      const button = pill.getBoundingClientRect()
      strip.scrollBy({
        left: button.left + button.width / 2 - bounds.left - bounds.width / 2,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      })
    }
  }, [selectedCategory, isCateringMode])

  function changeSearch(value: string) {
    setSearchQuery(value)
    updateMenuUrl(value)
  }

  const isSearching = !isCateringMode && searchQuery.trim().length > 0
  const searchResults = useMemo(
    () => (isSearching ? smartFilterMenuItems(menuItems, searchQuery) : []),
    [isSearching, menuItems, searchQuery]
  )
  const isBestCategory = selectedCategory === BEST_ID
  const featuredItems = useMemo(() => getBestSellerCandidates(menuItems, bestSellerOrder), [menuItems, bestSellerOrder])
  const bestSellerIds = useMemo(() => new Set(featuredItems.slice(0, 8).map((i) => i.id)), [featuredItems])
  const trayFeaturedItem = useMemo(
    () => menuItems.find((i) => isTraySizeVariantItem(i) && i.inStock !== false) ?? menuItems.find((i) => isTraySizeVariantItem(i)),
    [menuItems]
  )

  const chapterThumbnails = useMemo(() => {
    const map = new Map<string, string>()
    const bestImg =
      categoryIcons[BEST_ID] ?? featuredItems.find((i) => i.image)?.image ?? menuItems.find((i) => i.image)?.image
    if (bestImg) map.set(BEST_ID, bestImg)
    const cateringImg =
      categoryIcons[CATERING_ID] ?? cateringPhotosConfig.photos.find((p): p is string => Boolean(p))
    if (cateringImg) map.set(CATERING_ID, cateringImg)
    for (const cat of chapterCategories) {
      if (cat.id === BEST_ID || cat.id === CATERING_ID) continue
      const customIcon = categoryIcons[cat.id]
      if (customIcon) {
        map.set(cat.id, customIcon)
        continue
      }
      const match =
        menuItems.find((i) => i.image && i.inStock !== false && (cat.dbCategories || []).includes(i.category)) ??
        menuItems.find((i) => i.image && (cat.dbCategories || []).includes(i.category))
      if (match?.image) map.set(cat.id, match.image)
    }
    return map
  }, [featuredItems, menuItems, chapterCategories, cateringPhotosConfig.photos, categoryIcons])

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of cartItems) {
      map.set(entry.id, (map.get(entry.id) ?? 0) + entry.quantity)
    }
    return map
  }, [cartItems])

  const activeCategory = chapterCategories.find((c) => c.id === selectedCategory)
  const baseGrid = useMemo(
    () =>
      isBestCategory
        ? featuredItems
        : menuItems.filter((item) => (activeCategory?.dbCategories || []).includes(item.category)),
    [isBestCategory, featuredItems, menuItems, activeCategory]
  )
  const gridItems = isSearching ? searchResults : baseGrid
  const banner = storefrontData?.banner
  const featuredProduct = banner && editableBanner(banner).mode === "product"
    ? menuItems.find(item => item.id === banner.featured_product_id)
    : undefined
  const heroItem = !isSearching
    ? (featuredItems.find((i) => Boolean(i.image) && i.inStock !== false) ?? featuredItems.find((i) => Boolean(i.image)) ?? featuredItems[0])
    : undefined
  const isPosterDesign = variationId === "hero" || variationId === "hero-bar"
  const heroShowsProduct = isPosterDesign && Boolean(heroItem?.image) && !(banner && hasCustomBanner(banner))
  // Don't repeat the product the hero already shows.
  const remainingGridItems =
    isBestCategory && heroShowsProduct && gridItems.length > 1 ? gridItems.filter((i) => i.id !== heroItem?.id) : gridItems
  const posterItems = isBestCategory && isPosterDesign ? remainingGridItems.slice(0, 2) : []
  const listItems = remainingGridItems.slice(posterItems.length)
  // The soonest any available product could be booked; checkout recalculates for the actual cart.
  const fastestPrepMinutes = useMemo(() => {
    // Same rules as app/checkout/page.tsx: a stored 24 means 24 hours, plus a 120-minute delivery buffer.
    const times = menuItems.filter((i) => i.inStock !== false).map((i) => (i.makingTime === 24 ? 24 * 60 : i.makingTime || 0))
    return (times.length > 0 ? Math.min(...times) : 0) + 120
  }, [menuItems])

  const drawerGallery = useMemo(() => {
    if (!selectedProduct) return []
    return Array.from(new Set([selectedProduct.image, ...(selectedProduct.images ?? [])].filter(Boolean)))
  }, [selectedProduct])

  const drawerVariantOptions = useMemo(
    () =>
      selectedProduct?.limit === 1 && (selectedProduct.ingredients?.length ?? 0) > 0
        ? (selectedProduct.ingredients ?? []).map((raw) => ({ raw, ...parseVariantOption(raw, selectedProduct.price) }))
        : [],
    [selectedProduct]
  )
  const drawerHasSingleVariant = drawerVariantOptions.length > 0
  const drawerMultiOptions =
    !drawerHasSingleVariant && selectedProduct?.ingredients?.length
      ? selectedProduct.ingredients.map((raw) => ({ raw, ...parseVariantOption(raw, selectedProduct.price) }))
      : []
  const drawerMaxMultiSelections = selectedProduct?.limit || 0
  const selectedVariant = drawerHasSingleVariant
    ? drawerVariantOptions.find((opt) => opt.raw === drawerIngredients[0])
    : undefined
  const drawerBasePrice = selectedVariant?.price ?? selectedProduct?.price ?? 0
  const drawerUnitPrice = drawerBasePrice + getSelectedTrayAddonTotal(selectedProduct?.ingredients ?? [], drawerIngredients)
  const isAtelier = variationId === "atelier"
  const drawerTotal = selectedProduct ? drawerUnitPrice * drawerQty : 0
  const drawerOutOfStock = selectedProduct?.inStock === false

  const openProduct = useCallback(
    (item: MenuItem) => {
      if (isTraySizeVariantItem(item)) {
        rememberMenuPosition()
        router.push(`/product/${item.id}`)
        return
      }
      setSelectedProduct(item)
      setActiveImageIdx(0)
      setDrawerQty(1)
      const firstOption = item.ingredients?.[0]
      setDrawerIngredients(item.limit === 1 && firstOption && !getTrayAddonPrice(firstOption) ? [firstOption] : [])
      setDrawerOpen(true)
    },
    [router]
  )

  const closeAddedPopup = useCallback(() => {
    if (addedPopupExitTimeoutRef.current) return
    if (addedPopupTimeoutRef.current) clearTimeout(addedPopupTimeoutRef.current)
    setAddedPopupClosing(true)
    addedPopupExitTimeoutRef.current = setTimeout(() => {
      setAddedPopup(null)
      setAddedPopupClosing(false)
      addedPopupExitTimeoutRef.current = null
    }, EXIT_ANIMATION_MS)
  }, [])

  const showAddedToCartPopup = useCallback(
    (item: MenuItem, quantity: number) => {
      if (addedPopupExitTimeoutRef.current) {
        clearTimeout(addedPopupExitTimeoutRef.current)
        addedPopupExitTimeoutRef.current = null
      }
      setAddedPopupClosing(false)
      if (addedPopupTimeoutRef.current) clearTimeout(addedPopupTimeoutRef.current)
      setAddedPopup({ key: Date.now(), item, totalItems: totalItems + quantity, totalPrice: totalPrice + item.price * quantity })
      addedPopupTimeoutRef.current = setTimeout(closeAddedPopup, AUTO_DISMISS_MS)
    },
    [totalItems, totalPrice, closeAddedPopup]
  )

  const goCheckout = useCallback(() => {
    closeAddedPopup()
    rememberMenuPosition()
    router.push(searchParams.get("preview") === "1" ? `/checkout?variant=${variationId}&preview=1` : "/checkout")
  }, [closeAddedPopup, router, variationId, searchParams])

  const toggleDrawerIngredient = (raw: string) => {
    if (drawerHasSingleVariant) {
      setDrawerIngredients((current) => (getTrayAddonPrice(raw) && current.includes(raw) ? [] : [raw]))
      return
    }
    setDrawerIngredients((prev) => {
      if (prev.includes(raw)) return prev.filter((v) => v !== raw)
      if (drawerMaxMultiSelections > 0 && prev.length >= drawerMaxMultiSelections) return prev
      return [...prev, raw]
    })
  }

  const addFromDrawer = (expressCheckout = false) => {
    if (!selectedProduct || selectedProduct.inStock === false) return
    const selectedLabels = drawerIngredients.map((raw) => parseVariantOption(raw, selectedProduct.price).label).filter(Boolean)
    const itemToAdd = { ...selectedProduct, price: drawerUnitPrice }
    addItem(itemToAdd, drawerQty, selectedLabels.length > 0 ? selectedLabels : undefined)
    setDrawerOpen(false)
    if (expressCheckout) {
      rememberMenuPosition()
      router.push(searchParams.get("preview") === "1" ? `/checkout?variant=${variationId}&preview=1` : "/checkout")
      return
    }
    showAddedToCartPopup(itemToAdd, drawerQty)
  }

  const productsRef = useRef<HTMLDivElement | null>(null)
  const scrollAfterSwitchRef = useRef(false)
  const scrollToProducts = (behavior: ScrollBehavior) =>
    requestAnimationFrame(() => productsRef.current?.scrollIntoView({ behavior, block: "start" }))
  const browseBestSellers = () => {
    if (!isBestCategory) selectCategory(BEST_ID)
    scrollToProducts(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth")
  }
  // The strip stays pinned, so start the new category from its top when picked mid-list.
  const pickChapter = (id: string) => {
    const scrolledPastTop = (productsRef.current?.getBoundingClientRect().top ?? 0) < 0
    if (id !== CATERING_ID && scrolledPastTop) {
      if (id === selectedCategory) scrollToProducts("instant")
      else scrollAfterSwitchRef.current = true
    }
    selectCategory(id)
  }
  // Wait for the new category to render; scrolling earlier lands off target.
  useEffect(() => {
    if (!scrollAfterSwitchRef.current) return
    scrollAfterSwitchRef.current = false
    productsRef.current?.scrollIntoView({ behavior: "instant", block: "start" })
  }, [selectedCategory])

  const scrollChapters = (dir: 1 | -1) => {
    chapterStripRef.current?.scrollBy({ left: dir * 220, behavior: "smooth" })
  }

  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)
  const textOnlyFeature = banner && (banner.mode || featuredProduct) && !bannerPhoto(editableBanner(banner), featuredProduct?.image || "")
  const heroOverlayBar =
    variationId === "hero-full-bar" && !textOnlyFeature && !isSearching && !isCateringMode && !isLoading && !searchOpen
  const barOverHero = heroOverlayBar && !scrolledPastHero

  const drawerActions = drawerOpen && selectedProduct && (
    <>
      {/* Clean Quantity Row */}
      <div className={isAtelier ? "flex items-center justify-between gap-3" : "mt-6 flex items-center justify-between gap-3"}>
        <span className="text-[14.5px] font-medium" style={{ color: APPLE_MUTED }}>
          الكمية
        </span>
        <div className="flex h-11 items-center rounded-[12px] px-1" style={{ background: APPLE_GRAY }}>
          <button
            type="button"
            onClick={() => setDrawerQty((q) => q + 1)}
            aria-label="زيادة"
            className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[18px] font-medium"
            style={{ color: APPLE_INK }}
          >
            +
          </button>
          <span className="min-w-[24px] text-center text-[15px] font-semibold tabular-nums">{drawerQty}</span>
          <button
            type="button"
            onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
            aria-label="تقليل"
            className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[18px] font-medium"
            style={{ color: APPLE_INK }}
          >
            –
          </button>
        </div>
      </div>

      <div className={isAtelier ? "mt-3" : "mt-6 space-y-2.5"}>
        <button
          type="button"
          disabled={drawerOutOfStock}
          onClick={() => addFromDrawer(false)}
          className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border-none text-[15.5px] font-normal text-white transition-opacity active:opacity-90 disabled:opacity-45"
          style={{ background: drawerOutOfStock ? APPLE_MUTED : sheetAccent }}
        >
          {drawerOutOfStock ? (
            "نفذت الكمية"
          ) : (
            <>
              <span>أضف إلى السلة</span>
              <span aria-hidden="true">·</span>
              <PriceWithRiyalLogo value={drawerTotal} />
            </>
          )}
        </button>
      </div>
    </>
  )

  return (
    <div
      className="min-h-dvh"
      dir="rtl"
      style={{ background: theme.canvas, color: theme.ink, fontFamily: APPLE_FONT }}
    >
      {/* Pure Seamless Borderless Top Bar */}
      <header
        className={cn(
          "sticky top-0 z-40 transition-colors duration-200",
          heroOverlayBar && "-mb-12",
          !barOverHero && "backdrop-blur-sm"
        )}
        style={{ background: barOverHero ? "transparent" : theme.headerBg }}
      >
        {variationId === "hero" || variationId === "hero-full-bar" ? (
          /* Hero Original: Exact Apple.com mobile bar — Amal Snacks on left, Search + Bag (with bottom-right black badge) + 2-dash on right */
          <div
            dir="ltr"
            className={cn(
              "mx-auto flex h-12 max-w-5xl items-center justify-between px-4 transition-colors",
              barOverHero && "drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]"
            )}
          >
            <button
              type="button"
              onClick={() => selectCategory(BEST_ID)}
              className="flex min-h-11 items-center border-none bg-transparent px-2 text-[17px] font-semibold"
              style={{ color: barOverHero ? "#FFFFFF" : "#1D1D1F" }}
            >
              أمل سناكس
            </button>

            <div className="-me-2 flex items-center gap-1">
              {!isCateringMode ? (
                <button
                  type="button"
                  onClick={openSearch}
                  aria-label="بحث"
                  className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                  style={{ color: barOverHero ? "#FFFFFF" : "#1D1D1F" }}
                >
                  <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="فتح السلة"
                className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: barOverHero ? "#FFFFFF" : "#1D1D1F" }}
              >
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
                {totalItems > 0 ? (
                  <span
                    className="absolute bottom-2 right-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums"
                    style={{
                      background: barOverHero ? "#FFFFFF" : "#1D1D1F",
                      color: barOverHero ? "#1D1D1F" : "#FFFFFF",
                    }}
                  >
                    {totalItems}
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="فتح القائمة"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              >
                <span className="flex flex-col items-center justify-center gap-[6px]">
                  <span
                    className="h-[1.4px] w-[17px] rounded-full"
                    style={{ background: barOverHero ? "#FFFFFF" : "#1D1D1F" }}
                  />
                  <span
                    className="h-[1.4px] w-[17px] rounded-full"
                    style={{ background: barOverHero ? "#FFFFFF" : "#1D1D1F" }}
                  />
                </span>
              </button>
            </div>
          </div>
        ) : variationId === "hero-bar" ? (
          /* Hero 2 Top Bar: Thmanyah Serif name on left, Search + sharp tote Cart + asymmetric two-dash on right */
          <div dir="ltr" className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4">
            <button
              type="button"
              onClick={() => selectCategory(BEST_ID)}
              className="flex min-h-11 items-center border-none bg-transparent px-2 text-[18px] font-bold leading-none"
              style={{
                color: theme.ink,
                fontFamily: "var(--app-font-heading, var(--font-thmanyah-serif-text), var(--font-tajawal), serif)",
              }}
            >
              أمل سناكس
            </button>

            <div className="-me-2 flex items-center gap-0.5">
              {!isCateringMode ? (
                <button
                  type="button"
                  onClick={openSearch}
                  aria-label="بحث"
                  className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                  style={{ color: theme.ink }}
                >
                  <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="فتح السلة"
                className="relative flex h-11 items-center gap-1.5 rounded-full border-none bg-transparent px-2.5"
                style={{ color: theme.ink }}
              >
                {totalItems > 0 ? (
                  <PriceWithRiyalLogo
                    value={totalPrice}
                    className="text-[12.5px] font-semibold text-[#C23862]"
                    iconClassName="h-[0.9em] w-[0.9em]"
                  />
                ) : null}
                <span className="relative inline-flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    className="h-[19px] w-[19px]"
                    aria-hidden="true"
                  >
                    <rect x="4" y="10.5" width="16" height="10.5" />
                    <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
                  </svg>
                  {totalItems > 0 ? (
                    <span className="absolute -bottom-1.5 -right-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#C23862] px-1 text-[10px] font-semibold tabular-nums text-white">
                      {totalItems}
                    </span>
                  ) : null}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="فتح القائمة"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              >
                <span className="flex flex-col items-end justify-center gap-[5px]">
                  <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: theme.ink }} />
                  <span className="h-[1.4px] w-[10px] rounded-full" style={{ background: theme.ink }} />
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto grid h-12 max-w-5xl grid-cols-[1fr_auto_1fr] items-center px-4">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="فتح القائمة"
              className="-ms-2.5 flex h-11 w-11 items-center justify-center justify-self-start rounded-full border-none bg-transparent"
            >
              <span className="flex flex-col items-center justify-center gap-[5px]">
                <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: theme.ink }} />
                <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: theme.ink }} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectCategory(BEST_ID)}
              className="flex min-h-11 items-center justify-self-center border-none bg-transparent px-2 text-[17px] font-semibold tracking-tight"
              style={{ color: theme.ink, fontFamily: theme.headingFont }}
            >
              أمل سناكس
            </button>

            <div className="-me-2 flex items-center gap-0.5 justify-self-end">
              {!isCateringMode ? (
                <button
                  type="button"
                  onClick={openSearch}
                  aria-label="بحث"
                  className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                  style={{ color: theme.ink }}
                >
                  <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="فتح السلة"
                className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: theme.ink }}
              >
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
                {totalItems > 0 ? (
                  <span
                    className="absolute bottom-2 end-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums"
                    style={{
                      background: theme.isDark ? "#FFFFFF" : theme.ink,
                      color: theme.isDark ? "#111111" : "#FFFFFF",
                    }}
                  >
                    {totalItems}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        )}
        {/* Whisper-Quiet Borderless Search Pill (keeps 16px iOS font + E2E textbox contract) */}
        {!isCateringMode && (searchOpen || isSearching) ? (
          <div className="mx-auto max-w-5xl px-4 py-2">
            <div
              className="flex h-11 items-center gap-2.5 rounded-full px-4 transition-shadow"
              style={{
                background: theme.canvas === "#FFFFFF" ? theme.surface : "rgba(255,255,255,0.88)",
                border: theme.isDark ? `1px solid ${theme.border}` : "none",
                boxShadow: theme.isDark ? "none" : "0 1px 6px rgba(0,0,0,0.025)",
              }}
            >
              <Search className="h-4 w-4 flex-shrink-0" style={{ color: theme.muted }} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                aria-label="البحث في القائمة"
                placeholder="ابحث في أمل سناك..."
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base font-normal outline-none placeholder:text-[#86868B]"
                style={{ color: theme.ink }}
              />
              {isSearching || searchOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    changeSearch("")
                    setSearchOpen(false)
                  }}
                  aria-label="مسح البحث"
                  className="flex h-11 w-11 -me-2.5 items-center justify-center rounded-full border-none bg-transparent"
                  style={{ color: theme.muted }}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      {/* Added-to-Bag Notification */}
      {addedPopup ? (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 mx-auto max-w-5xl px-4">
          <div
            className={cn(
              "pointer-events-auto ms-auto w-[250px] rounded-[20px] border p-4",
              addedPopupClosing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
            )}
            style={{ background: APPLE_WHITE, borderColor: APPLE_BORDER_SOFT, boxShadow: "0 18px 40px rgba(0,0,0,0.16)" }}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[12px] font-semibold" style={{ color: APPLE_GREEN }}>
                ✓ أُضيف إلى السلة
              </span>
              <button
                type="button"
                onClick={closeAddedPopup}
                aria-label="إغلاق"
                className="flex h-8 w-8 items-center justify-center rounded-full border-none bg-transparent text-[16px]"
                style={{ color: APPLE_MUTED }}
              >
                ×
              </button>
            </div>
            <div className="mb-3 flex items-center gap-2.5 border-b pb-2.5" style={{ borderColor: APPLE_BORDER_SOFT }}>
              <ApplePhoto src={addedPopup.item.image} alt={addedPopup.item.name} className="h-11 w-11 flex-shrink-0 rounded-[10px]" sizes="44px" />
              <div className="min-w-0 flex-1 text-start">
                <p className="m-0 truncate text-[13px] font-semibold" style={{ color: APPLE_INK }}>
                  {addedPopup.item.name}
                </p>
                <p className="m-0 text-[12px] font-normal" style={{ color: APPLE_MUTED }}>
                  <PriceWithRiyalLogo value={addedPopup.totalPrice} /> · {addedPopup.totalItems} أصناف
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={goCheckout}
              className="flex h-11 w-full items-center justify-center rounded-[12px] border-none text-[14px] font-normal text-white"
              style={{ background: sheetAccent }}
            >
              إتمام الطلب
            </button>
          </div>
        </div>
      ) : null}

      <main className={totalItems > 0 ? "pb-[calc(6rem+env(safe-area-inset-bottom))]" : "pb-[max(3rem,env(safe-area-inset-bottom))]"}>
        {error ? (
          <div className="mx-auto mt-3 max-w-5xl px-4">
            <div className="rounded-[14px] p-3.5 text-sm font-medium text-white" style={{ background: APPLE_INK }}>
              {error}
            </div>
          </div>
        ) : null}

        {/* Variation-Specific Above-the-Fold Hero Stage (Hero / Hero Full / Poster / Seamless / Full Story / Atelier) */}
        {!isSearching && !isCateringMode && !isLoading ? (
          banner && hasCustomBanner(banner) ? (
            <FeaturedBanner
              item={featuredProduct}
              config={banner}
              theme={theme}
              onOpen={openProduct}
              onOpenCatering={() => selectCategory(CATERING_ID)}
            />
          ) : variationId === "hero-full" || variationId === "hero-full-bar" || variationId === "story" ? (
            <AppleHeroFullBleedStage
              heroItem={heroItem}
              theme={theme}
              onOpenItem={openProduct}
              onOpenCatering={() => selectCategory(CATERING_ID)}
            />
          ) : variationId === "atelier" ? (
            <AppleAtelierHeroStage
              heroItem={heroItem}
              theme={theme}
              onOpenItem={openProduct}
            />
          ) : (
            <AppleFlagshipHeroStage
              heroItem={heroItem}
              theme={theme}
              onOpenItem={openProduct}
              onBrowse={browseBestSellers}
              onOpenCatering={() => selectCategory(CATERING_ID)}
            />
          )
        ) : null}

        {/* Variation-Specific Category Navigation Bar — pinned so the photos slide under the header and the labels stay visible */}
        <div
          className="sticky z-30"
          style={{
            top: (searchOpen ? 60 : 0) + (variationId === "hero" ? -36 : variationId === "hero-bar" ? -34 : -44),
            background: theme.headerBg,
          }}
        >
          {!isSearching ? (
            variationId === "hero-full" || variationId === "hero-full-bar" || variationId === "story" || variationId === "atelier" ? (
              /* Hero Full: Large Clean Apple Squircle Photo Tiles (72x72 rounded-[22px]) */
              <div className="relative mx-auto max-w-5xl py-4">
                <button
                  type="button"
                  onClick={() => scrollChapters(1)}
                  aria-label="الأقسام السابقة"
                  className="absolute start-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/92 shadow-sm sm:flex"
                  style={{ color: theme.muted }}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollChapters(-1)}
                  aria-label="الأقسام التالية"
                  className="absolute end-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/92 shadow-sm sm:flex"
                  style={{ color: theme.muted }}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div
                  ref={chapterStripRef}
                  data-category-strip
                  className="flex gap-2 overflow-x-auto px-4 pb-1 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {chapterCategories.map((cat) => {
                    const isCatering = cat.id === CATERING_ID
                    const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                    const thumbSrc = chapterThumbnails.get(cat.id)
                    return (
                      <button
                        key={cat.id}
                        data-cat-id={cat.id}
                        type="button"
                        onClick={() => pickChapter(cat.id)}
                        aria-label={cat.label}
                        aria-pressed={isActive}
                        className="flex w-[80px] flex-shrink-0 flex-col items-center gap-2 border-none bg-transparent p-0 text-center transition-transform active:scale-95 focus-visible:-outline-offset-2 [-webkit-tap-highlight-color:transparent]"
                      >
                        <span
                          className="relative block h-[72px] w-[72px] overflow-hidden rounded-[22px] transition-all"
                          style={{
                            background: theme.surface,
                            boxShadow: isActive
                              ? "0 6px 18px rgba(0,0,0,0.1)"
                              : "0 2px 10px rgba(0,0,0,0.06)",
                            transform: isActive ? "scale(1.03)" : "none",
                          }}
                        >
                          <ApplePhoto src={thumbSrc} alt="" className="h-full w-full" sizes="72px" />
                        </span>
                        <span
                          className="line-clamp-2 w-full rounded-xl border-[1.5px] px-1 py-0.5 text-[12px] leading-[1.3]"
                          style={{
                            background: isActive ? "#FDF1F4" : "transparent",
                            color: isActive ? theme.accent : theme.muted,
                            fontWeight: isActive ? 700 : 500,
                            borderColor: isActive ? theme.accent : "transparent",
                          }}
                        >
                          {cat.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : variationId === "hero-bar" ? (
              /* Hero 2: Apple.com Chapter Bar — pure white strip with visible mobile < > side paddles & soft vertical edge fade */
              <div className="bg-white py-2.5">
                <div className="relative mx-auto max-w-5xl">
                  {/* Right (RTL start) Apple Paddle + Soft Edge Fade */}
                  <button
                    type="button"
                    onClick={() => scrollChapters(1)}
                    aria-label="الأقسام السابقة"
                    className="absolute inset-y-0 start-0 z-10 flex w-9 items-center justify-center border-none bg-white/95 outline-none focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]"
                    style={{
                      color: "#6E6E73",
                      boxShadow: "-8px 0 14px -6px rgba(0,0,0,0.08)",
                    }}
                  >
                    <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  </button>

                  {/* Left (RTL end) Apple Paddle + Soft Edge Fade */}
                  <button
                    type="button"
                    onClick={() => scrollChapters(-1)}
                    aria-label="الأقسام التالية"
                    className="absolute inset-y-0 end-0 z-10 flex w-9 items-center justify-center border-none bg-white/95 outline-none focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]"
                    style={{
                      color: "#6E6E73",
                      boxShadow: "8px 0 14px -6px rgba(0,0,0,0.08)",
                    }}
                  >
                    <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.7} />
                  </button>

                  {/* Soft inward white gradient feather next to both paddles */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 start-9 z-[5] w-5"
                    style={{
                      background: "linear-gradient(to left, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%)",
                    }}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 end-9 z-[5] w-5"
                    style={{
                      background: "linear-gradient(to right, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0) 100%)",
                    }}
                  />

                  <div
                    ref={chapterStripRef}
                    data-category-strip
                    className="flex gap-6 overflow-x-auto px-12 py-1 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  >
                    {chapterCategories.map((cat) => {
                      const isCatering = cat.id === CATERING_ID
                      const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                      const thumbSrc = chapterThumbnails.get(cat.id)
                      return (
                        <button
                          key={cat.id}
                          data-cat-id={cat.id}
                          type="button"
                          onClick={() => pickChapter(cat.id)}
                          aria-label={cat.label}
                          aria-pressed={isActive}
                          className="flex min-w-[74px] flex-shrink-0 flex-col items-center gap-2 border-none bg-transparent px-1 py-0 text-center transition-transform active:scale-95 focus-visible:-outline-offset-2 [-webkit-tap-highlight-color:transparent]"
                        >
                          <span
                            className="relative block h-16 w-16 overflow-hidden rounded-[15px] transition-transform"
                            style={{
                              background: "#F5F5F7",
                              transform: isActive ? "scale(1.04)" : "none",
                            }}
                          >
                            <ApplePhoto src={thumbSrc} alt="" className="h-full w-full" sizes="64px" />
                          </span>
                          <span
                            className="whitespace-nowrap rounded-xl border-[1.5px] px-2 py-0.5 text-[12px] leading-[1.3]"
                            style={{
                              background: isActive ? "#FDF1F4" : "transparent",
                              color: isActive ? theme.accent : theme.muted,
                              fontWeight: isActive ? 700 : 500,
                              borderColor: isActive ? theme.accent : "transparent",
                            }}
                          >
                            {cat.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Hero: Borderless Floating Apple Visual Chapter Nav */
              <div className="relative mx-auto max-w-5xl py-4">
                <button
                  type="button"
                  onClick={() => scrollChapters(1)}
                  aria-label="الأقسام السابقة"
                  className="absolute start-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none shadow-sm sm:flex"
                  style={{ background: theme.isDark ? "rgba(28,28,30,0.9)" : "rgba(255,255,255,0.92)", color: theme.muted }}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollChapters(-1)}
                  aria-label="الأقسام التالية"
                  className="absolute end-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none shadow-sm sm:flex"
                  style={{ background: theme.isDark ? "rgba(28,28,30,0.9)" : "rgba(255,255,255,0.92)", color: theme.muted }}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div
                  ref={chapterStripRef}
                  data-category-strip
                  className="flex gap-5 overflow-x-auto px-5 pb-1 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {chapterCategories.map((cat) => {
                    const isCatering = cat.id === CATERING_ID
                    const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                    const thumbSrc = chapterThumbnails.get(cat.id)
                    return (
                      <button
                        key={cat.id}
                        data-cat-id={cat.id}
                        type="button"
                        onClick={() => pickChapter(cat.id)}
                        aria-label={cat.label}
                        aria-pressed={isActive}
                        className="flex w-[76px] flex-shrink-0 flex-col items-center gap-2 border-none bg-transparent p-0 text-center transition-transform active:scale-95 focus-visible:-outline-offset-2 [-webkit-tap-highlight-color:transparent]"
                      >
                        <span
                          className="relative block h-16 w-16 overflow-hidden rounded-[14px] transition-transform"
                          style={{
                            background: theme.surface,
                            boxShadow: theme.isDark ? "0 2px 12px rgba(0,0,0,0.45)" : "0 2px 10px rgba(0,0,0,0.06)",
                            transform: isActive ? "scale(1.04)" : "none",
                          }}
                        >
                          <ApplePhoto src={thumbSrc} alt="" className="h-full w-full" sizes="64px" />
                        </span>
                        <span
                          className="line-clamp-2 w-full rounded-xl border-[1.5px] px-1 py-0.5 text-[12px] leading-[1.3]"
                          style={{
                            background: isActive ? "#FDF1F4" : "transparent",
                            color: isActive ? theme.accent : theme.muted,
                            fontWeight: isActive ? 700 : 500,
                            borderColor: isActive ? theme.accent : "transparent",
                          }}
                        >
                          {cat.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          ) : null}
        </div>

        {!isSearching && !isCateringMode ? (
          <div ref={productsRef} className="mx-auto max-w-5xl scroll-mt-24 px-4 pt-4">
            <DeliveryInfoStrip minMinutes={fastestPrepMinutes} theme={theme} />
            <h2 className="m-0 mt-6 text-[22px] font-bold leading-[1.4]" style={{ color: theme.ink }}>
              {activeCategory?.label}
            </h2>
          </div>
        ) : null}

        {/* Main Content */}
        {isSearching ? (
          <section className="mx-auto max-w-5xl px-4 pt-4">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="m-0 text-[18px] font-semibold" style={{ color: theme.ink }}>
                نتائج البحث{" "}
                <span className="font-normal" style={{ color: theme.muted }}>({gridItems.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => changeSearch("")}
                className="min-h-11 border-none bg-transparent px-2 text-sm font-normal"
                style={{ color: theme.accent }}
              >
                عرض الكل
              </button>
            </div>
            {gridItems.length === 0 ? (
              <div
                className="rounded-[22px] px-6 py-12 text-center text-sm"
                style={{ background: theme.surface, color: theme.muted }}
              >
                لا توجد نتائج مطابقة لبحثك
              </div>
            ) : (
              <div
                className={
                  variationId === "hero" || variationId === "hero-bar"
                    ? "-mx-4 grid grid-cols-1 gap-2.5 bg-white sm:mx-0 sm:grid-cols-2"
                    : variationId === "hero-full" || variationId === "hero-full-bar"
                      ? "-mx-4 grid grid-cols-1 divide-y-[10px] divide-white sm:mx-0"
                      : variationId === "story"
                        ? "-mx-4 grid grid-cols-1 gap-2.5 bg-white sm:mx-0"
                        : variationId === "atelier"
                          ? "-mx-4 grid grid-cols-1 gap-y-12 sm:mx-0 sm:grid-cols-2 sm:gap-x-6"
                          : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
                }
              >
                {gridItems.map((item) => (
                  <ThemedAppleGridCard
                    key={item.id}
                    item={item}
                    inCartQty={cartQtyById.get(item.id) ?? 0}
                    isBestSeller={bestSellerIds.has(item.id)}
                    theme={theme}
                    onOpen={openProduct}
                  />
                ))}
              </div>
            )}
          </section>
        ) : isCateringMode ? (
          <AppleCateringSection
            onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}`)}
            photos={cateringPhotosConfig.photos}
            theme={theme}
          />
        ) : isLoading ? (
          <div className="mx-auto max-w-5xl space-y-3.5 px-4 pt-4">
            <div
              className="aspect-[4/3.6] rounded-[26px] motion-safe:animate-pulse"
              style={{ background: theme.surface }}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="aspect-[3/4.2] rounded-[22px] motion-safe:animate-pulse" style={{ background: theme.surface }} />
              <div className="aspect-[3/4.2] rounded-[22px] motion-safe:animate-pulse" style={{ background: theme.surface }} />
            </div>
          </div>
        ) : gridItems.length === 0 ? (
          <div className="mx-auto mt-5 max-w-5xl px-4">
            <div
              className="rounded-[24px] px-6 py-14 text-center text-sm"
              style={{ background: theme.surface, color: theme.muted }}
            >
              لا توجد أصناف في هذا القسم حاليًا
            </div>
          </div>
        ) : (
          <div key={`${selectedCategory}-${variationId}`} className="mx-auto max-w-5xl space-y-3.5 px-4 pt-3.5 motion-safe:animate-fade-in">
            {posterItems.length > 0 ? (
              <section className="-mx-4 grid grid-cols-1 gap-3 sm:mx-0 sm:grid-cols-2">
                {posterItems.map((item) => (
                  <ThemedAppleGridCard
                    key={item.id}
                    item={item}
                    inCartQty={cartQtyById.get(item.id) ?? 0}
                    isBestSeller={bestSellerIds.has(item.id)}
                    theme={theme}
                    onOpen={openProduct}
                  />
                ))}
              </section>
            ) : null}

            {/* Big cards for الأكثر طلبًا (Hero designs: only the two above); compact 2-column cards otherwise */}
            <section
              className={
                !isBestCategory
                  ? variationId === "atelier"
                    ? "-mx-4 grid grid-cols-2 gap-px border-y border-[#E6E2DC] bg-[#E6E2DC] sm:mx-0 sm:border-x"
                    : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
                  : variationId === "hero-full" || variationId === "hero-full-bar"
                      ? "-mx-4 grid grid-cols-1 divide-y-[10px] divide-white sm:mx-0"
                      : variationId === "story"
                        ? "-mx-4 grid grid-cols-1 gap-2.5 bg-white sm:mx-0"
                        : variationId === "atelier"
                          ? "-mx-4 grid grid-cols-1 gap-y-12 pt-2 sm:mx-0 sm:grid-cols-2 sm:gap-x-6"
                          : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
              }
            >
              {listItems.slice(0, 4).map((item) => (
                <ThemedAppleGridCard
                  key={item.id}
                  item={item}
                  inCartQty={cartQtyById.get(item.id) ?? 0}
                  isBestSeller={bestSellerIds.has(item.id)}
                  theme={theme}
                  onOpen={openProduct}
                  compact={!isBestCategory || isPosterDesign}
                />
              ))}

              {remainingGridItems.length >= 2 ? (
                <ThemedEditorialSpotlight
                  photos={cateringPhotosConfig.photos}
                  theme={theme}
                  onOpenCatering={() => selectCategory(CATERING_ID)}
                />
              ) : null}

              {listItems.slice(4).map((item) => (
                <ThemedAppleGridCard
                  key={item.id}
                  item={item}
                  inCartQty={cartQtyById.get(item.id) ?? 0}
                  isBestSeller={bestSellerIds.has(item.id)}
                  theme={theme}
                  onOpen={openProduct}
                  compact={!isBestCategory || isPosterDesign}
                />
              ))}
            </section>
          </div>
        )}
      </main>

      {/* Thumb-Reach Floating Checkout Bar */}
      {totalItems > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div
            className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-full px-3 py-2 shadow-[0_12px_32px_rgba(26,23,24,0.22)]"
            style={{ background: theme.ink, color: "#FFFFFF" }}
          >
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-11 items-center gap-2.5 border-none bg-transparent ps-2 text-start text-white"
            >
              <span
                className="flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[12px] font-bold tabular-nums text-white"
                style={{ background: theme.accent }}
              >
                {totalItems}
              </span>
              <span className="text-[14px] font-semibold">
                <PriceWithRiyalLogo value={totalPrice} />
              </span>
            </button>

            <button
              type="button"
              onClick={goCheckout}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-none px-5 text-[14px] font-bold text-white"
              style={{ background: theme.accent }}
            >
              <span>إتمام الطلب</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Pure White Airy Product Sheet + Stacked Dual CTAs (Apple Screenshot 4) */}
      {drawerOpen && selectedProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl" style={{ fontFamily: APPLE_FONT }}>
          <div onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-sm motion-safe:animate-fade-in" />
          <div
            ref={drawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="apple-product-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, drawerDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[520px] flex-col overflow-hidden rounded-t-[26px] bg-white outline-none motion-safe:animate-slide-up"
          >
            {/* Minimal Translucent Sheet Sub-Header */}
            <div
              className="flex h-12 flex-shrink-0 items-center justify-between border-b px-5 backdrop-blur-xl"
              style={{ borderColor: APPLE_BORDER_SOFT, background: "rgba(255,255,255,0.92)" }}
            >
              <h2 id="apple-product-title" className="m-0 truncate text-[17px] font-semibold" style={{ color: APPLE_INK }}>
                {selectedProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 -me-2 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: APPLE_INK }}
              >
                <ChevronDown className="h-5 w-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-5 pt-4 ${isAtelier ? "pb-5" : "pb-[max(2rem,env(safe-area-inset-bottom))]"}`}>
              {/* Airy Studio Photo + Optional Thumbnail Strip */}
              <div className="relative mx-auto aspect-[4/3] w-full max-w-[420px] overflow-hidden rounded-[20px]">
                <ApplePhoto
                  src={drawerGallery[activeImageIdx] ?? selectedProduct.image}
                  alt={selectedProduct.name}
                  className="absolute inset-0"
                  sizes="420px"
                />
              </div>

              {drawerGallery.length > 1 ? (
                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  {drawerGallery.slice(0, 3).map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`صورة ${idx + 1}`}
                      className="relative aspect-[4/3] overflow-hidden rounded-[12px] border-none p-0"
                      style={{
                        background: APPLE_GRAY,
                        outline: idx === activeImageIdx ? `2px solid ${sheetAccent}` : "none",
                        outlineOffset: -2,
                      }}
                    >
                      <Image src={url} alt="" fill sizes="160px" className="object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}

              {/* Title, Description & Price on Clean White Canvas */}
              <div className="mt-5 flex items-baseline justify-between gap-3 text-start">
                <h3
                  className="m-0 text-[21px] font-semibold leading-snug"
                  style={{ color: APPLE_INK, fontFamily: theme.headingFont }}
                >
                  {selectedProduct.name}
                </h3>
                <span aria-live="polite" className="flex-shrink-0 text-[20px] font-semibold" style={{ color: APPLE_INK }}>
                  <PriceWithRiyalLogo value={drawerUnitPrice} />
                </span>
              </div>

              {selectedProduct.description ? (
                <p className="m-0 mt-2 text-start text-[14px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
                  {selectedProduct.description}
                </p>
              ) : null}

              {/* Clean Option Selector */}
              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-6 grid gap-2.5 border-none p-0">
                  <legend className="mb-2.5 p-0 text-[15px] font-semibold" style={{ color: APPLE_INK }}>
                    اختر خيارك
                  </legend>
                  {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).map((option) => {
                    const isSelected = drawerIngredients.includes(option.raw)
                    const surcharge = getTrayAddonPrice(option.raw)
                    return (
                      <button
                        key={option.raw}
                        type="button"
                        onClick={() => toggleDrawerIngredient(option.raw)}
                        aria-pressed={isSelected}
                        className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[14px] px-4 py-3 text-start transition-all"
                        style={{
                          background: APPLE_WHITE,
                          border: isSelected ? `1.5px solid ${sheetAccent}` : `1px solid ${APPLE_BORDER}`,
                          color: APPLE_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1 text-[15px] font-semibold">
                          {surcharge ? "مع الصينية" : option.label}
                        </span>
                        <span className="shrink-0 text-[14px] font-normal" style={{ color: APPLE_INK }}>
                          {surcharge ? (
                            <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums">
                              + <PriceWithRiyalLogo value={surcharge} />
                            </span>
                          ) : drawerHasSingleVariant ? (
                            <PriceWithRiyalLogo value={option.price} />
                          ) : isSelected ? (
                            <span className="font-medium" style={{ color: sheetAccent }}>محدد ✓</span>
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              {!isAtelier && (
                <>
                  <div className="my-6 h-px" style={{ background: APPLE_BORDER_SOFT }} />
                  {drawerActions}
                </>
              )}
            </div>
            {isAtelier && (
              <footer
                className="shrink-0 border-t bg-white px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] [&_button]:min-w-11"
                style={{ borderColor: APPLE_BORDER_SOFT }}
              >
                {drawerActions}
              </footer>
            )}
          </div>
        </div>
      ) : null}

      {/* Pure Apple Bag Sheet */}
      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl" style={{ fontFamily: APPLE_FONT }}>
          <div onClick={() => setCartOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-sm motion-safe:animate-fade-in" />
          <div
            ref={cartDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="apple-bag-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, cartDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[520px] flex-col overflow-hidden rounded-t-[26px] bg-white outline-none motion-safe:animate-slide-up"
          >
            <div className="flex flex-shrink-0 items-center justify-between border-b px-5 py-3.5" style={{ borderColor: APPLE_BORDER_SOFT }}>
              <h2 id="apple-bag-title" className="m-0 text-[20px] font-semibold" style={{ color: APPLE_INK }}>
                السلة
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent text-[20px]"
                style={{ color: APPLE_INK }}
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">
              {cartItems.length > 0 ? (
                <div className="divide-y" style={{ borderColor: APPLE_BORDER_SOFT }}>
                  {cartItems.map((ci) => (
                    <div key={ci.cartKey} className="flex items-center gap-3.5 py-4">
                      <ApplePhoto src={ci.image} alt={ci.name} className="h-16 w-16 flex-shrink-0 rounded-[12px]" sizes="64px" />
                      <div className="min-w-0 flex-1 text-start">
                        <p className="m-0 text-[15px] font-semibold" style={{ color: APPLE_INK }}>{ci.name}</p>
                        {ci.selectedIngredients?.length ? (
                          <p className="mt-0.5 text-[12px] font-normal" style={{ color: APPLE_MUTED }}>
                            {ci.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                          </p>
                        ) : null}
                        <p className="mt-1.5 text-[14px] font-semibold" style={{ color: APPLE_INK }}>
                          <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                        </p>
                      </div>
                      <div className="flex items-center rounded-[10px]" style={{ background: APPLE_GRAY }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                          aria-label="زيادة الكمية"
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[16px] font-medium"
                          style={{ color: APPLE_INK }}
                        >
                          +
                        </button>
                        <span className="min-w-[16px] text-center text-[14px] font-semibold tabular-nums">{ci.quantity}</span>
                        <button
                          type="button"
                          onClick={() => (ci.quantity === 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1))}
                          aria-label={ci.quantity === 1 ? "حذف العنصر" : "تقليل الكمية"}
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[16px] font-medium"
                          style={{ color: ci.quantity === 1 ? sheetAccent : APPLE_INK }}
                        >
                          {ci.quantity === 1 ? "×" : "–"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <p className="m-0 text-[17px] font-semibold" style={{ color: APPLE_INK }}>سلتك فارغة.</p>
                  <p className="mt-1 text-sm font-normal" style={{ color: APPLE_MUTED }}>تصفح القائمة وأضف ما تفضل.</p>
                </div>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div className="flex-shrink-0 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4" style={{ borderColor: APPLE_BORDER_SOFT }}>
                <div className="space-y-1.5 text-[14.5px] font-normal">
                  <div className="flex items-center justify-between">
                    <span style={{ color: APPLE_INK }}>المجموع الفرعي</span>
                    <PriceWithRiyalLogo value={totalPrice} className="text-[#1D1D1F]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span style={{ color: APPLE_INK }}>التوصيل</span>
                    <span className="text-[13.5px]" style={{ color: APPLE_MUTED }}>يُحدد عند الإتمام</span>
                  </div>
                </div>
                <div className="my-3.5 h-px" style={{ background: APPLE_BORDER_SOFT }} />
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-[19px] font-semibold" style={{ color: APPLE_INK }}>الإجمالي</span>
                  <span className="text-[22px] font-semibold" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={goCheckout}
                  className="flex h-[50px] w-full items-center justify-center rounded-[14px] border-none text-[15.5px] font-normal text-white"
                  style={{ background: sheetAccent }}
                >
                  إتمام الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Apple Clean Menu Drawer */}
      {menuOpen ? (
        <div className="fixed inset-0 z-[60]" dir="rtl" style={{ fontFamily: APPLE_FONT }}>
          <div onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/35 backdrop-blur-sm motion-safe:animate-fade-in" />
          <div
            ref={menuDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="apple-menu-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, menuDialogRef.current)}
            className="absolute inset-y-0 start-0 flex w-[82%] max-w-[320px] flex-col bg-white outline-none"
          >
            <div className="flex items-center justify-between border-b px-5 pb-3.5 pt-[max(1.25rem,env(safe-area-inset-top))]" style={{ borderColor: APPLE_BORDER_SOFT }}>
              <span id="apple-menu-title" className="text-[18px] font-semibold" style={{ color: APPLE_INK }}>
                الأقسام
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent text-[20px]"
                style={{ color: APPLE_INK }}
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
              {chapterCategories.map((cat) => {
                const isCatering = cat.id === CATERING_ID
                const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    className="flex min-h-12 w-full items-center justify-between border-0 border-b bg-transparent text-start text-[16px]"
                    style={{
                      borderColor: APPLE_BORDER_SOFT,
                      color: isActive ? sheetAccent : APPLE_INK,
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    <span>{cat.label}</span>
                    <ChevronLeft className="h-4 w-4" style={{ color: APPLE_MUTED }} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
            {cartItems.length > 0 ? (
              <div className="border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5" style={{ borderColor: APPLE_BORDER_SOFT }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    goCheckout()
                  }}
                  className="flex h-[48px] w-full items-center justify-center rounded-[14px] border-none text-[15px] font-normal text-white"
                  style={{ background: sheetAccent }}
                >
                  إتمام الطلب · <PriceWithRiyalLogo value={totalPrice} />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

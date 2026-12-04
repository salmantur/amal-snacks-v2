"use client"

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
  Truck,
  X,
} from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import { useCart, type MenuItem } from "@/components/cart-provider"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { useCategories, type Category } from "@/hooks/use-categories"
import { useCateringPhotosConfig } from "@/hooks/use-catering-photos-config"
import { useMenu } from "@/hooks/use-menu"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import { CATERING_TIERS } from "@/lib/catering"
import { trapFocusOnTab } from "@/lib/dialog-focus"
import { smartFilterMenuItems } from "@/lib/smart-search"
import { cn } from "@/lib/utils"
import { getSelectedTrayAddonTotal, getTrayAddonPrice } from "@/lib/tray-addons"
import { isTraySizeVariantItem, parseVariantOption } from "@/lib/tray-configurator"

// Authentic Apple.com Design System Tokens (SF Pro Arabic on iOS + Apple Store palette)
const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'
const APPLE_WHITE = "#FFFFFF"
const APPLE_GRAY = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BLUE = "#0071E3" // WCAG AA 4.71:1 with white
const APPLE_ORANGE = "#BF4800" // Apple's exact "New" eyebrow burnt-orange
const APPLE_BORDER = "#D2D2D7"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_BORDER_STRONG = "#86868B"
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

function updateMenuUrl(category: string | null, query: string) {
  const url = new URL(window.location.href)
  if (category && category !== BEST_ID) url.searchParams.set("category", category)
  else url.searchParams.delete("category")
  if (query) url.searchParams.set("q", query)
  else url.searchParams.delete("q")
  window.history.replaceState(null, "", url)
}

/**
 * Apple "iPhone Duo" Full-Width Hero Showcase Card (Apple Screenshot 5):
 * Calm #F5F5F7 rounded-[28px], generous top breathing room, SF Pro Semibold 600,
 * calm regular-weight dual pills ("اطلب الآن" + "التفاصيل"), and flush studio photo.
 */
const AppleHeroShowcase = memo(function AppleHeroShowcase({
  item,
  isFlashed,
  onOpen,
  onQuickAdd,
}: {
  item: MenuItem
  isFlashed: boolean
  onOpen: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem, e: MouseEvent) => void
}) {
  const isOutOfStock = item.inStock === false
  return (
    <article
      onClick={() => onOpen(item)}
      className="cursor-pointer overflow-hidden rounded-[28px] pt-10 transition-transform duration-200 active:scale-[0.995]"
      style={{ background: APPLE_GRAY }}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <span className="mb-1.5 text-[12px] font-semibold" style={{ color: APPLE_ORANGE }}>
          الأكثر طلبًا
        </span>
        <h2 className="m-0 text-[32px] font-semibold leading-[1.12] sm:text-[40px]" style={{ color: APPLE_INK }}>
          {item.name}
        </h2>
        {item.description ? (
          <p className="mt-2.5 max-w-[30ch] text-[16px] font-normal leading-[1.5]" style={{ color: APPLE_INK }}>
            {item.description}
          </p>
        ) : null}
        <p className="mt-2 text-[14px] font-normal" style={{ color: APPLE_MUTED }}>
          ابتداءً من <PriceWithRiyalLogo value={item.price} className="font-semibold text-[#1D1D1F]" />
        </p>

        {/* Exact Apple Dual Pill Row (Screenshot 5 & 6: Buy + Learn more) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex min-h-11 items-center justify-center rounded-full border-none px-6 text-[14.5px] font-normal text-white transition-opacity active:opacity-85 disabled:opacity-45"
            style={{ background: isOutOfStock ? APPLE_MUTED : isFlashed ? APPLE_INK : APPLE_BLUE }}
          >
            {isOutOfStock ? "نفذت الكمية" : isFlashed ? "أُضيف ✓" : "اطلب الآن"}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onOpen(item)
            }}
            className="flex min-h-11 items-center justify-center rounded-full bg-transparent px-6 text-[14.5px] font-normal transition-colors active:bg-black/5"
            style={{ border: `1px solid ${APPLE_BLUE}`, color: APPLE_BLUE }}
          >
            التفاصيل
          </button>
        </div>
      </div>

      <div className="relative mx-4 mt-8 aspect-[4/3] overflow-hidden rounded-t-[20px]">
        <ApplePhoto
          src={item.image}
          alt={item.name}
          priority
          className={cn("absolute inset-0", isOutOfStock && "opacity-55")}
          sizes="(min-width: 1024px) 920px, 94vw"
        />
      </div>
    </article>
  )
})

/**
 * Apple "iPhone essentials." Tall Swipe Carousel Card (Apple Screenshot 4)
 */
const AppleEssentialsCard = memo(function AppleEssentialsCard({
  item,
  isFlashed,
  onOpen,
  onQuickAdd,
}: {
  item: MenuItem
  isFlashed: boolean
  onOpen: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem, e: MouseEvent) => void
}) {
  const isOutOfStock = item.inStock === false
  return (
    <article
      onClick={() => onOpen(item)}
      className="flex w-[80vw] max-w-[330px] flex-shrink-0 snap-start cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] pt-8 transition-transform duration-200 active:scale-[0.99]"
      style={{ background: APPLE_GRAY }}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <h3 className="m-0 text-[22px] font-semibold leading-[1.22]" style={{ color: APPLE_INK }}>
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-2 line-clamp-3 text-[14px] font-normal leading-[1.55]" style={{ color: APPLE_INK }}>
            {item.description}
          </p>
        ) : null}
        <p className="mt-2 text-[14px] font-medium" style={{ color: APPLE_MUTED }}>
          <PriceWithRiyalLogo value={item.price} className="font-semibold text-[#1D1D1F]" />
        </p>

        <div className="mt-3.5 flex items-center justify-center gap-4">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex min-h-11 items-center justify-center rounded-full border-none px-5 text-[14px] font-normal text-white disabled:opacity-45"
            style={{ background: isOutOfStock ? APPLE_MUTED : isFlashed ? APPLE_INK : APPLE_BLUE }}
          >
            {isOutOfStock ? "نفذت الكمية" : isFlashed ? "أُضيف ✓" : "اطلب الآن"}
          </button>
          <span className="inline-flex items-center gap-0.5 text-[14px] font-normal" style={{ color: APPLE_BLUE }}>
            التفاصيل
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="relative mx-4 mt-7 aspect-[4/3.1] overflow-hidden rounded-t-[18px]">
        <ApplePhoto
          src={item.image}
          alt={item.name}
          className={cn("absolute inset-0", isOutOfStock && "opacity-55")}
          sizes="330px"
        />
      </div>
    </article>
  )
})

/**
 * Apple Store Elevated White Shelf Card (apple.com/store product card style):
 * Pure #FFFFFF card on #F5F5F7 shelf with soft ambient Apple shadow, clean eyebrow,
 * SF Pro Semibold title, tabular price, and blue pill CTA.
 */
const AppleStoreShelfCard = memo(function AppleStoreShelfCard({
  item,
  isFlashed,
  onOpen,
  onQuickAdd,
}: {
  item: MenuItem
  isFlashed: boolean
  onOpen: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem, e: MouseEvent) => void
}) {
  const isOutOfStock = item.inStock === false
  const hasOptions =
    isTraySizeVariantItem(item) ||
    (item.ingredients?.length ?? 0) > 0 ||
    item.category === "trays" ||
    item.category === "eid"

  return (
    <article
      onClick={() => onOpen(item)}
      className="flex cursor-pointer flex-col overflow-hidden rounded-[22px] bg-white p-5 transition-all duration-200 hover:shadow-[0_8px_28px_rgba(0,0,0,0.08)] active:scale-[0.99]"
      style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.05)" }}
    >
      <div className="text-start">
        {hasOptions ? (
          <span className="mb-1 block text-[11.5px] font-semibold" style={{ color: APPLE_ORANGE }}>
            خيارات متعددة
          </span>
        ) : null}
        <h3 className="m-0 text-[19px] font-semibold leading-snug" style={{ color: APPLE_INK }}>
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-1 line-clamp-2 text-[13.5px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
            {item.description}
          </p>
        ) : null}
      </div>

      <div className="relative my-4 aspect-[4/3] w-full overflow-hidden rounded-[16px]">
        <ApplePhoto
          src={item.image}
          alt={item.name}
          className={cn("absolute inset-0", isOutOfStock && "opacity-55")}
          sizes="(min-width: 1024px) 300px, (min-width: 640px) 46vw, 92vw"
        />
        {isOutOfStock ? (
          <span className="absolute start-2.5 top-2.5 rounded-full bg-[#1D1D1F]/80 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
            نفذت الكمية
          </span>
        ) : null}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <span className="text-[15.5px] font-semibold" style={{ color: APPLE_INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </span>
        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => onQuickAdd(item, e)}
          aria-label={`إضافة ${item.name}`}
          className="flex min-h-11 items-center justify-center rounded-full border-none px-5 text-[13.5px] font-normal text-white transition-opacity active:opacity-85 disabled:opacity-45"
          style={{ background: isOutOfStock ? APPLE_MUTED : isFlashed ? APPLE_INK : APPLE_BLUE }}
        >
          {isOutOfStock ? "نفذت" : isFlashed ? "أُضيف ✓" : "اطلب"}
        </button>
      </div>
    </article>
  )
})

function AppleCateringSection({
  onSelectTier,
  photos,
}: {
  onSelectTier: (tierId: string) => void
  photos: (string | null)[]
}) {
  return (
    <div className="space-y-10 pb-14 pt-4">
      <section>
        <div className="mb-4 px-5 text-start">
          <h2 className="m-0 text-[26px] font-semibold leading-tight" style={{ color: APPLE_INK }}>
            من مناسباتنا.{" "}
            <span style={{ color: APPLE_MUTED }}>ضيافة تليق بضيوفك.</span>
          </h2>
        </div>
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <div
              key={i}
              className="relative h-[265px] w-[215px] flex-shrink-0 snap-start overflow-hidden rounded-[22px]"
              style={{ background: APPLE_GRAY, boxShadow: "0 4px 18px rgba(0,0,0,0.06)" }}
            >
              {url ? (
                <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="215px" className="object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
                  <ImageIcon className="h-6 w-6" style={{ color: APPLE_BORDER }} />
                  <span className="text-xs" style={{ color: APPLE_MUTED }}>
                    صورة حقيقية من إحدى مناسباتنا
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="px-4 py-8" style={{ background: APPLE_GRAY }}>
        <div className="mx-auto max-w-5xl">
          <div className="mb-5 px-1 text-start">
            <h2 className="m-0 text-[26px] font-semibold leading-tight" style={{ color: APPLE_INK }}>
              اختر باقتك.{" "}
              <span style={{ color: APPLE_MUTED }}>أحجام تناسب كل مناسبة.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {CATERING_TIERS.map((tier) => {
              const popular = tier.highlighted
              return (
                <div
                  key={tier.id}
                  className="flex flex-col rounded-[22px] bg-white p-6"
                  style={{
                    border: popular ? `2px solid ${APPLE_BLUE}` : "1px solid transparent",
                    boxShadow: "0 4px 20px rgba(0,0,0,0.05)",
                  }}
                >
                  {popular ? (
                    <span className="mb-1.5 text-[12px] font-semibold" style={{ color: APPLE_ORANGE }}>
                      الأكثر طلبًا
                    </span>
                  ) : null}
                  <h3 className="m-0 text-[22px] font-semibold" style={{ color: APPLE_INK }}>
                    {tier.label}
                  </h3>
                  <p className="mt-1 text-[13.5px] font-normal" style={{ color: APPLE_MUTED }}>
                    تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
                  </p>
                  <p className="mt-3 text-[26px] font-semibold" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                  </p>
                  <div className="my-4 h-px" style={{ background: APPLE_BORDER_SOFT }} />
                  <div className="flex flex-1 flex-col gap-2.5">
                    {tier.features.map((f) => (
                      <div key={f} className="flex items-center gap-2 text-[13.5px] font-normal" style={{ color: APPLE_INK }}>
                        <Check className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_BLUE }} />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTier(tier.id)}
                    className="mt-6 flex h-12 w-full items-center justify-center rounded-[10px] border-none text-[15px] font-normal text-white"
                    style={{ background: popular ? APPLE_BLUE : APPLE_INK }}
                  >
                    اختر هذه الباقة
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}

export function HomeAppleDesign() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const isCateringMode = pathname === "/catering"

  const { menuItems, isLoading, error } = useMenu()
  const { categories, loading: loadingCategories } = useCategories()
  const { orderIds: bestSellerOrder } = useBestSellersConfig()
  const { config: cateringPhotosConfig } = useCateringPhotosConfig()
  const { items: cartItems, addItem, updateQuantity, removeItem, totalItems, totalPrice } = useCart()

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
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [drawerQty, setDrawerQty] = useState(1)
  const [drawerIngredients, setDrawerIngredients] = useState<string[]>([])
  const [flashId, setFlashId] = useState<string | null>(null)
  const [addedPopup, setAddedPopup] = useState<{ key: number; item: MenuItem; totalItems: number; totalPrice: number } | null>(null)
  const [addedPopupClosing, setAddedPopupClosing] = useState(false)

  const addedPopupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const addedPopupExitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chapterStripRef = useRef<HTMLDivElement | null>(null)
  const essentialsRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      if (addedPopupTimeoutRef.current) clearTimeout(addedPopupTimeoutRef.current)
      if (addedPopupExitTimeoutRef.current) clearTimeout(addedPopupExitTimeoutRef.current)
    }
  }, [])

  const chapterCategories = useMemo<ChapterCategory[]>(
    () => [
      { id: BEST_ID, label: "الأكثر طلبًا" },
      { id: CATERING_ID, label: "كاترينج المناسبات" },
      ...categories.filter((c: Category) => c.isVisible).map((c) => ({ id: c.id, label: c.label, dbCategories: c.dbCategories })),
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
        router.push("/catering?design=apple")
        return
      }
      if (isCateringMode) {
        setMenuOpen(false)
        router.push(id === BEST_ID ? "/?design=apple" : `/?design=apple&category=${encodeURIComponent(id)}`)
        return
      }
      setSearchQuery("")
      updateMenuUrl(id, "")
      setMenuOpen(false)
    },
    [isCateringMode, router]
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
    updateMenuUrl(requestedCategory, value)
  }

  const isSearching = !isCateringMode && searchQuery.trim().length > 0
  const searchResults = useMemo(
    () => (isSearching ? smartFilterMenuItems(menuItems, searchQuery) : []),
    [isSearching, menuItems, searchQuery]
  )
  const isBestCategory = selectedCategory === BEST_ID
  const featuredItems = useMemo(() => getBestSellerCandidates(menuItems, bestSellerOrder), [menuItems, bestSellerOrder])

  const chapterThumbnails = useMemo(() => {
    const map = new Map<string, string>()
    const bestImg = featuredItems.find((i) => i.image)?.image ?? menuItems.find((i) => i.image)?.image
    if (bestImg) map.set(BEST_ID, bestImg)
    const cateringImg = cateringPhotosConfig.photos.find((p): p is string => Boolean(p))
    if (cateringImg) map.set(CATERING_ID, cateringImg)
    for (const cat of chapterCategories) {
      if (cat.id === BEST_ID || cat.id === CATERING_ID) continue
      const match =
        menuItems.find((i) => i.image && i.inStock !== false && (cat.dbCategories || []).includes(i.category)) ??
        menuItems.find((i) => i.image && (cat.dbCategories || []).includes(i.category))
      if (match?.image) map.set(cat.id, match.image)
    }
    return map
  }, [featuredItems, menuItems, chapterCategories, cateringPhotosConfig.photos])

  const activeCategory = chapterCategories.find((c) => c.id === selectedCategory)
  const baseGrid = useMemo(
    () =>
      isBestCategory
        ? featuredItems
        : menuItems.filter((item) => (activeCategory?.dbCategories || []).includes(item.category)),
    [isBestCategory, featuredItems, menuItems, activeCategory]
  )
  const gridItems = isSearching ? searchResults : baseGrid
  const heroItem = isBestCategory ? gridItems[0] : undefined
  const carouselItems = isBestCategory ? gridItems.slice(1) : []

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

  const quickAdd = useCallback(
    (item: MenuItem, e: MouseEvent) => {
      e.stopPropagation()
      if (item.inStock === false) return
      if (
        isTraySizeVariantItem(item) ||
        (item.ingredients?.length ?? 0) > 0 ||
        item.category === "trays" ||
        item.category === "eid"
      ) {
        openProduct(item)
        return
      }
      addItem(item, 1)
      setFlashId(item.id)
      window.setTimeout(() => setFlashId((cur) => (cur === item.id ? null : cur)), 900)
      showAddedToCartPopup(item, 1)
    },
    [addItem, openProduct, showAddedToCartPopup]
  )

  const goCheckout = useCallback(() => {
    closeAddedPopup()
    rememberMenuPosition()
    router.push("/checkout?design=apple")
  }, [closeAddedPopup, router])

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

  const addFromDrawer = () => {
    if (!selectedProduct || selectedProduct.inStock === false) return
    const selectedLabels = drawerIngredients.map((raw) => parseVariantOption(raw, selectedProduct.price).label).filter(Boolean)
    const itemToAdd = { ...selectedProduct, price: drawerUnitPrice }
    addItem(itemToAdd, drawerQty, selectedLabels.length > 0 ? selectedLabels : undefined)
    setDrawerOpen(false)
    showAddedToCartPopup(itemToAdd, drawerQty)
  }

  const scrollEssentials = (dir: 1 | -1) => {
    essentialsRef.current?.scrollBy({ left: dir * 290, behavior: "smooth" })
  }

  const scrollChapters = (dir: 1 | -1) => {
    chapterStripRef.current?.scrollBy({ left: dir * 220, behavior: "smooth" })
  }

  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  return (
    <div
      className="min-h-dvh motion-safe:animate-fade-in"
      dir="rtl"
      style={{ background: APPLE_WHITE, color: APPLE_INK, fontFamily: APPLE_FONT }}
    >
      {/* Pure Apple.com 48px Slim Frosted Global Nav (Apple Screenshot 6) */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl"
        style={{ background: "rgba(250,250,252,0.86)", borderBottom: `1px solid ${APPLE_BORDER_SOFT}` }}
      >
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => selectCategory(BEST_ID)}
            className="border-none bg-transparent p-0 text-[17px] font-semibold"
            style={{ color: APPLE_INK }}
          >
            أمل سناك
          </button>

          <div className="flex items-center gap-0.5">
            {!isCateringMode ? (
              <button
                type="button"
                onClick={() => {
                  searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                  searchInputRef.current?.focus()
                }}
                aria-label="التركيز على البحث"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: APPLE_INK }}
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={1.6} />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: APPLE_INK }}
            >
              <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.6} />
              {totalItems > 0 ? (
                <span
                  className="absolute end-1.5 top-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white tabular-nums"
                  style={{ background: APPLE_INK }}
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
              <span className="flex flex-col items-center justify-center gap-[5px]">
                <span className="h-[1.35px] w-[15px]" style={{ background: APPLE_INK }} />
                <span className="h-[1.35px] w-[15px]" style={{ background: APPLE_INK }} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Apple Thin Centered Announcement Ribbon (Apple Screenshot 5) */}
      <div className="px-4 py-2.5 text-center text-[12px] font-normal leading-relaxed" style={{ background: APPLE_GRAY, color: APPLE_INK }}>
        <span>توصيل للدمام والخبر والظهران · </span>
        <button
          type="button"
          onClick={() => selectCategory(isCateringMode ? BEST_ID : CATERING_ID)}
          className="inline-flex items-center gap-0.5 border-none bg-transparent p-0 font-normal"
          style={{ color: APPLE_BLUE }}
        >
          {isCateringMode ? "تصفح القائمة اليومية" : "اكتشف باقات كاترينج المناسبات"}
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Added-to-Bag Notification */}
      {addedPopup ? (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 mx-auto max-w-5xl px-4">
          <div
            className={cn(
              "pointer-events-auto ms-auto w-[250px] rounded-[18px] border p-4",
              addedPopupClosing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
            )}
            style={{ background: APPLE_WHITE, borderColor: APPLE_BORDER, boxShadow: "0 18px 40px rgba(0,0,0,0.14)" }}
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
              className="flex h-11 w-full items-center justify-center rounded-[10px] border-none text-[14px] font-normal text-white"
              style={{ background: APPLE_BLUE }}
            >
              إتمام الطلب
            </button>
          </div>
        </div>
      ) : null}

      <main className="pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {error ? (
          <div className="mx-auto mt-4 max-w-5xl px-4">
            <div className="rounded-[14px] p-3.5 text-sm font-medium text-white" style={{ background: APPLE_INK }}>
              {error}
            </div>
          </div>
        ) : null}

        {/* Signature Apple Two-Tone Store Display Heading (apple.com/sa-ar/store + Screenshot 5) */}
        <div className="mx-auto max-w-5xl px-5 pb-3 pt-9 text-start">
          <h1 className="m-0 text-[34px] font-semibold leading-[1.16] sm:text-[44px]" style={{ color: APPLE_INK }}>
            {isCateringMode ? (
              <>
                كاترينج المناسبات.{" "}
                <span style={{ color: APPLE_MUTED }}>ضيافة تُحضّر بحب.</span>
              </>
            ) : (
              <>
                أمل سناك.{" "}
                <span style={{ color: APPLE_MUTED }}>أفضل طريقة لطلب ضيافتك.</span>
              </>
            )}
          </h1>
        </div>

        {/* Pure White Apple Visual Chapter Nav (Apple Screenshot 5: borderless floating studio thumbnails + < > arrows) */}
        {!isSearching ? (
          <div className="relative mx-auto max-w-5xl py-4">
            <button
              type="button"
              onClick={() => scrollChapters(1)}
              aria-label="الأقسام السابقة"
              className="absolute start-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/90 shadow-sm sm:flex"
              style={{ color: APPLE_MUTED }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollChapters(-1)}
              aria-label="الأقسام التالية"
              className="absolute end-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/90 shadow-sm sm:flex"
              style={{ color: APPLE_MUTED }}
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
                    onClick={() => selectCategory(cat.id)}
                    aria-label={cat.label}
                    aria-pressed={isActive}
                    className="flex w-[76px] flex-shrink-0 flex-col items-center gap-2 border-none bg-transparent p-0 text-center transition-transform active:scale-95"
                  >
                    <span
                      className="relative block h-16 w-16 overflow-hidden rounded-[14px] transition-transform"
                      style={{
                        background: APPLE_GRAY,
                        boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
                        transform: isActive ? "scale(1.04)" : "none",
                      }}
                    >
                      <ApplePhoto src={thumbSrc} alt="" className="h-full w-full" sizes="64px" />
                    </span>
                    <span
                      className="line-clamp-2 w-full pb-1 text-[12px] leading-[1.3]"
                      style={{
                        color: isActive ? APPLE_INK : APPLE_MUTED,
                        fontWeight: isActive ? 600 : 400,
                        borderBottom: isActive ? `2px solid ${APPLE_INK}` : "2px solid transparent",
                      }}
                    >
                      {cat.label}
                    </span>
                    {cat.id === BEST_ID ? (
                      <span aria-hidden="true" className="-mt-1 text-[10.5px] font-semibold" style={{ color: APPLE_ORANGE }}>
                        الأكثر
                      </span>
                    ) : isCatering ? (
                      <span aria-hidden="true" className="-mt-1 text-[10.5px] font-semibold" style={{ color: APPLE_ORANGE }}>
                        جديد
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {/* Refined Quiet Apple Search Bar (below Chapter Nav so above-the-fold mirrors Apple Screenshot 5) */}
        {!isCateringMode ? (
          <div className="mx-auto max-w-5xl px-5 pb-3 pt-1">
            <div
              className="flex h-11 items-center gap-2.5 rounded-[12px] px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-[#0071E3]/25"
              style={{ background: APPLE_GRAY }}
            >
              <Search className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_MUTED }} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                aria-label="البحث في القائمة"
                placeholder="ابحث عن صنف في أمل سناك"
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base font-normal outline-none placeholder:text-[#6E6E73]"
                style={{ color: APPLE_INK }}
              />
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  aria-label="مسح البحث"
                  className="flex h-11 w-11 -me-2 items-center justify-center rounded-full border-none bg-transparent"
                  style={{ color: APPLE_MUTED }}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Main Content */}
        {isSearching ? (
          <section className="mt-2 py-6" style={{ background: APPLE_GRAY }}>
            <div className="mx-auto max-w-5xl px-4">
              <div className="mb-4 flex items-center justify-between px-1">
                <h2 className="m-0 text-[22px] font-semibold" style={{ color: APPLE_INK }}>
                  نتائج البحث{" "}
                  <span style={{ color: APPLE_MUTED }}>({gridItems.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  className="min-h-11 border-none bg-transparent px-2 text-sm font-normal"
                  style={{ color: APPLE_BLUE }}
                >
                  عرض الكل
                </button>
              </div>
              {gridItems.length === 0 ? (
                <div className="rounded-[22px] bg-white px-6 py-12 text-center text-sm" style={{ color: APPLE_MUTED }}>
                  لا توجد نتائج مطابقة لبحثك
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {gridItems.map((item) => (
                    <AppleStoreShelfCard
                      key={item.id}
                      item={item}
                      isFlashed={flashId === item.id}
                      onOpen={openProduct}
                      onQuickAdd={quickAdd}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : isCateringMode ? (
          <AppleCateringSection
            onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}`)}
            photos={cateringPhotosConfig.photos}
          />
        ) : isLoading ? (
          <div className="mx-auto max-w-5xl space-y-5 px-4 pt-4">
            <div className="aspect-[4/4.2] rounded-[28px] motion-safe:animate-pulse" style={{ background: APPLE_GRAY }} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="aspect-[4/3.5] rounded-[24px] motion-safe:animate-pulse" style={{ background: APPLE_GRAY }} />
              <div className="aspect-[4/3.5] rounded-[24px] motion-safe:animate-pulse" style={{ background: APPLE_GRAY }} />
            </div>
          </div>
        ) : gridItems.length === 0 ? (
          <div className="mx-auto mt-6 max-w-5xl px-4">
            <div className="rounded-[24px] px-6 py-14 text-center text-sm" style={{ background: APPLE_GRAY, color: APPLE_MUTED }}>
              لا توجد أصناف في هذا القسم حاليًا
            </div>
          </div>
        ) : isBestCategory ? (
          <div key={selectedCategory} className="space-y-12 pt-3 motion-safe:animate-fade-in">
            {/* Hero Showcase (#1 Best Seller — Apple Screenshot 5 "iPhone Duo") */}
            {heroItem ? (
              <div className="mx-auto max-w-5xl px-4">
                <AppleHeroShowcase
                  item={heroItem}
                  isFlashed={flashId === heroItem.id}
                  onOpen={openProduct}
                  onQuickAdd={quickAdd}
                />
              </div>
            ) : null}

            {/* Horizontal "Essentials" Carousel (Apple Screenshot 4 "iPhone essentials.") */}
            {carouselItems.length > 0 ? (
              <section className="mx-auto max-w-5xl">
                <div className="mb-5 px-5 text-start">
                  <h2 className="m-0 text-[28px] font-semibold leading-tight" style={{ color: APPLE_INK }}>
                    مختارات أمل سناك.{" "}
                    <span style={{ color: APPLE_MUTED }}>الأطباق التي يحبها الجميع.</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectCategory(CATERING_ID)}
                    className="mt-1.5 inline-flex items-center gap-0.5 border-none bg-transparent p-0 text-[14.5px] font-normal"
                    style={{ color: APPLE_BLUE }}
                  >
                    استكشف باقات كاترينج المناسبات
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div
                  ref={essentialsRef}
                  className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                  {carouselItems.map((item) => (
                    <AppleEssentialsCard
                      key={item.id}
                      item={item}
                      isFlashed={flashId === item.id}
                      onOpen={openProduct}
                      onQuickAdd={quickAdd}
                    />
                  ))}
                </div>

                {/* Exact Apple Carousel Prev/Next Circular Arrows (Apple Screenshot 4) */}
                <div className="mt-4 flex items-center justify-end gap-2.5 px-5">
                  <button
                    type="button"
                    onClick={() => scrollEssentials(1)}
                    aria-label="السابق"
                    className="flex h-9 w-9 items-center justify-center rounded-full border-none"
                    style={{ background: APPLE_BORDER_SOFT, color: APPLE_INK }}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollEssentials(-1)}
                    aria-label="التالي"
                    className="flex h-9 w-9 items-center justify-center rounded-full border-none"
                    style={{ background: APPLE_BORDER_SOFT, color: APPLE_INK }}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        ) : (
          /* Apple Store Elevated White Shelf Band for Category Browsing */
          <section key={selectedCategory} className="mt-2 py-7 motion-safe:animate-fade-in" style={{ background: APPLE_GRAY }}>
            <div className="mx-auto max-w-5xl px-4">
              <div className="mb-5 flex items-baseline justify-between px-1">
                <h2 className="m-0 text-[26px] font-semibold" style={{ color: APPLE_INK }}>
                  {activeCategory?.label}.
                </h2>
                <span className="text-xs font-medium tabular-nums" style={{ color: APPLE_MUTED }}>
                  {gridItems.length} صنف
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gridItems.map((item) => (
                  <AppleStoreShelfCard
                    key={item.id}
                    item={item}
                    isFlashed={flashId === item.id}
                    onOpen={openProduct}
                    onQuickAdd={quickAdd}
                  />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Pixel-Faithful Apple "AirPods 5" Product Configurator Sheet (Apple Screenshots 1 & 3) */}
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
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[520px] flex-col overflow-hidden rounded-t-[24px] bg-white outline-none motion-safe:animate-slide-up"
          >
            {/* Sticky Translucent Apple Sub-Header ("AirPods 5" + ChevronDown) */}
            <div
              className="flex h-12 flex-shrink-0 items-center justify-between border-b px-5 backdrop-blur-xl"
              style={{ borderColor: APPLE_BORDER, background: "rgba(255,255,255,0.92)" }}
            >
              <h2 id="apple-product-title" className="m-0 truncate text-[18px] font-semibold" style={{ color: APPLE_INK }}>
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

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {/* Studio Hero Photo + 3-Tile Horizontal Gallery Strip (Apple Screenshot 3) */}
              <div className="bg-white pb-2 pt-3">
                <div className="relative mx-auto aspect-[4/3] w-full max-w-[420px] overflow-hidden">
                  <ApplePhoto
                    src={drawerGallery[activeImageIdx] ?? selectedProduct.image}
                    alt={selectedProduct.name}
                    className="absolute inset-0"
                    sizes="420px"
                  />
                </div>
                {drawerGallery.length > 1 ? (
                  <div className="mt-2 grid grid-cols-3 gap-1">
                    {drawerGallery.slice(0, 3).map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        aria-label={`صورة ${idx + 1}`}
                        className="relative aspect-[4/3] overflow-hidden border-none p-0"
                        style={{
                          background: APPLE_GRAY,
                          outline: idx === activeImageIdx ? `2px solid ${APPLE_BLUE}` : "none",
                          outlineOffset: -2,
                        }}
                      >
                        <Image src={url} alt="" fill sizes="160px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {selectedProduct.description ? (
                <p className="m-0 px-5 pt-4 text-start text-[14.5px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
                  {selectedProduct.description}
                </p>
              ) : null}

              {/* Exact Apple "Choose your model" Pure White Stacked Option Cards (Screenshot 3) */}
              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-6 grid gap-3 border-none px-5">
                  <legend className="mb-3 p-0 text-[17px] font-semibold" style={{ color: APPLE_INK }}>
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
                        className="flex min-h-[72px] w-full items-center justify-between gap-3 rounded-[12px] bg-white px-4 py-4 text-start transition-all"
                        style={{
                          border: isSelected ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
                          color: APPLE_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1 text-[16px] font-semibold">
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
                            <span className="font-medium" style={{ color: APPLE_BLUE }}>محدد ✓</span>
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              {/* Exact Apple #F5F5F7 Buy-Box Summary (Apple Screenshot 1) */}
              <div className="mt-7 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-7" style={{ background: APPLE_GRAY }}>
                <h3 className="m-0 text-start text-[21px] font-semibold" style={{ color: APPLE_INK }}>
                  {selectedProduct.name}
                </h3>

                <div className="mt-5 space-y-4 text-start text-[14px]">
                  <div className="flex items-start gap-3">
                    <Truck className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
                    <div>
                      <p className="m-0 font-semibold" style={{ color: APPLE_INK }}>التوصيل:</p>
                      <p className="m-0 mt-0.5 font-normal" style={{ color: APPLE_INK }}>متاح للطلب</p>
                      <p className="m-0 font-normal" style={{ color: APPLE_MUTED }}>الدمام، الخبر، الظهران</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <ShoppingBag className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
                    <div>
                      <p className="m-0 font-semibold" style={{ color: APPLE_INK }}>الاستلام من المحل:</p>
                      <p className="m-0 mt-0.5 font-normal" style={{ color: APPLE_MUTED }}>بدون رسوم توصيل · جاهز في موعدك</p>
                    </div>
                  </div>
                </div>

                {/* Big Apple Price + Quantity Stepper */}
                <div className="mt-7 flex items-center justify-between gap-3">
                  <p aria-live="polite" className="m-0 text-[28px] font-semibold" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={drawerTotal} />
                  </p>
                  <div className="flex h-11 items-center rounded-[10px] bg-white px-1" style={{ border: `1px solid ${APPLE_BORDER}` }}>
                    <button
                      type="button"
                      onClick={() => setDrawerQty((q) => q + 1)}
                      aria-label="زيادة"
                      className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[18px] font-medium"
                      style={{ color: APPLE_INK }}
                    >
                      +
                    </button>
                    <span className="min-w-[20px] text-center text-[15px] font-semibold tabular-nums">{drawerQty}</span>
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

                {/* Exact Apple Full-Width #0071E3 "Add to Bag" Button (Screenshot 1) */}
                <button
                  type="button"
                  disabled={drawerOutOfStock}
                  onClick={addFromDrawer}
                  className="mt-6 flex h-[48px] w-full items-center justify-center gap-2 rounded-[10px] border-none text-[15.5px] font-normal text-white transition-opacity active:opacity-90 disabled:opacity-45"
                  style={{ background: drawerOutOfStock ? APPLE_MUTED : APPLE_BLUE }}
                >
                  {drawerOutOfStock ? (
                    "نفذت الكمية"
                  ) : (
                    <>
                      أضف إلى السلة · <PriceWithRiyalLogo value={drawerTotal} />
                    </>
                  )}
                </button>

                {/* Calm Apple Reassurance Footer ("Need a moment?" — Screenshot 1) */}
                <div className="mt-6 text-start">
                  <p className="m-0 text-[13.5px] font-semibold" style={{ color: APPLE_INK }}>
                    هل تحتاج وقتًا للتفكير؟
                  </p>
                  <p className="mt-1 text-[13px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
                    تُحفظ اختياراتك تلقائيًا داخل السلة لتعود إليها وتعدلها في أي وقت قبل تأكيد الطلب.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Pure Apple Bag Sheet (Apple Screenshot 2) */}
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
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[520px] flex-col overflow-hidden rounded-t-[24px] bg-white outline-none motion-safe:animate-slide-up"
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
                          style={{ color: ci.quantity === 1 ? APPLE_BLUE : APPLE_INK }}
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
              <div className="flex-shrink-0 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4" style={{ borderColor: APPLE_BORDER }}>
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
                <div className="my-3.5 h-px" style={{ background: APPLE_BORDER }} />
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-[19px] font-semibold" style={{ color: APPLE_INK }}>الإجمالي</span>
                  <span className="text-[22px] font-semibold" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={goCheckout}
                  className="flex h-[50px] w-full items-center justify-center rounded-[10px] border-none text-[15.5px] font-normal text-white"
                  style={{ background: APPLE_BLUE }}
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
                      color: isActive ? APPLE_BLUE : APPLE_INK,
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
                  className="flex h-[48px] w-full items-center justify-center rounded-[10px] border-none text-[15px] font-normal text-white"
                  style={{ background: APPLE_BLUE }}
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

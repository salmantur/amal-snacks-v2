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

// Pure Apple.com Color Tokens (matching the 6 uploaded Apple iOS screenshots)
const APPLE_WHITE = "#FFFFFF"
const APPLE_GRAY = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BLUE = "#0071E3" // 4.71:1 contrast with white (WCAG AA)
const APPLE_BLUE_TINT = "#F2F8FF"
const APPLE_ORANGE = "#BF4800" // Apple's exact "New" eyebrow orange (5.2:1 on white)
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
 * Apple "iPhone Duo" Full-Width Hero Showcase Card (Apple Screenshot 5)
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
      className="cursor-pointer overflow-hidden rounded-[28px] pt-8 transition-transform duration-200 active:scale-[0.995]"
      style={{ background: APPLE_GRAY }}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <span className="mb-1 text-[12px] font-bold" style={{ color: APPLE_ORANGE }}>
          الأكثر طلبًا
        </span>
        <h2 className="font-serif-text m-0 text-[30px] font-black leading-[1.15]" style={{ color: APPLE_INK }}>
          {item.name}
        </h2>
        {item.description ? (
          <p className="mt-2 max-w-[32ch] text-[15px] leading-[1.55]" style={{ color: APPLE_INK }}>
            {item.description}
          </p>
        ) : null}
        <p className="mt-2 text-[15px] font-semibold" style={{ color: APPLE_MUTED }}>
          ابتداءً من <PriceWithRiyalLogo value={item.price} className="font-bold text-[#1D1D1F]" />
        </p>

        {/* Exact Apple Dual Pill CTA Row */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex min-h-11 items-center justify-center rounded-full border-none px-6 text-[14px] font-semibold text-white transition-opacity active:opacity-85 disabled:opacity-45"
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
            className="flex min-h-11 items-center justify-center rounded-full bg-transparent px-6 text-[14px] font-semibold transition-colors active:bg-black/5"
            style={{ border: `1px solid ${APPLE_BLUE}`, color: APPLE_BLUE }}
          >
            التفاصيل
          </button>
        </div>
      </div>

      <div className="relative mx-4 mt-7 aspect-[4/3] overflow-hidden rounded-t-[20px]">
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
 * Apple "iPhone essentials." Tall Carousel Card (Apple Screenshot 4)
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
      className="flex w-[80vw] max-w-[330px] flex-shrink-0 snap-start cursor-pointer flex-col justify-between overflow-hidden rounded-[28px] pt-7 transition-transform duration-200 active:scale-[0.99]"
      style={{ background: APPLE_GRAY }}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <h3 className="font-serif-text m-0 text-[22px] font-black leading-[1.25]" style={{ color: APPLE_INK }}>
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-2 line-clamp-3 text-[13.5px] leading-[1.55]" style={{ color: APPLE_INK }}>
            {item.description}
          </p>
        ) : null}
        <p className="mt-2 text-[14.5px] font-bold" style={{ color: APPLE_INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>

        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex min-h-11 items-center justify-center rounded-full border-none px-5 text-[13.5px] font-semibold text-white disabled:opacity-45"
            style={{ background: isOutOfStock ? APPLE_MUTED : isFlashed ? APPLE_INK : APPLE_BLUE }}
          >
            {isOutOfStock ? "نفذت الكمية" : isFlashed ? "أُضيف ✓" : "اطلب الآن"}
          </button>
          <span className="inline-flex items-center gap-0.5 text-[13.5px] font-medium" style={{ color: APPLE_BLUE }}>
            التفاصيل
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="relative mx-4 mt-6 aspect-[4/3.1] overflow-hidden rounded-t-[18px]">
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
 * Apple Lineup Product Card for Category & Search Grids
 */
const AppleLineupCard = memo(function AppleLineupCard({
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
      className="flex cursor-pointer flex-col overflow-hidden rounded-[22px] p-4 transition-transform duration-200 active:scale-[0.99]"
      style={{ background: APPLE_GRAY }}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[16px]">
        <ApplePhoto
          src={item.image}
          alt={item.name}
          className={cn("absolute inset-0", isOutOfStock && "opacity-55")}
          sizes="(min-width: 1024px) 300px, (min-width: 640px) 46vw, 92vw"
        />
        {isOutOfStock ? (
          <span className="absolute start-2.5 top-2.5 rounded-full bg-black/75 px-3 py-1 text-[11px] font-bold text-white">
            نفذت الكمية
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col pt-4 text-start">
        {hasOptions ? (
          <span className="mb-1 text-[11px] font-bold" style={{ color: APPLE_ORANGE }}>
            خيارات متعددة
          </span>
        ) : null}
        <h3 className="font-serif-text m-0 text-[17px] font-black leading-snug" style={{ color: APPLE_INK }}>
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed" style={{ color: APPLE_MUTED }}>
            {item.description}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className="text-[16px] font-bold" style={{ color: APPLE_INK }}>
            <PriceWithRiyalLogo value={item.price} />
          </span>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex min-h-11 items-center justify-center rounded-full border-none px-5 text-[13px] font-semibold text-white transition-opacity active:opacity-85 disabled:opacity-45"
            style={{ background: isOutOfStock ? APPLE_MUTED : isFlashed ? APPLE_INK : APPLE_BLUE }}
          >
            {isOutOfStock ? "نفذت" : isFlashed ? "أُضيف ✓" : "اطلب"}
          </button>
        </div>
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
    <div className="space-y-8 px-4 pb-12 pt-2">
      <div>
        <h2 className="font-serif-text mb-3 text-[24px] font-black" style={{ color: APPLE_INK }}>
          من مناسباتنا.
        </h2>
        <div className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <div
              key={i}
              className="relative h-[260px] w-[210px] flex-shrink-0 snap-start overflow-hidden rounded-[22px]"
              style={{ background: APPLE_GRAY }}
            >
              {url ? (
                <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="210px" className="object-cover" />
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
      </div>

      <div>
        <h2 className="font-serif-text m-0 text-[26px] font-black" style={{ color: APPLE_INK }}>
          اختر باقتك.
        </h2>
        <p className="mt-1 text-[14px]" style={{ color: APPLE_MUTED }}>
          باقات مصممة بعناية لتناسب عدد ضيوفك ونوع مناسبتك.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {CATERING_TIERS.map((tier) => {
            const popular = tier.highlighted
            return (
              <div
                key={tier.id}
                className="flex flex-col rounded-[24px] p-6"
                style={{
                  background: APPLE_GRAY,
                  border: popular ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_SOFT}`,
                }}
              >
                {popular ? (
                  <span className="mb-1.5 text-[11.5px] font-bold" style={{ color: APPLE_ORANGE }}>
                    الأكثر طلبًا
                  </span>
                ) : null}
                <h3 className="font-serif-text m-0 text-[22px] font-black" style={{ color: APPLE_INK }}>
                  {tier.label}
                </h3>
                <p className="mt-1 text-[13px]" style={{ color: APPLE_MUTED }}>
                  تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
                </p>
                <p className="mt-3 text-[26px] font-black" style={{ color: APPLE_INK }}>
                  <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                </p>
                <div className="my-4 h-px" style={{ background: APPLE_BORDER }} />
                <div className="flex flex-1 flex-col gap-2.5">
                  {tier.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-[13.5px]" style={{ color: APPLE_INK }}>
                      <Check className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_BLUE }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTier(tier.id)}
                  className="mt-6 flex h-12 w-full items-center justify-center rounded-[12px] border-none text-[14.5px] font-semibold text-white"
                  style={{ background: popular ? APPLE_BLUE : APPLE_INK }}
                >
                  اختر هذه الباقة
                </button>
              </div>
            )
          })}
        </div>
      </div>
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
  const categoryPillRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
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
    const pill = categoryPillRefs.current.get(activeId)
    const strip = pill?.closest("[data-category-strip]")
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

  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  return (
    <div className="min-h-dvh motion-safe:animate-fade-in" dir="rtl" style={{ background: APPLE_WHITE, color: APPLE_INK }}>
      {/* Pure Apple.com Slim Frosted Global Nav (Apple Screenshot 6) */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{ background: "rgba(255,255,255,0.88)", borderColor: APPLE_BORDER_SOFT }}
      >
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => selectCategory(BEST_ID)}
            className="font-serif-text border-none bg-transparent p-0 text-[18px] font-black"
            style={{ color: APPLE_INK }}
          >
            أمل سناك
          </button>

          <div className="flex items-center gap-0.5">
            {!isCateringMode ? (
              <button
                type="button"
                onClick={() => searchInputRef.current?.focus()}
                aria-label="التركيز على البحث"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: APPLE_INK }}
              >
                <Search className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: APPLE_INK }}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {totalItems > 0 ? (
                <span
                  className="absolute end-1.5 top-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white tabular-nums"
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
                <span className="h-[1.5px] w-[16px]" style={{ background: APPLE_INK }} />
                <span className="h-[1.5px] w-[16px]" style={{ background: APPLE_INK }} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Apple Announcement Ribbon (Apple Screenshot 5) */}
      <div className="px-4 py-2.5 text-center text-[12px] leading-relaxed" style={{ background: APPLE_GRAY, color: APPLE_INK }}>
        <span>التوصيل متاح للدمام والخبر والظهران · </span>
        <button
          type="button"
          onClick={() => selectCategory(isCateringMode ? BEST_ID : CATERING_ID)}
          className="inline-flex items-center gap-0.5 border-none bg-transparent p-0 font-semibold"
          style={{ color: APPLE_BLUE }}
        >
          {isCateringMode ? "العودة للقائمة اليومية" : "تصفح باقات كاترينج المناسبات"}
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Added-to-Bag Notification */}
      {addedPopup ? (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 mx-auto max-w-5xl px-4">
          <div
            className={cn(
              "pointer-events-auto ms-auto w-[250px] rounded-[20px] border p-4",
              addedPopupClosing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
            )}
            style={{ background: APPLE_WHITE, borderColor: APPLE_BORDER, boxShadow: "0 18px 40px rgba(0,0,0,0.16)" }}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[12px] font-bold" style={{ color: APPLE_GREEN }}>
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
                <p className="m-0 truncate text-[13px] font-bold" style={{ color: APPLE_INK }}>
                  {addedPopup.item.name}
                </p>
                <p className="m-0 text-[12px]" style={{ color: APPLE_MUTED }}>
                  <PriceWithRiyalLogo value={addedPopup.totalPrice} /> · {addedPopup.totalItems} أصناف
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={goCheckout}
              className="flex h-11 w-full items-center justify-center rounded-[10px] border-none text-[13.5px] font-semibold text-white"
              style={{ background: APPLE_BLUE }}
            >
              إتمام الطلب
            </button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-5xl pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {error ? (
          <div className="mx-4 mt-4 rounded-[14px] p-3.5 text-sm font-semibold text-white" style={{ background: APPLE_INK }}>
            {error}
          </div>
        ) : null}

        {/* Apple Giant Page Heading ("iPhone" style — Apple Screenshot 5) */}
        <div className="px-5 pb-2 pt-7 text-start">
          <h1 className="font-serif-text m-0 text-[36px] font-black leading-[1.1] sm:text-[44px]" style={{ color: APPLE_INK }}>
            {isCateringMode ? "كاترينج المناسبات" : "أمل سناك"}
          </h1>
          <p className="mt-1.5 text-[15px]" style={{ color: APPLE_MUTED }}>
            {isCateringMode
              ? "ضيافة متكاملة تُحضّر بحب لكل مناسبة."
              : "مأكولات وضيافة تُحضّر بحب لمناسباتك."}
          </p>

          {/* Clean Apple Spotlight Search Field (16px text-base, always accessible) */}
          {!isCateringMode ? (
            <div
              className="mt-4 flex h-11 items-center gap-2 rounded-[12px] px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-[#0071E3]/30"
              style={{ background: APPLE_GRAY }}
            >
              <Search className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_MUTED }} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                aria-label="البحث في القائمة"
                placeholder="ابحث في القائمة"
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base outline-none placeholder:text-[#6E6E73]"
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
          ) : null}
        </div>

        {/* Apple Visual Chapter Nav (Pure white floating thumbnail strip — Apple Screenshot 5) */}
        {!isSearching ? (
          <div className="sticky top-12 z-30 border-b py-3 backdrop-blur-xl" style={{ background: "rgba(255,255,255,0.92)", borderColor: APPLE_BORDER_SOFT }}>
            <div
              data-category-strip
              className="flex gap-4 overflow-x-auto px-5 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {chapterCategories.map((cat) => {
                const isCatering = cat.id === CATERING_ID
                const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                const thumbSrc = chapterThumbnails.get(cat.id)
                return (
                  <button
                    key={cat.id}
                    ref={(el) => {
                      if (el) categoryPillRefs.current.set(cat.id, el)
                      else categoryPillRefs.current.delete(cat.id)
                    }}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    aria-label={cat.label}
                    aria-pressed={isActive}
                    className="flex w-[74px] flex-shrink-0 flex-col items-center gap-1.5 border-none bg-transparent p-0 text-center transition-transform active:scale-95"
                  >
                    <span
                      className="relative block h-14 w-14 overflow-hidden rounded-[14px] transition-all"
                      style={{
                        background: APPLE_GRAY,
                        boxShadow: isActive ? `0 0 0 2px ${APPLE_WHITE}, 0 0 0 4px ${APPLE_BLUE}` : "none",
                      }}
                    >
                      <ApplePhoto src={thumbSrc} alt="" className="h-full w-full" sizes="56px" />
                    </span>
                    <span
                      className="line-clamp-2 w-full text-[11.5px] leading-[1.3]"
                      style={{ color: isActive ? APPLE_INK : APPLE_MUTED, fontWeight: isActive ? 700 : 500 }}
                    >
                      {cat.label}
                    </span>
                    {cat.id === BEST_ID ? (
                      <span aria-hidden="true" className="-mt-0.5 text-[10px] font-bold" style={{ color: APPLE_ORANGE }}>
                        الأكثر
                      </span>
                    ) : isCatering ? (
                      <span aria-hidden="true" className="-mt-0.5 text-[10px] font-bold" style={{ color: APPLE_ORANGE }}>
                        مناسبات
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {/* Main Content */}
        {isSearching ? (
          <section className="px-4 pt-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif-text m-0 text-[22px] font-black" style={{ color: APPLE_INK }}>
                نتائج البحث ({gridItems.length})
              </h2>
              <button
                type="button"
                onClick={() => changeSearch("")}
                className="min-h-11 border-none bg-transparent px-2 text-sm font-semibold"
                style={{ color: APPLE_BLUE }}
              >
                عرض الكل
              </button>
            </div>
            {gridItems.length === 0 ? (
              <div className="rounded-[22px] px-6 py-12 text-center text-sm" style={{ background: APPLE_GRAY, color: APPLE_MUTED }}>
                لا توجد نتائج مطابقة لبحثك
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gridItems.map((item) => (
                  <AppleLineupCard
                    key={item.id}
                    item={item}
                    isFlashed={flashId === item.id}
                    onOpen={openProduct}
                    onQuickAdd={quickAdd}
                  />
                ))}
              </div>
            )}
          </section>
        ) : isCateringMode ? (
          <AppleCateringSection
            onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}`)}
            photos={cateringPhotosConfig.photos}
          />
        ) : isLoading ? (
          <div className="space-y-5 px-4 pt-6">
            <div className="aspect-[4/4.2] rounded-[28px] motion-safe:animate-pulse" style={{ background: APPLE_GRAY }} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="aspect-[4/3.5] rounded-[24px] motion-safe:animate-pulse" style={{ background: APPLE_GRAY }} />
              <div className="aspect-[4/3.5] rounded-[24px] motion-safe:animate-pulse" style={{ background: APPLE_GRAY }} />
            </div>
          </div>
        ) : gridItems.length === 0 ? (
          <div className="mx-4 mt-6 rounded-[24px] px-6 py-14 text-center text-sm" style={{ background: APPLE_GRAY, color: APPLE_MUTED }}>
            لا توجد أصناف في هذا القسم حاليًا
          </div>
        ) : isBestCategory ? (
          <div key={selectedCategory} className="space-y-10 pt-5 motion-safe:animate-fade-in">
            {/* Hero Showcase (#1 Best Seller — Apple Screenshot 5) */}
            {heroItem ? (
              <div className="px-4">
                <AppleHeroShowcase
                  item={heroItem}
                  isFlashed={flashId === heroItem.id}
                  onOpen={openProduct}
                  onQuickAdd={quickAdd}
                />
              </div>
            ) : null}

            {/* Horizontal "Essentials" Carousel (Apple Screenshot 4) */}
            {carouselItems.length > 0 ? (
              <section>
                <div className="mb-4 px-5 text-start">
                  <h2 className="font-serif-text m-0 text-[28px] font-black leading-tight" style={{ color: APPLE_INK }}>
                    مختارات أمل سناك.
                  </h2>
                  <button
                    type="button"
                    onClick={() => selectCategory(CATERING_ID)}
                    className="mt-1 inline-flex items-center gap-0.5 border-none bg-transparent p-0 text-[14px] font-medium"
                    style={{ color: APPLE_BLUE }}
                  >
                    اكتشف باقات كاترينج المناسبات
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
                <div className="mt-3 flex items-center justify-end gap-2.5 px-5">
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
          <div key={selectedCategory} className="px-4 pt-5 motion-safe:animate-fade-in">
            <div className="mb-4 flex items-baseline justify-between px-1">
              <h2 className="font-serif-text m-0 text-[24px] font-black" style={{ color: APPLE_INK }}>
                {activeCategory?.label}
              </h2>
              <span className="text-xs font-semibold tabular-nums" style={{ color: APPLE_MUTED }}>
                {gridItems.length} صنف
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {gridItems.map((item) => (
                <AppleLineupCard
                  key={item.id}
                  item={item}
                  isFlashed={flashId === item.id}
                  onOpen={openProduct}
                  onQuickAdd={quickAdd}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Pure Apple "AirPods 5" Product Configurator Sheet (Apple Screenshots 1 & 3) */}
      {drawerOpen && selectedProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl">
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
            {/* Sticky Apple Sub-Header ("AirPods 5" + ChevronDown — Screenshots 1 & 3) */}
            <div
              className="flex flex-shrink-0 items-center justify-between border-b px-5 py-3 backdrop-blur-xl"
              style={{ borderColor: APPLE_BORDER, background: "rgba(255,255,255,0.94)" }}
            >
              <h2 id="apple-product-title" className="font-serif-text m-0 truncate text-[18px] font-black" style={{ color: APPLE_INK }}>
                {selectedProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: APPLE_INK }}
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {/* Studio Hero Photo + 3-Tile Horizontal Strip (Apple Screenshot 3) */}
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
                  <div className="mt-2 grid grid-cols-3 gap-1 px-1">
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
                <p className="m-0 px-5 pt-4 text-start text-[14px] leading-relaxed" style={{ color: APPLE_MUTED }}>
                  {selectedProduct.description}
                </p>
              ) : null}

              {/* Exact Apple "Choose your model" Stacked Option Cards (Apple Screenshot 3) */}
              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-5 grid gap-3 border-none px-5">
                  <legend className="mb-3 p-0 text-[18px] font-bold" style={{ color: APPLE_INK }}>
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
                        className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[14px] px-4 py-3.5 text-start transition-all"
                        style={{
                          background: isSelected ? APPLE_BLUE_TINT : APPLE_WHITE,
                          border: isSelected ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
                          color: APPLE_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1 text-[15px] font-bold">
                          {surcharge ? "مع الصينية" : option.label}
                        </span>
                        <span className="shrink-0 text-[14px] font-semibold">
                          {surcharge ? (
                            <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums">
                              + <PriceWithRiyalLogo value={surcharge} />
                            </span>
                          ) : drawerHasSingleVariant ? (
                            <PriceWithRiyalLogo value={option.price} />
                          ) : isSelected ? (
                            <span style={{ color: APPLE_BLUE }}>محدد ✓</span>
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              {/* Exact Apple #F5F5F7 Buy-Box Summary (Apple Screenshot 1) */}
              <div className="mt-6 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-6" style={{ background: APPLE_GRAY }}>
                <h3 className="font-serif-text m-0 text-start text-[20px] font-black" style={{ color: APPLE_INK }}>
                  {selectedProduct.name}
                </h3>

                <div className="mt-4 space-y-3.5 text-start text-[13.5px]">
                  <div className="flex items-start gap-3">
                    <Truck className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.6} style={{ color: APPLE_INK }} />
                    <div>
                      <p className="m-0 font-bold" style={{ color: APPLE_INK }}>التوصيل:</p>
                      <p className="m-0 mt-0.5" style={{ color: APPLE_MUTED }}>متاح للطلب · الدمام، الخبر، الظهران</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <ShoppingBag className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.6} style={{ color: APPLE_INK }} />
                    <div>
                      <p className="m-0 font-bold" style={{ color: APPLE_INK }}>الاستلام من المحل:</p>
                      <p className="m-0 mt-0.5" style={{ color: APPLE_MUTED }}>بدون رسوم توصيل · جاهز في موعدك</p>
                    </div>
                  </div>
                </div>

                {/* Big Apple Price Display */}
                <div className="mt-6 flex items-center justify-between gap-3">
                  <p aria-live="polite" className="m-0 text-[28px] font-black" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={drawerTotal} />
                  </p>
                  <div className="flex h-11 items-center rounded-[10px] bg-white px-1" style={{ border: `1px solid ${APPLE_BORDER}` }}>
                    <button
                      type="button"
                      onClick={() => setDrawerQty((q) => q + 1)}
                      aria-label="زيادة"
                      className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[18px] font-bold"
                      style={{ color: APPLE_INK }}
                    >
                      +
                    </button>
                    <span className="min-w-[20px] text-center text-[15px] font-bold tabular-nums">{drawerQty}</span>
                    <button
                      type="button"
                      onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
                      aria-label="تقليل"
                      className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[18px] font-bold"
                      style={{ color: APPLE_INK }}
                    >
                      –
                    </button>
                  </div>
                </div>

                {/* Exact Apple Full-Width #0071E3 "Add to Bag" Button */}
                <button
                  type="button"
                  disabled={drawerOutOfStock}
                  onClick={addFromDrawer}
                  className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[16px] font-semibold text-white transition-opacity active:opacity-90 disabled:opacity-45"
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
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Pure Apple Bag Sheet (Apple Screenshot 2) */}
      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl">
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
              <h2 id="apple-bag-title" className="font-serif-text m-0 text-[20px] font-black" style={{ color: APPLE_INK }}>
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
                        <p className="m-0 text-[15px] font-bold" style={{ color: APPLE_INK }}>{ci.name}</p>
                        {ci.selectedIngredients?.length ? (
                          <p className="mt-0.5 text-[12px]" style={{ color: APPLE_MUTED }}>
                            {ci.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                          </p>
                        ) : null}
                        <p className="mt-1.5 text-[14px] font-bold" style={{ color: APPLE_INK }}>
                          <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                        </p>
                      </div>
                      <div className="flex items-center rounded-[10px]" style={{ background: APPLE_GRAY }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                          aria-label="زيادة الكمية"
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[16px] font-bold"
                          style={{ color: APPLE_INK }}
                        >
                          +
                        </button>
                        <span className="min-w-[16px] text-center text-[14px] font-bold tabular-nums">{ci.quantity}</span>
                        <button
                          type="button"
                          onClick={() => (ci.quantity === 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1))}
                          aria-label={ci.quantity === 1 ? "حذف العنصر" : "تقليل الكمية"}
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[16px] font-bold"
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
                  <p className="m-0 text-[16px] font-bold" style={{ color: APPLE_INK }}>سلتك فارغة.</p>
                  <p className="mt-1 text-sm" style={{ color: APPLE_MUTED }}>تصفح القائمة وأضف ما تفضل.</p>
                </div>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div className="flex-shrink-0 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4" style={{ borderColor: APPLE_BORDER }}>
                <div className="space-y-1.5 text-[14px]">
                  <div className="flex items-center justify-between">
                    <span style={{ color: APPLE_MUTED }}>المجموع الفرعي</span>
                    <PriceWithRiyalLogo value={totalPrice} className="font-semibold text-[#1D1D1F]" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span style={{ color: APPLE_MUTED }}>التوصيل</span>
                    <span className="text-[13px]" style={{ color: APPLE_MUTED }}>يُحدد عند الإتمام</span>
                  </div>
                </div>
                <div className="my-3 h-px" style={{ background: APPLE_BORDER_SOFT }} />
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-[18px] font-bold" style={{ color: APPLE_INK }}>الإجمالي</span>
                  <span className="text-[22px] font-black" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={goCheckout}
                  className="flex h-[52px] w-full items-center justify-center rounded-[12px] border-none text-[16px] font-semibold text-white"
                  style={{ background: APPLE_BLUE }}
                >
                  إتمام الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Apple Full-Height Clean Menu Drawer */}
      {menuOpen ? (
        <div className="fixed inset-0 z-[60]" dir="rtl">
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
              <span id="apple-menu-title" className="font-serif-text text-[18px] font-black" style={{ color: APPLE_INK }}>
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
                      fontWeight: isActive ? 700 : 500,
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
                  className="flex h-[50px] w-full items-center justify-center rounded-[12px] border-none text-[15px] font-semibold text-white"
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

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
  PlusCircle,
  Search,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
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
const APPLE_ORANGE = "#BF4800" // Apple's exact eyebrow burnt-orange
const APPLE_BORDER = "#D2D2D7"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_GREEN = "#1E6B45"

const OPTION_DOT_SWATCHES = ["#9E5B6B", "#C5A880", "#7D8C75", "#5B6C82", "#3A3A3C"]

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
 * Pure White Borderless Hero Showcase Card directly beneath the Capsule Switcher
 * (Apple Store Screenshot 2): spacious white card on #F5F5F7 canvas.
 */
const AppleCleanHeroCard = memo(function AppleCleanHeroCard({
  item,
  inCartQty,
  onOpen,
}: {
  item: MenuItem
  inCartQty: number
  onOpen: (item: MenuItem) => void
}) {
  const isOutOfStock = item.inStock === false
  return (
    <article
      onClick={() => onOpen(item)}
      className="cursor-pointer overflow-hidden rounded-[26px] bg-white p-5 transition-transform duration-200 active:scale-[0.992]"
      style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.035)" }}
    >
      <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-[18px]">
        <ApplePhoto
          src={item.image}
          alt={item.name}
          priority
          className={cn("absolute inset-0", isOutOfStock && "opacity-55")}
          sizes="(min-width: 1024px) 920px, 92vw"
        />
        {inCartQty > 0 ? (
          <span
            className="absolute end-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11px] font-semibold text-white tabular-nums"
            style={{ background: APPLE_INK }}
          >
            {inCartQty}
          </span>
        ) : null}
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 px-1 text-start">
        <div className="min-w-0 flex-1">
          <span className="block text-[11.5px] font-semibold" style={{ color: APPLE_ORANGE }}>
            الأكثر طلبًا
          </span>
          <h2 className="m-0 mt-0.5 text-[22px] font-semibold leading-snug sm:text-[26px]" style={{ color: APPLE_INK }}>
            {item.name}
          </h2>
          {item.description ? (
            <p className="m-0 mt-1 line-clamp-2 text-[13.5px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
              {item.description}
            </p>
          ) : null}
        </div>
        <div className="flex-shrink-0 text-end">
          <p className="m-0 text-[16px] font-semibold" style={{ color: APPLE_INK }}>
            <PriceWithRiyalLogo value={item.price} />
          </p>
        </div>
      </div>
    </article>
  )
})

/**
 * Pure Apple Store 2-Column Borderless White Grid Card (Screenshot 3):
 * Airy photo, optional subtle option-count dots, quiet burnt-orange eyebrow,
 * crisp 2-line title, and quiet bottom-aligned price — zero clutter.
 */
const AppleCleanGridCard = memo(function AppleCleanGridCard({
  item,
  inCartQty,
  isBestSeller,
  onOpen,
  priority = false,
}: {
  item: MenuItem
  inCartQty: number
  isBestSeller: boolean
  onOpen: (item: MenuItem) => void
  priority?: boolean
}) {
  const isOutOfStock = item.inStock === false
  const optionCount = item.ingredients?.length ?? 0
  const isTray = isTraySizeVariantItem(item)
  const hasOptions = isTray || optionCount > 0 || item.category === "trays" || item.category === "eid"
  const dotCount = isTray ? 3 : Math.min(optionCount, 5)

  return (
    <article
      onClick={() => onOpen(item)}
      className={cn(
        "flex cursor-pointer flex-col overflow-hidden rounded-[22px] bg-white p-3.5 transition-transform duration-200 active:scale-[0.985]",
        isOutOfStock && "opacity-60"
      )}
      style={{ boxShadow: "0 2px 14px rgba(0,0,0,0.03)" }}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[16px]">
        <ApplePhoto
          src={item.image}
          alt={item.name}
          priority={priority}
          className="absolute inset-0"
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 44vw"
        />
        {inCartQty > 0 ? (
          <span
            className="absolute end-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold text-white tabular-nums"
            style={{ background: APPLE_INK }}
          >
            {inCartQty}
          </span>
        ) : null}
        {isOutOfStock ? (
          <span className="absolute inset-x-0 bottom-0 bg-[#1D1D1F]/75 py-1 text-center text-[11px] font-medium text-white backdrop-blur-sm">
            نفذت الكمية
          </span>
        ) : null}
      </div>

      {/* Subtle Apple-style indicator dots when options exist */}
      {dotCount > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
          {Array.from({ length: dotCount }).map((_, idx) => (
            <span
              key={idx}
              className="h-2.5 w-2.5 rounded-full"
              style={{
                background: OPTION_DOT_SWATCHES[idx % OPTION_DOT_SWATCHES.length],
                boxShadow: "inset 0 1px 1px rgba(0,0,0,0.14)",
              }}
            />
          ))}
          {optionCount > 5 ? (
            <span className="text-[10px] font-medium" style={{ color: APPLE_MUTED }}>
              +
            </span>
          ) : null}
        </div>
      ) : (
        <div className="mt-2.5" />
      )}

      <div className="mt-2 flex flex-1 flex-col text-start">
        {hasOptions ? (
          <span className="mb-0.5 text-[11px] font-medium" style={{ color: APPLE_ORANGE }}>
            خيارات متعددة
          </span>
        ) : isBestSeller ? (
          <span className="mb-0.5 text-[11px] font-medium" style={{ color: APPLE_ORANGE }}>
            الأكثر طلبًا
          </span>
        ) : null}

        <h3 className="m-0 line-clamp-2 text-[14.5px] font-semibold leading-[1.38]" style={{ color: APPLE_INK }}>
          {item.name}
        </h3>

        <p className="m-0 mt-auto pt-3 text-[13.5px] font-normal" style={{ color: APPLE_INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>
      </div>
    </article>
  )
})

/**
 * Full-Width Editorial Spotlight Banner interspersed inside the 2-column grid
 * (Apple Store Screenshot 3: "Crossbody Straps & Wristlets / Close at hand. Or by your side.")
 */
function AppleEditorialSpotlight({
  photos,
  onOpenCatering,
}: {
  photos: (string | null)[]
  onOpenCatering: () => void
}) {
  const realPhotos = photos.filter((p): p is string => Boolean(p)).slice(0, 3)

  return (
    <article
      onClick={onOpenCatering}
      className="col-span-2 cursor-pointer overflow-hidden rounded-[24px] bg-white px-5 pb-5 pt-6 text-start transition-transform duration-200 active:scale-[0.992] sm:col-span-3 lg:col-span-4"
      style={{ boxShadow: "0 2px 16px rgba(0,0,0,0.035)" }}
    >
      <p className="m-0 text-[12px] font-semibold" style={{ color: APPLE_MUTED }}>
        كاترينج المناسبات
      </p>
      <h2 className="m-0 mt-1.5 text-[24px] font-semibold leading-[1.2] sm:text-[28px]" style={{ color: APPLE_INK }}>
        سفرة تبيّض الوجه.
        <br />
        جاهزة من أول دقيقة.
      </h2>
      <span
        className="mt-2.5 inline-flex items-center gap-0.5 text-[13.5px] font-normal"
        style={{ color: APPLE_BLUE }}
      >
        استكشف باقات الضيافة
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </span>

      {realPhotos.length > 0 ? (
        <div
          className={cn(
            "mt-5 grid gap-2.5",
            realPhotos.length === 1 ? "grid-cols-1" : realPhotos.length === 2 ? "grid-cols-2" : "grid-cols-3"
          )}
        >
          {realPhotos.map((url, idx) => (
            <div
              key={url}
              className="relative aspect-[4/4.6] overflow-hidden rounded-[16px]"
              style={{ background: APPLE_GRAY }}
            >
              <Image
                src={url}
                alt={`ضيافة مناسبات أمل سناك ${idx + 1}`}
                fill
                sizes="(min-width: 768px) 280px, 32vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      ) : null}
    </article>
  )
}

function AppleCateringSection({
  onSelectTier,
  photos,
}: {
  onSelectTier: (tierId: string) => void
  photos: (string | null)[]
}) {
  return (
    <div className="space-y-8 pb-14 pt-3">
      <section className="mx-auto max-w-5xl">
        <div className="mb-3.5 px-4 text-start">
          <h2 className="m-0 text-[24px] font-semibold leading-tight" style={{ color: APPLE_INK }}>
            من مناسباتنا.{" "}
            <span style={{ color: APPLE_MUTED }}>ضيافة تليق بضيوفك.</span>
          </h2>
        </div>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <div
              key={i}
              className="relative h-[250px] w-[205px] flex-shrink-0 snap-start overflow-hidden rounded-[22px] bg-white"
              style={{ boxShadow: "0 2px 14px rgba(0,0,0,0.04)" }}
            >
              {url ? (
                <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="205px" className="object-cover" />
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

      <section className="mx-auto max-w-5xl px-4">
        <div className="mb-4 px-1 text-start">
          <h2 className="m-0 text-[24px] font-semibold leading-tight" style={{ color: APPLE_INK }}>
            اختر باقتك.{" "}
            <span style={{ color: APPLE_MUTED }}>أحجام تناسب كل مناسبة.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {CATERING_TIERS.map((tier) => {
            const popular = tier.highlighted
            return (
              <div
                key={tier.id}
                className="flex flex-col rounded-[22px] bg-white p-5"
                style={{
                  border: popular ? `1.5px solid ${APPLE_BLUE}` : "1px solid transparent",
                  boxShadow: "0 2px 14px rgba(0,0,0,0.035)",
                }}
              >
                {popular ? (
                  <span className="mb-1 text-[11.5px] font-semibold" style={{ color: APPLE_ORANGE }}>
                    الأكثر طلبًا
                  </span>
                ) : null}
                <h3 className="m-0 text-[21px] font-semibold" style={{ color: APPLE_INK }}>
                  {tier.label}
                </h3>
                <p className="mt-1 text-[13.5px] font-normal" style={{ color: APPLE_MUTED }}>
                  تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
                </p>
                <p className="mt-3 text-[25px] font-semibold" style={{ color: APPLE_INK }}>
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
                  className="mt-5 flex h-12 w-full items-center justify-center rounded-[12px] border-none text-[15px] font-normal text-white"
                  style={{ background: popular ? APPLE_BLUE : APPLE_INK }}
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
  const [showDeliveryDetails, setShowDeliveryDetails] = useState(false)
  const [showPickupDetails, setShowPickupDetails] = useState(false)
  const [addedPopup, setAddedPopup] = useState<{ key: number; item: MenuItem; totalItems: number; totalPrice: number } | null>(null)
  const [addedPopupClosing, setAddedPopupClosing] = useState(false)

  const addedPopupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const addedPopupExitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const chapterStripRef = useRef<HTMLDivElement | null>(null)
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
  const bestSellerIds = useMemo(() => new Set(featuredItems.slice(0, 8).map((i) => i.id)), [featuredItems])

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
  const heroItem = isBestCategory && !isSearching ? gridItems[0] : undefined
  const remainingGridItems = isBestCategory && !isSearching ? gridItems.slice(1) : gridItems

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
      setShowDeliveryDetails(false)
      setShowPickupDetails(false)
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

  const addFromDrawer = (expressCheckout = false) => {
    if (!selectedProduct || selectedProduct.inStock === false) return
    const selectedLabels = drawerIngredients.map((raw) => parseVariantOption(raw, selectedProduct.price).label).filter(Boolean)
    const itemToAdd = { ...selectedProduct, price: drawerUnitPrice }
    addItem(itemToAdd, drawerQty, selectedLabels.length > 0 ? selectedLabels : undefined)
    setDrawerOpen(false)
    if (expressCheckout) {
      rememberMenuPosition()
      router.push("/checkout?design=apple")
      return
    }
    showAddedToCartPopup(itemToAdd, drawerQty)
  }

  const scrollChapters = (dir: 1 | -1) => {
    chapterStripRef.current?.scrollBy({ left: dir * 220, behavior: "smooth" })
  }

  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  const floatingTitle = isCateringMode
    ? "كاترينج المناسبات"
    : isSearching
      ? "نتائج البحث"
      : isBestCategory
        ? "أمل سناك"
        : activeCategory?.label ?? "القائمة"

  return (
    <div
      className="min-h-dvh motion-safe:animate-fade-in"
      dir="rtl"
      style={{ background: APPLE_GRAY, color: APPLE_INK, fontFamily: APPLE_FONT }}
    >
      {/* Pure Seamless Borderless Top Bar (Apple Screenshot 1) */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl"
        style={{ background: "rgba(245,245,247,0.88)" }}
      >
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => selectCategory(BEST_ID)}
            className="border-none bg-transparent p-0 text-[17px] font-semibold tracking-tight"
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
                <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: APPLE_INK }}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.6} />
              {totalItems > 0 ? (
                <span
                  className="absolute bottom-2 end-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white tabular-nums"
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
                <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: APPLE_INK }} />
                <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: APPLE_INK }} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Frosted Glass Section Pill (Apple Screenshot 3: "iPhone Accessories | Explore") */}
      <div className="sticky top-12 z-30 mx-auto max-w-5xl px-4 pb-2 pt-1">
        <div
          className="flex items-center justify-between gap-3 rounded-2xl px-4 py-2 backdrop-blur-xl"
          style={{
            background: "rgba(255,255,255,0.86)",
            border: "1px solid rgba(29,29,31,0.06)",
            boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
          }}
        >
          <span className="truncate text-[15.5px] font-semibold" style={{ color: APPLE_INK }}>
            {floatingTitle}
          </span>
          <button
            type="button"
            onClick={() => selectCategory(isCateringMode ? BEST_ID : CATERING_ID)}
            className="flex h-8 flex-shrink-0 items-center justify-center rounded-full border-none px-3.5 text-[12.5px] font-medium text-white transition-opacity active:opacity-85"
            style={{ background: APPLE_BLUE }}
          >
            {isCateringMode ? "القائمة اليومية" : "الباقات"}
          </button>
        </div>
      </div>

      {/* Added-to-Bag Notification */}
      {addedPopup ? (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-40 mx-auto max-w-5xl px-4">
          <div
            className={cn(
              "pointer-events-auto ms-auto w-[250px] rounded-[20px] border p-4",
              addedPopupClosing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
            )}
            style={{ background: APPLE_WHITE, borderColor: APPLE_BORDER_SOFT, boxShadow: "0 18px 40px rgba(0,0,0,0.12)" }}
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
              style={{ background: APPLE_BLUE }}
            >
              إتمام الطلب
            </button>
          </div>
        </div>
      ) : null}

      <main className="pb-[max(3rem,env(safe-area-inset-bottom))]">
        {error ? (
          <div className="mx-auto mt-3 max-w-5xl px-4">
            <div className="rounded-[14px] p-3.5 text-sm font-medium text-white" style={{ background: APPLE_INK }}>
              {error}
            </div>
          </div>
        ) : null}

        {/* Borderless Floating Apple Visual Chapter Nav (restored from d3c3458) */}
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
                        background: APPLE_WHITE,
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

        {/* Whisper-Quiet Borderless Search Pill (keeps 16px iOS font + E2E textbox contract) */}
        {!isCateringMode ? (
          <div className="mx-auto max-w-5xl px-4 pt-3">
            <div
              className="flex h-11 items-center gap-2.5 rounded-full bg-white/85 px-4 transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0071E3]/20"
              style={{ boxShadow: "0 1px 6px rgba(0,0,0,0.025)" }}
            >
              <Search className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_MUTED }} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                aria-label="البحث في القائمة"
                placeholder="ابحث في أمل سناك..."
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base font-normal outline-none placeholder:text-[#86868B]"
                style={{ color: APPLE_INK }}
              />
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  aria-label="مسح البحث"
                  className="flex h-11 w-11 -me-2.5 items-center justify-center rounded-full border-none bg-transparent"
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
          <section className="mx-auto max-w-5xl px-4 pt-4">
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="m-0 text-[18px] font-semibold" style={{ color: APPLE_INK }}>
                نتائج البحث{" "}
                <span className="font-normal" style={{ color: APPLE_MUTED }}>({gridItems.length})</span>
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
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {gridItems.map((item) => (
                  <AppleCleanGridCard
                    key={item.id}
                    item={item}
                    inCartQty={cartQtyById.get(item.id) ?? 0}
                    isBestSeller={bestSellerIds.has(item.id)}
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
          />
        ) : isLoading ? (
          <div className="mx-auto max-w-5xl space-y-3.5 px-4 pt-4">
            <div className="aspect-[4/3.6] rounded-[26px] bg-white/80 motion-safe:animate-pulse" />
            <div className="grid grid-cols-2 gap-3">
              <div className="aspect-[3/4.2] rounded-[22px] bg-white/80 motion-safe:animate-pulse" />
              <div className="aspect-[3/4.2] rounded-[22px] bg-white/80 motion-safe:animate-pulse" />
            </div>
          </div>
        ) : gridItems.length === 0 ? (
          <div className="mx-auto mt-5 max-w-5xl px-4">
            <div className="rounded-[24px] bg-white px-6 py-14 text-center text-sm" style={{ color: APPLE_MUTED }}>
              لا توجد أصناف في هذا القسم حاليًا
            </div>
          </div>
        ) : (
          <div key={selectedCategory} className="mx-auto max-w-5xl space-y-3.5 px-4 pt-3.5 motion-safe:animate-fade-in">
            {/* Pure White Hero Showcase Card right beneath Capsule Switcher (Screenshot 2) */}
            {heroItem ? (
              <AppleCleanHeroCard
                item={heroItem}
                inCartQty={cartQtyById.get(heroItem.id) ?? 0}
                onOpen={openProduct}
              />
            ) : null}

            {/* Clean Borderless 2-Column White Grid + Mid-Grid Editorial Banner (Screenshot 3) */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {remainingGridItems.slice(0, 4).map((item, idx) => (
                <AppleCleanGridCard
                  key={item.id}
                  item={item}
                  inCartQty={cartQtyById.get(item.id) ?? 0}
                  isBestSeller={bestSellerIds.has(item.id)}
                  onOpen={openProduct}
                  priority={idx < 2}
                />
              ))}

              {remainingGridItems.length >= 2 ? (
                <AppleEditorialSpotlight
                  photos={cateringPhotosConfig.photos}
                  onOpenCatering={() => selectCategory(CATERING_ID)}
                />
              ) : null}

              {remainingGridItems.slice(4).map((item) => (
                <AppleCleanGridCard
                  key={item.id}
                  item={item}
                  inCartQty={cartQtyById.get(item.id) ?? 0}
                  isBestSeller={bestSellerIds.has(item.id)}
                  onOpen={openProduct}
                />
              ))}
            </section>
          </div>
        )}
      </main>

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

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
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
                        outline: idx === activeImageIdx ? `2px solid ${APPLE_BLUE}` : "none",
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
                <h3 className="m-0 text-[21px] font-semibold leading-snug" style={{ color: APPLE_INK }}>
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
                        className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3 text-start transition-all"
                        style={{
                          border: isSelected ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER}`,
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
                            <span className="font-medium" style={{ color: APPLE_BLUE }}>محدد ✓</span>
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              {/* Single Crisp Hairline Divider (Screenshot 4) */}
              <div className="my-6 h-px" style={{ background: APPLE_BORDER_SOFT }} />

              {/* Scannable Delivery & Pickup Rows with Inline ⊕ Triggers (Screenshot 4) */}
              <div className="space-y-4 text-start text-[14px]">
                <div className="flex items-start gap-3">
                  <Truck className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 font-semibold" style={{ color: APPLE_INK }}>التوصيل:</p>
                    <p className="m-0 mt-0.5 font-normal" style={{ color: APPLE_INK }}>متاح اليوم</p>
                    <p className="m-0 font-normal" style={{ color: APPLE_MUTED }}>الدمام، الخبر، الظهران</p>
                    <button
                      type="button"
                      onClick={() => setShowDeliveryDetails((v) => !v)}
                      className="mt-1 inline-flex min-h-[32px] items-center gap-1 border-none bg-transparent p-0 text-[13.5px] font-normal"
                      style={{ color: APPLE_BLUE }}
                    >
                      <span>عرض مناطق ورسوم التوصيل</span>
                      <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </button>
                    {showDeliveryDetails ? (
                      <p className="m-0 mt-1.5 rounded-[12px] p-3 text-[12.5px] leading-relaxed" style={{ background: APPLE_GRAY, color: APPLE_MUTED }}>
                        غرب الدمام ٣٠ ﷼ · شرق الدمام ٣٥ ﷼ · الظهران والراكة ٤٠ ﷼ · الخبر ٥٠ ﷼ · العزيزية ٦٠ ﷼. التوصيل مجاني لجميع باقات الكاترينج.
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShoppingBag className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 font-semibold" style={{ color: APPLE_INK }}>الاستلام من المحل:</p>
                    <button
                      type="button"
                      onClick={() => setShowPickupDetails((v) => !v)}
                      className="mt-0.5 inline-flex min-h-[32px] items-center gap-1 border-none bg-transparent p-0 text-[13.5px] font-normal"
                      style={{ color: APPLE_BLUE }}
                    >
                      <span>تفاصيل أوقات الاستلام</span>
                      <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </button>
                    {showPickupDetails ? (
                      <p className="m-0 mt-1.5 rounded-[12px] p-3 text-[12.5px] leading-relaxed" style={{ background: APPLE_GRAY, color: APPLE_MUTED }}>
                        بدون رسوم توصيل · الفطور ٨–١١ صباحًا (الطلب قبل ١:٠٠ ص) · الغداء والعشاء ٣–١٠ مساءً.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Clean Quantity Row */}
              <div className="mt-6 flex items-center justify-between gap-3">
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

              {/* Stacked Dual Full-Width CTAs (Apple Screenshot 4: Dark Express + Accent Add to Bag) */}
              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  disabled={drawerOutOfStock}
                  onClick={() => addFromDrawer(true)}
                  className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15.5px] font-medium text-white transition-opacity active:opacity-90 disabled:opacity-45"
                  style={{ background: APPLE_INK }}
                >
                  <span>{drawerOutOfStock ? "نفذت الكمية" : "اطلب الآن — إتمام سريع"}</span>
                </button>

                <button
                  type="button"
                  disabled={drawerOutOfStock}
                  onClick={() => addFromDrawer(false)}
                  className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15.5px] font-normal text-white transition-opacity active:opacity-90 disabled:opacity-45"
                  style={{ background: drawerOutOfStock ? APPLE_MUTED : APPLE_BLUE }}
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

              {/* Calm Apple Reassurance Footer ("Need a moment?" — Screenshot 4) */}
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
                  className="flex h-[50px] w-full items-center justify-center rounded-[12px] border-none text-[15.5px] font-normal text-white"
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
                  className="flex h-[48px] w-full items-center justify-center rounded-[12px] border-none text-[15px] font-normal text-white"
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

"use client"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import {
  Check,
  ChevronDown,
  ImageIcon,
  LayoutGrid,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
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

// Crisp White Light-Mode ASOS Tokens + Geometric Futura-Inspired Sans Font
const ASOS_FONT = "var(--font-asos-sans), var(--font-tajawal), sans-serif"
const ASOS_BG = "#FFFFFF"
const ASOS_SURFACE = "#F5F5F7"
const ASOS_PILL = "#EFEFF2"
const ASOS_BORDER = "#E5E5E8"
const ASOS_BORDER_STRONG = "#D4D4D8"
const ASOS_INK = "#111111"
const ASOS_TEXT_SOFT = "#27272A"
const ASOS_MUTED = "#66666E" // 5.6:1 AA contrast on white
const ASOS_GREEN = "#018849" // Authentic ASOS Emerald CTA (4.65:1 AA with white)
const ASOS_BADGE_PINK = "#E11D48"

const BEST_ID = "editorial_best"
const CATERING_ID = "editorial_catering"
const AUTO_DISMISS_MS = 4000
const EXIT_ANIMATION_MS = 180

type AsosCategory = { id: string; label: string; dbCategories?: string[] }
type SortMode = "featured" | "price_asc" | "price_desc"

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

function AsosPhoto({
  src,
  alt,
  className,
  sizes = "260px",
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
      <div className={cn("flex items-center justify-center", className)} style={{ background: ASOS_SURFACE }}>
        <ImageIcon className="h-6 w-6" style={{ color: ASOS_BORDER_STRONG }} aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ background: ASOS_SURFACE }}>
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
 * ASOS Light-Mode 2-Column Lookbook Grid Card:
 * Sharp edge-to-edge portrait photo, floating crisp white 44px quick-add circle,
 * bold geometric tabular price first, clean 2-line title, and micro-metadata tag.
 */
const AsosLookbookCard = memo(function AsosLookbookCard({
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
    <article onClick={() => onOpen(item)} className="group cursor-pointer active:opacity-95">
      <div className="relative aspect-[4/4.85] overflow-hidden" style={{ background: ASOS_SURFACE }}>
        <AsosPhoto
          src={item.image}
          alt={item.name}
          className={cn("absolute inset-0 transition-transform duration-300 group-hover:scale-[1.03]", isOutOfStock && "opacity-45")}
          sizes="(min-width: 1024px) 250px, (min-width: 640px) 33vw, 50vw"
        />

        {isOutOfStock ? (
          <span className="absolute start-2 top-2 bg-[#111111] px-2 py-0.5 text-[10.5px] font-extrabold text-white">
            نفذت الكمية
          </span>
        ) : null}

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => onQuickAdd(item, e)}
          aria-label={`إضافة ${item.name}`}
          className="absolute bottom-2.5 end-2.5 flex h-11 w-11 items-center justify-center rounded-full border text-[18px] font-bold leading-none transition-transform active:scale-90 disabled:cursor-not-allowed disabled:opacity-40"
          style={{
            background: isFlashed ? ASOS_GREEN : "rgba(255,255,255,0.94)",
            borderColor: isFlashed ? ASOS_GREEN : "rgba(0,0,0,0.08)",
            color: isFlashed ? "#FFFFFF" : ASOS_INK,
            boxShadow: "0 3px 10px rgba(0,0,0,0.14)",
          }}
        >
          {isFlashed ? "✓" : "+"}
        </button>
      </div>

      {/* Price-first geometric fashion typography on crisp white */}
      <div className="px-3 pb-1 pt-2.5 text-start">
        <p className="m-0 text-[15.5px] font-extrabold leading-tight" style={{ color: ASOS_INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>
        <h3 className="mt-1 line-clamp-2 text-[13px] font-medium leading-[1.45]" style={{ color: ASOS_TEXT_SOFT }}>
          {item.name}
        </h3>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[10.5px] font-bold" style={{ color: ASOS_MUTED }}>
          {hasOptions ? <span>خيارات متعددة</span> : <span>جاهز للطلب</span>}
        </div>
      </div>
    </article>
  )
})

function AsosCateringSection({
  onSelectTier,
  photos,
}: {
  onSelectTier: (tierId: string) => void
  photos: (string | null)[]
}) {
  return (
    <div className="space-y-7 pb-10 pt-4">
      <div>
        <div className="mb-3 flex items-center justify-between px-4">
          <h2 className="m-0 text-[14px] font-extrabold" style={{ color: ASOS_INK }}>
            من مناسباتنا
          </h2>
          <span className="text-[11.5px] font-medium" style={{ color: ASOS_MUTED }}>
            لقطات حقيقية
          </span>
        </div>
        <div className="flex snap-x snap-mandatory gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {photos.map((url, i) => (
            <div
              key={i}
              className="relative h-[280px] w-[215px] flex-shrink-0 snap-start overflow-hidden"
              style={{ background: ASOS_SURFACE }}
            >
              {url ? (
                <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="215px" className="object-cover" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center">
                  <ImageIcon className="h-6 w-6" style={{ color: ASOS_BORDER_STRONG }} />
                  <span className="text-xs" style={{ color: ASOS_MUTED }}>
                    صورة من إحدى مناسباتنا
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-4">
        <h2 className="m-0 text-[22px] font-black" style={{ color: ASOS_INK }}>
          باقات الكاترينج
        </h2>
        <p className="mt-1 text-[13px]" style={{ color: ASOS_MUTED }}>
          اختر الباقة المناسبة لعدد ضيوفك وخصص جميع الأطباق
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {CATERING_TIERS.map((tier) => {
            const popular = tier.highlighted
            return (
              <div
                key={tier.id}
                className="flex flex-col p-5"
                style={{
                  background: popular ? ASOS_INK : ASOS_BG,
                  color: popular ? "#FFFFFF" : ASOS_INK,
                  border: popular ? `2px solid ${ASOS_INK}` : `1px solid ${ASOS_BORDER}`,
                }}
              >
                {popular ? (
                  <span className="mb-2 inline-block w-fit bg-white px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#111111]">
                    الأكثر طلبًا
                  </span>
                ) : null}
                <h3 className="m-0 text-[19px] font-extrabold">{tier.label}</h3>
                <p className="mt-1 text-[12.5px]" style={{ color: popular ? "#D4D4D8" : ASOS_MUTED }}>
                  تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
                </p>
                <p className="mt-3 text-[25px] font-black">
                  <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                </p>
                <div className="my-4 h-px" style={{ background: popular ? "rgba(255,255,255,0.16)" : ASOS_BORDER }} />
                <div className="flex flex-1 flex-col gap-2">
                  {tier.features.map((f) => (
                    <div key={f} className="flex items-center gap-2 text-[13px]" style={{ color: popular ? "#F4F4F5" : ASOS_TEXT_SOFT }}>
                      <Check className="h-4 w-4 flex-shrink-0" style={{ color: popular ? "#34D399" : ASOS_GREEN }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTier(tier.id)}
                  className="mt-5 flex h-12 w-full items-center justify-center border-none text-[14px] font-extrabold text-white"
                  style={{ background: popular ? ASOS_GREEN : ASOS_INK }}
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

export function HomeAsosDesign() {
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

  const [sortMode, setSortMode] = useState<SortMode>("featured")
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null)
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [drawerTab, setDrawerTab] = useState<"options" | "delivery">("options")
  const [drawerQty, setDrawerQty] = useState(1)
  const [drawerIngredients, setDrawerIngredients] = useState<string[]>([])
  const [flashId, setFlashId] = useState<string | null>(null)
  const [addedPopup, setAddedPopup] = useState<{ key: number; item: MenuItem; totalItems: number; totalPrice: number } | null>(null)
  const [addedPopupClosing, setAddedPopupClosing] = useState(false)

  const addedPopupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const addedPopupExitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const categoryStripRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    return () => {
      if (addedPopupTimeoutRef.current) clearTimeout(addedPopupTimeoutRef.current)
      if (addedPopupExitTimeoutRef.current) clearTimeout(addedPopupExitTimeoutRef.current)
    }
  }, [])

  const pillCategories = useMemo<AsosCategory[]>(
    () => [
      { id: BEST_ID, label: "الأكثر طلبًا" },
      ...categories.filter((c: Category) => c.isVisible).map((c) => ({ id: c.id, label: c.label, dbCategories: c.dbCategories })),
    ],
    [categories]
  )

  const requestedCategory = searchParams.get("category")
  const selectedCategory = pillCategories.find((c) => c.id === requestedCategory)?.id ?? BEST_ID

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
        router.push("/catering?design=asos")
        return
      }
      if (isCateringMode) {
        setMenuOpen(false)
        router.push(id === BEST_ID ? "/?design=asos" : `/?design=asos&category=${encodeURIComponent(id)}`)
        return
      }
      setSearchQuery("")
      updateMenuUrl(id, "")
      setMenuOpen(false)
    },
    [isCateringMode, router]
  )

  useEffect(() => {
    if (isCateringMode) return
    const strip = categoryStripRef.current
    const pill = strip?.querySelector<HTMLButtonElement>(`[data-cat-id="${selectedCategory}"]`)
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
  const activeCategory = pillCategories.find((c) => c.id === selectedCategory)
  const rawGrid = useMemo(
    () =>
      isBestCategory
        ? featuredItems
        : menuItems.filter((item) => (activeCategory?.dbCategories || []).includes(item.category)),
    [isBestCategory, featuredItems, menuItems, activeCategory]
  )

  const gridItems = useMemo(() => {
    const source = isSearching ? searchResults : rawGrid
    if (sortMode === "price_asc") return [...source].sort((a, b) => a.price - b.price)
    if (sortMode === "price_desc") return [...source].sort((a, b) => b.price - a.price)
    return source
  }, [isSearching, searchResults, rawGrid, sortMode])

  const heroItem = !isSearching && isBestCategory ? gridItems[0] : undefined
  const lookbookItems = !isSearching && isBestCategory ? gridItems.slice(1) : gridItems

  const cycleSort = () => {
    setSortMode((prev) => (prev === "featured" ? "price_asc" : prev === "price_asc" ? "price_desc" : "featured"))
  }

  const sortLabel =
    sortMode === "featured" ? "الترتيب: المختار" : sortMode === "price_asc" ? "الأقل سعرًا" : "الأعلى سعرًا"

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
      setDrawerTab("options")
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
    router.push("/checkout?design=asos")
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

  const anyOverlayOpen = drawerOpen || cartOpen || menuOpen
  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  return (
    <div
      className="min-h-dvh motion-safe:animate-fade-in"
      dir="rtl"
      style={{ background: ASOS_BG, color: ASOS_INK, fontFamily: ASOS_FONT }}
    >
      {/* Crisp White ASOS Sticky Top Search + Circular Bag Button */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl"
        style={{ background: "rgba(255,255,255,0.94)", borderBottom: `1px solid ${ASOS_BORDER}` }}
      >
        <div className="mx-auto max-w-5xl px-3.5 pb-2.5 pt-2.5">
          <div className="flex items-center gap-2.5">
            {/* Recessed Soft Gray Search Pill */}
            <div
              className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-4 focus-within:ring-1 focus-within:ring-[#111111]/30"
              style={{ background: ASOS_PILL }}
            >
              <Search className="h-4 w-4 flex-shrink-0" style={{ color: ASOS_MUTED }} aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  if (isCateringMode) router.push(`/?design=asos&q=${encodeURIComponent(e.target.value)}`)
                  else changeSearch(e.target.value)
                }}
                aria-label="البحث في القائمة"
                placeholder="ابحث في أمل سناك"
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base text-[#111111] outline-none placeholder:text-[#66666E]"
              />
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  aria-label="مسح البحث"
                  className="flex h-11 w-11 -me-2.5 items-center justify-center rounded-full border-none bg-transparent text-[#66666E]"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            {/* Circular Bag Button with Iconic ASOS Pink Notification Badge */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none transition-transform active:scale-95"
              style={{ background: ASOS_PILL, color: ASOS_INK }}
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
              {totalItems > 0 ? (
                <span
                  className="absolute -end-0.5 -top-0.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full px-1 text-[10.5px] font-extrabold text-white tabular-nums"
                  style={{ background: ASOS_BADGE_PINK }}
                >
                  {totalItems}
                </span>
              ) : null}
            </button>
          </div>

          {/* Connected [ القائمة | كاترينج ] Segmented Capsule + Uniform Category Pills */}
          <div
            ref={categoryStripRef}
            data-category-strip
            className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div
              className="flex flex-shrink-0 items-center rounded-full p-1"
              style={{ background: ASOS_PILL }}
              role="group"
              aria-label="وضع المتجر"
            >
              <button
                type="button"
                onClick={() => {
                  if (isCateringMode) selectCategory(BEST_ID)
                }}
                aria-pressed={!isCateringMode}
                className="flex h-9 items-center justify-center rounded-full border-none px-4 text-[12px] font-extrabold transition-all"
                style={
                  !isCateringMode
                    ? { background: "#FFFFFF", color: ASOS_INK, boxShadow: "0 1px 4px rgba(0,0,0,0.12)" }
                    : { background: "transparent", color: ASOS_MUTED }
                }
              >
                القائمة
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isCateringMode) selectCategory(CATERING_ID)
                }}
                aria-pressed={isCateringMode}
                className="flex h-9 items-center justify-center rounded-full border-none px-4 text-[12px] font-extrabold transition-all"
                style={
                  isCateringMode
                    ? { background: "#FFFFFF", color: ASOS_INK, boxShadow: "0 1px 4px rgba(0,0,0,0.12)" }
                    : { background: "transparent", color: ASOS_MUTED }
                }
              >
                كاترينج
              </button>
            </div>

            {!isCateringMode
              ? pillCategories.map((cat) => {
                  const isActive = cat.id === selectedCategory
                  return (
                    <button
                      key={cat.id}
                      data-cat-id={cat.id}
                      type="button"
                      onClick={() => selectCategory(cat.id)}
                      aria-label={cat.label}
                      aria-pressed={isActive}
                      className="flex h-11 flex-shrink-0 items-center justify-center whitespace-nowrap rounded-full border-none px-4 text-[12.5px] font-bold transition-colors"
                      style={
                        isActive
                          ? { background: ASOS_INK, color: "#FFFFFF" }
                          : { background: ASOS_PILL, color: ASOS_INK }
                      }
                    >
                      {cat.label}
                    </button>
                  )
                })
              : null}
          </div>
        </div>
      </header>

      {/* Crisp White Added-to-Bag Notification */}
      {addedPopup ? (
        <div className="pointer-events-none fixed inset-x-0 top-32 z-40 mx-auto max-w-5xl px-4">
          <div
            className={cn(
              "pointer-events-auto ms-auto w-[250px] border bg-white p-4",
              addedPopupClosing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
            )}
            style={{ borderColor: ASOS_BORDER, boxShadow: "0 18px 40px rgba(0,0,0,0.14)" }}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[12px] font-extrabold" style={{ color: ASOS_GREEN }}>
                ✓ أُضيف إلى السلة
              </span>
              <button
                type="button"
                onClick={closeAddedPopup}
                aria-label="إغلاق"
                className="flex h-8 w-8 items-center justify-center border-none bg-transparent text-[16px]"
                style={{ color: ASOS_MUTED }}
              >
                ×
              </button>
            </div>
            <div className="mb-3 flex items-center gap-2.5 border-b pb-2.5" style={{ borderColor: ASOS_BORDER }}>
              <AsosPhoto src={addedPopup.item.image} alt={addedPopup.item.name} className="h-11 w-11 flex-shrink-0" sizes="44px" />
              <div className="min-w-0 flex-1 text-start">
                <p className="m-0 truncate text-[13px] font-bold" style={{ color: ASOS_INK }}>{addedPopup.item.name}</p>
                <p className="m-0 text-[12px]" style={{ color: ASOS_MUTED }}>
                  <PriceWithRiyalLogo value={addedPopup.totalPrice} /> · {addedPopup.totalItems} أصناف
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={goCheckout}
              className="flex h-11 w-full items-center justify-center border-none text-[13px] font-extrabold text-white"
              style={{ background: ASOS_GREEN }}
            >
              إتمام الطلب
            </button>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-5xl pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
        {error ? (
          <div className="mx-4 mt-4 p-3.5 text-sm font-bold text-white" style={{ background: ASOS_BADGE_PINK }}>
            {error}
          </div>
        ) : null}

        {isCateringMode ? (
          <AsosCateringSection
            onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}`)}
            photos={cateringPhotosConfig.photos}
          />
        ) : (
          <>
            {/* Crisp White Editorial Promo Banner (Geometric Font) */}
            {!isSearching && isBestCategory ? (
              <div className="bg-white px-5 py-6 text-center">
                <h1 className="m-0 text-[24px] font-extrabold leading-tight sm:text-[30px]" style={{ color: ASOS_INK }}>
                  أمل سناك · تُحضّر بحب لمناسباتك
                </h1>
                <p className="mt-1.5 text-[13px] font-semibold" style={{ color: ASOS_TEXT_SOFT }}>
                  التوصيل للدمام والخبر والظهران · طلب سريع ومباشر
                </p>
                <p className="mt-1 text-[11px]" style={{ color: ASOS_MUTED }}>
                  مأكولات وضيافة يومية وباقات كاترينج متكاملة لكل مناسبة
                </p>
              </div>
            ) : null}

            {/* Edge-to-Edge Full-Bleed Editorial Hero Card */}
            {!isSearching && isBestCategory && heroItem ? (
              <section
                onClick={() => openProduct(heroItem)}
                className="relative aspect-[4/4.3] w-full cursor-pointer overflow-hidden sm:aspect-[16/9]"
                style={{ background: ASOS_SURFACE }}
              >
                <AsosPhoto
                  src={heroItem.image}
                  alt={heroItem.name}
                  priority
                  className="absolute inset-0"
                  sizes="(min-width: 1024px) 1024px, 100vw"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: "linear-gradient(180deg, rgba(0,0,0,0.03) 40%, rgba(0,0,0,0.76) 100%)",
                  }}
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
                  <div className="text-start">
                    <span className="mb-1.5 inline-block bg-white px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#111111]">
                      الأكثر طلبًا
                    </span>
                    <h2 className="m-0 text-[24px] font-extrabold leading-tight text-white">
                      {heroItem.name}
                    </h2>
                    <p className="mt-1 text-[15px] font-bold text-white">
                      <PriceWithRiyalLogo value={heroItem.price} />
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={heroItem.inStock === false}
                    onClick={(e) => quickAdd(heroItem, e)}
                    aria-label={`إضافة ${heroItem.name}`}
                    className="flex h-11 flex-shrink-0 items-center justify-center border-none px-5 text-[13px] font-extrabold text-white transition-transform active:scale-95 disabled:opacity-45"
                    style={{ background: flashId === heroItem.id ? ASOS_INK : ASOS_GREEN }}
                  >
                    {heroItem.inStock === false ? "نفذت" : flashId === heroItem.id ? "أُضيف ✓" : "أضف للسلة"}
                  </button>
                </div>
              </section>
            ) : null}

            {/* Crisp White "SORT ⌄ | FILTER" Split Utility Sub-Bar */}
            <div
              className="grid grid-cols-2 border-y bg-white"
              style={{ borderColor: ASOS_BORDER }}
            >
              <button
                type="button"
                onClick={cycleSort}
                className="flex h-12 items-center justify-center gap-1.5 border-0 border-e bg-transparent text-[12.5px] font-extrabold"
                style={{ borderColor: ASOS_BORDER, color: ASOS_INK }}
              >
                <span>{sortLabel}</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="flex h-12 items-center justify-center gap-1.5 border-none bg-transparent text-[12.5px] font-extrabold"
                style={{ color: ASOS_INK }}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>الأقسام ({gridItems.length})</span>
              </button>
            </div>

            {isSearching ? (
              <div className="flex items-center justify-between px-4 py-3">
                <h2 className="m-0 text-[14px] font-extrabold" style={{ color: ASOS_INK }}>
                  نتائج البحث ({gridItems.length})
                </h2>
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  className="min-h-11 border-none bg-transparent px-2 text-xs font-bold underline"
                  style={{ color: ASOS_MUTED }}
                >
                  مسح
                </button>
              </div>
            ) : null}

            {/* Sharp Edge-to-Edge 2-Column Lookbook Grid on Pure White */}
            {isLoading ? (
              <div className="grid grid-cols-2 gap-x-[2px] gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="aspect-[4/5] motion-safe:animate-pulse" style={{ background: ASOS_SURFACE }} />
                ))}
              </div>
            ) : lookbookItems.length === 0 && !heroItem ? (
              <div className="px-6 py-16 text-center text-sm" style={{ color: ASOS_MUTED }}>
                {isSearching ? "لا توجد نتائج مطابقة لبحثك" : "لا توجد أصناف في هذا القسم حاليًا"}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-[2px] gap-y-6 pt-[2px] sm:grid-cols-3 lg:grid-cols-4">
                {lookbookItems.map((item) => (
                  <AsosLookbookCard
                    key={item.id}
                    item={item}
                    isFlashed={flashId === item.id}
                    onOpen={openProduct}
                    onQuickAdd={quickAdd}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Light Frosted iOS Liquid-Glass Floating Bottom Dock */}
      {!anyOverlayOpen ? (
        <nav
          aria-label="التنقل السريع"
          className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
          style={{ bottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
        >
          <div
            className="pointer-events-auto flex items-center gap-1 rounded-full px-2 py-1.5"
            style={{
              background: "rgba(255, 255, 255, 0.86)",
              backdropFilter: "blur(26px) saturate(180%)",
              WebkitBackdropFilter: "blur(26px) saturate(180%)",
              border: "1px solid rgba(0,0,0,0.08)",
              boxShadow: "0 14px 36px rgba(0,0,0,0.14)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                selectCategory(BEST_ID)
                window.scrollTo({ top: 0, behavior: "smooth" })
              }}
              aria-label="الرئيسية"
              className="flex h-12 w-14 items-center justify-center rounded-full border-none transition-colors"
              style={{
                background: !isCateringMode && isBestCategory ? ASOS_PILL : "transparent",
                color: ASOS_INK,
              }}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#111111] text-[14px] font-black text-white">
                أ
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="الأقسام"
              className="flex h-12 w-14 items-center justify-center rounded-full border-none transition-colors"
              style={{
                background: !isCateringMode && !isBestCategory ? ASOS_PILL : "transparent",
                color: ASOS_INK,
              }}
            >
              <LayoutGrid className="h-5 w-5" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="السلة"
              className="relative flex h-12 w-14 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: ASOS_INK }}
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
              {totalItems > 0 ? (
                <span
                  className="absolute end-2.5 top-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white tabular-nums"
                  style={{ background: ASOS_BADGE_PINK }}
                >
                  {totalItems}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() => selectCategory(CATERING_ID)}
              aria-label="كاترينج"
              className="flex h-12 w-14 items-center justify-center rounded-full border-none transition-colors"
              style={{
                background: isCateringMode ? ASOS_PILL : "transparent",
                color: ASOS_INK,
              }}
            >
              <Sparkles className="h-5 w-5" strokeWidth={1.8} />
            </button>
          </div>
        </nav>
      ) : null}

      {/* Crisp White ASOS Full-Bleed Product Detail Sheet */}
      {drawerOpen && selectedProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl" style={{ fontFamily: ASOS_FONT }}>
          <div onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-sm motion-safe:animate-fade-in" />
          <div
            ref={drawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="asos-product-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, drawerDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[520px] flex-col overflow-hidden bg-white outline-none motion-safe:animate-slide-up"
            style={{ color: ASOS_INK }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {/* Full-Bleed Hero Photo + Pagination Dots + Status Pill */}
              <div className="relative aspect-[4/4] w-full" style={{ background: ASOS_SURFACE }}>
                <AsosPhoto
                  src={drawerGallery[activeImageIdx] ?? selectedProduct.image}
                  alt={selectedProduct.name}
                  className="absolute inset-0"
                  sizes="(min-width: 520px) 520px, 100vw"
                />

                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="إغلاق"
                  className="absolute start-3.5 top-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white/92 text-[18px] font-bold text-[#111111] shadow-sm backdrop-blur-md"
                >
                  ×
                </button>

                {drawerGallery.length > 1 ? (
                  <div className="absolute inset-x-0 bottom-3.5 flex items-center justify-center gap-2">
                    {drawerGallery.map((_, i) => (
                      <span
                        key={i}
                        className="h-2 w-2 rounded-full transition-opacity"
                        style={{
                          background: ASOS_INK,
                          opacity: i === activeImageIdx ? 1 : 0.25,
                        }}
                      />
                    ))}
                  </div>
                ) : null}

                <div
                  className="absolute bottom-3 end-3 rounded-full px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md"
                  style={{ background: "rgba(17,17,17,0.82)" }}
                >
                  {drawerOutOfStock ? "نفذت الكمية" : "جاهز للطلب · ✦"}
                </div>
              </div>

              {/* 2-Column Hairline Action Bar */}
              <div className="grid grid-cols-2 border-b bg-white" style={{ borderColor: ASOS_BORDER }}>
                <button
                  type="button"
                  onClick={() => setDrawerTab("options")}
                  className="flex h-14 flex-col items-center justify-center gap-1 border-0 border-e bg-transparent text-[11.5px] font-extrabold"
                  style={{
                    borderColor: ASOS_BORDER,
                    color: drawerTab === "options" ? ASOS_INK : ASOS_MUTED,
                  }}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>التفاصيل والخيارات</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab("delivery")}
                  className="flex h-14 flex-col items-center justify-center gap-1 border-none bg-transparent text-[11.5px] font-extrabold"
                  style={{ color: drawerTab === "delivery" ? ASOS_INK : ASOS_MUTED }}
                >
                  <Truck className="h-4 w-4" aria-hidden="true" />
                  <span>التوصيل والاستلام</span>
                </button>
              </div>

              {/* Framed Square Photo Swatches */}
              {drawerGallery.length > 1 ? (
                <div className="px-4 pt-4">
                  <p className="m-0 mb-2.5 text-start text-[11.5px] font-bold" style={{ color: ASOS_MUTED }}>
                    الصور: <span style={{ color: ASOS_INK }}>{activeImageIdx + 1} / {drawerGallery.length}</span>
                  </p>
                  <div className="flex gap-2.5">
                    {drawerGallery.map((url, idx) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        aria-label={`صورة ${idx + 1}`}
                        className="relative h-16 w-16 overflow-hidden p-0"
                        style={{
                          border: idx === activeImageIdx ? `2px solid ${ASOS_INK}` : `1px solid ${ASOS_BORDER}`,
                        }}
                      >
                        <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Product Price & Title */}
              <div className="px-4 pt-4 text-start">
                <p aria-live="polite" className="m-0 text-[22px] font-extrabold" style={{ color: ASOS_INK }}>
                  <PriceWithRiyalLogo value={drawerUnitPrice} />
                </p>
                <h2 id="asos-product-title" className="mt-1 text-[19px] font-extrabold" style={{ color: ASOS_INK }}>
                  {selectedProduct.name}
                </h2>
                {selectedProduct.description ? (
                  <p className="mt-2 text-[13.5px] leading-relaxed" style={{ color: ASOS_MUTED }}>
                    {selectedProduct.description}
                  </p>
                ) : null}
              </div>

              {drawerTab === "delivery" ? (
                <div className="mx-4 my-4 space-y-3 border p-4 text-start text-[13px]" style={{ borderColor: ASOS_BORDER, background: ASOS_SURFACE }}>
                  <div>
                    <p className="m-0 font-extrabold" style={{ color: ASOS_INK }}>التوصيل السريع</p>
                    <p className="m-0 mt-1" style={{ color: ASOS_MUTED }}>متاح لجميع أحياء الدمام والخبر والظهران حسب الموعد.</p>
                  </div>
                  <div className="h-px" style={{ background: ASOS_BORDER }} />
                  <div>
                    <p className="m-0 font-extrabold" style={{ color: ASOS_INK }}>الاستلام من المحل</p>
                    <p className="m-0 mt-1" style={{ color: ASOS_MUTED }}>مجاني بدون رسوم توصيل.</p>
                  </div>
                </div>
              ) : null}

              {/* Option Selector */}
              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-4 grid gap-2.5 border-none px-4 pb-5">
                  <legend className="mb-2.5 p-0 text-[13px] font-extrabold" style={{ color: ASOS_INK }}>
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
                        className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-start text-[14px] font-bold transition-colors"
                        style={{
                          background: isSelected ? ASOS_SURFACE : ASOS_BG,
                          border: isSelected ? `2px solid ${ASOS_INK}` : `1px solid ${ASOS_BORDER_STRONG}`,
                          color: ASOS_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1">{surcharge ? "مع الصينية" : option.label}</span>
                        <span className="flex shrink-0 items-center gap-2">
                          {surcharge ? (
                            <span dir="ltr" className="inline-flex items-center gap-1 text-[13.5px] font-extrabold tabular-nums">
                              + <PriceWithRiyalLogo value={surcharge} />
                            </span>
                          ) : drawerHasSingleVariant ? (
                            <PriceWithRiyalLogo value={option.price} className="text-[13.5px] font-extrabold" />
                          ) : null}
                          <span aria-hidden="true" className="text-xs font-extrabold">
                            {isSelected ? "✓" : "+"}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : (
                <div className="h-5" />
              )}
            </div>

            {/* Sticky White Bar + Emerald Add-to-Bag */}
            <div
              className="flex flex-shrink-0 items-center gap-2.5 border-t bg-white px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3"
              style={{ borderColor: ASOS_BORDER }}
            >
              <div className="flex h-[52px] items-center border" style={{ borderColor: ASOS_BORDER_STRONG, background: ASOS_BG }}>
                <button
                  type="button"
                  onClick={() => setDrawerQty((q) => q + 1)}
                  aria-label="زيادة"
                  className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[18px] font-extrabold"
                  style={{ color: ASOS_INK }}
                >
                  +
                </button>
                <span className="min-w-[20px] text-center text-[15px] font-extrabold tabular-nums" style={{ color: ASOS_INK }}>
                  {drawerQty}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
                  aria-label="تقليل"
                  className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[18px] font-extrabold"
                  style={{ color: ASOS_INK }}
                >
                  –
                </button>
              </div>
              <button
                type="button"
                disabled={drawerOutOfStock}
                onClick={addFromDrawer}
                className="flex h-[52px] flex-1 items-center justify-center gap-2 border-none text-[15px] font-extrabold text-white transition-opacity active:opacity-90 disabled:opacity-45"
                style={{ background: drawerOutOfStock ? ASOS_MUTED : ASOS_GREEN }}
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
      ) : null}

      {/* Crisp White ASOS Bag Sheet */}
      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl" style={{ fontFamily: ASOS_FONT }}>
          <div onClick={() => setCartOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-sm motion-safe:animate-fade-in" />
          <div
            ref={cartDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="asos-bag-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, cartDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[520px] flex-col overflow-hidden bg-white outline-none motion-safe:animate-slide-up"
            style={{ color: ASOS_INK }}
          >
            <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: ASOS_BORDER }}>
              <div className="flex items-center gap-2">
                <h2 id="asos-bag-title" className="m-0 text-[17px] font-extrabold" style={{ color: ASOS_INK }}>السلة</h2>
                <span className="text-xs font-bold tabular-nums" style={{ color: ASOS_MUTED }}>({totalItems})</span>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[20px]"
                style={{ color: ASOS_INK }}
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">
              {cartItems.length > 0 ? (
                <div>
                  {cartItems.map((ci) => (
                    <div key={ci.cartKey} className="flex items-center gap-3.5 border-b py-4" style={{ borderColor: ASOS_BORDER }}>
                      <AsosPhoto src={ci.image} alt={ci.name} className="h-16 w-14 flex-shrink-0" sizes="56px" />
                      <div className="min-w-0 flex-1 text-start">
                        <p className="m-0 text-[15px] font-extrabold" style={{ color: ASOS_INK }}>
                          <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                        </p>
                        <p className="m-0 mt-0.5 text-[13px] font-medium" style={{ color: ASOS_TEXT_SOFT }}>{ci.name}</p>
                        {ci.selectedIngredients?.length ? (
                          <p className="mt-1 text-[11.5px]" style={{ color: ASOS_MUTED }}>
                            {ci.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center border" style={{ borderColor: ASOS_BORDER, background: ASOS_SURFACE }}>
                        <button
                          type="button"
                          onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                          aria-label="زيادة الكمية"
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[15px] font-extrabold"
                          style={{ color: ASOS_INK }}
                        >
                          +
                        </button>
                        <span className="min-w-[16px] text-center text-[13.5px] font-extrabold tabular-nums">{ci.quantity}</span>
                        <button
                          type="button"
                          onClick={() => (ci.quantity === 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1))}
                          aria-label={ci.quantity === 1 ? "حذف العنصر" : "تقليل الكمية"}
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[15px] font-extrabold"
                          style={{ color: ci.quantity === 1 ? ASOS_BADGE_PINK : ASOS_INK }}
                        >
                          {ci.quantity === 1 ? "×" : "–"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <p className="m-0 text-[15px] font-extrabold" style={{ color: ASOS_INK }}>سلتك فارغة</p>
                  <p className="mt-1 text-xs" style={{ color: ASOS_MUTED }}>أضف أصنافك المفضلة الآن</p>
                </div>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div className="border-t bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4" style={{ borderColor: ASOS_BORDER }}>
                <div className="mb-3.5 flex items-center justify-between">
                  <span className="text-[14px] font-bold" style={{ color: ASOS_MUTED }}>المجموع</span>
                  <span className="text-[20px] font-extrabold" style={{ color: ASOS_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={goCheckout}
                  className="flex h-[52px] w-full items-center justify-center border-none text-[15px] font-extrabold text-white"
                  style={{ background: ASOS_GREEN }}
                >
                  إتمام الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Crisp White ASOS Categories Filter Drawer */}
      {menuOpen ? (
        <div className="fixed inset-0 z-[60]" dir="rtl" style={{ fontFamily: ASOS_FONT }}>
          <div onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm motion-safe:animate-fade-in" />
          <div
            ref={menuDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="asos-menu-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, menuDialogRef.current)}
            className="absolute inset-y-0 start-0 flex w-[82%] max-w-[320px] flex-col bg-white outline-none"
            style={{ color: ASOS_INK }}
          >
            <div className="flex items-center justify-between border-b px-5 pb-3.5 pt-[max(1.25rem,env(safe-area-inset-top))]" style={{ borderColor: ASOS_BORDER }}>
              <span id="asos-menu-title" className="text-[16px] font-extrabold" style={{ color: ASOS_INK }}>الأقسام</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[20px]"
                style={{ color: ASOS_INK }}
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
              {[...pillCategories, { id: CATERING_ID, label: "كاترينج المناسبات" }].map((cat) => {
                const isCatering = cat.id === CATERING_ID
                const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    className="flex min-h-12 w-full items-center justify-between border-0 border-b bg-transparent px-2 text-start text-[15px]"
                    style={{
                      borderColor: ASOS_BORDER,
                      color: isActive ? ASOS_INK : ASOS_MUTED,
                      fontWeight: isActive ? 800 : 500,
                    }}
                  >
                    <span>{cat.label}</span>
                    {isActive ? <span className="h-2 w-2 rounded-full bg-[#111111]" /> : null}
                  </button>
                )
              })}
            </div>
            {cartItems.length > 0 ? (
              <div className="border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5" style={{ borderColor: ASOS_BORDER }}>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    goCheckout()
                  }}
                  className="flex h-[50px] w-full items-center justify-center border-none text-[14.5px] font-extrabold text-white"
                  style={{ background: ASOS_GREEN }}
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

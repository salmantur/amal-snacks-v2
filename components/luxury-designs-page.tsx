"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useCart, type MenuItem } from "@/components/cart-provider"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { useCategories, type Category } from "@/hooks/use-categories"
import { useCategoryIcons } from "@/hooks/use-category-icons"
import { useCateringPhotosConfig } from "@/hooks/use-catering-photos-config"
import { useMenu } from "@/hooks/use-menu"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import { smartFilterMenuItems } from "@/lib/smart-search"
import { getSelectedTrayAddonTotal, getTrayAddonPrice } from "@/lib/tray-addons"
import { isTraySizeVariantItem, parseVariantOption } from "@/lib/tray-configurator"
import { cn } from "@/lib/utils"

// amalsnacks.com 60-30-10 editorial palette
const CANVAS = "#F8F7F5" // 60% soft warm alabaster canvas
const SURFACE = "#FFFFFF" // calm secondary surface
const STONE = "#F2EFEA" // soft warm neutral surface
const HAIRLINE = "#E6E2DC" // restrained warm divider
const INK = "#19181D" // 30% deep obsidian charcoal ink
const MUTED = "#6E6B69" // secondary muted ink
const ACCENT = "#C14334" // 10% warm terracotta-crimson primary accent

const ARABIC_FONT =
  'var(--font-tajawal), var(--font-thmanyah-sans), -apple-system, BlinkMacSystemFont, "SF Pro Arabic", sans-serif'
const EN_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'

const BEST_ID = "luxury_best"
const CATERING_ID = "luxury_catering"

type ChapterItem = { id: string; label: string; dbCategories?: string[] }

function CleanPhoto({
  src,
  alt,
  priority = false,
  sizes = "100vw",
  className,
}: {
  src?: string
  alt: string
  priority?: boolean
  sizes?: string
  className?: string
}) {
  if (!src) {
    return (
      <div className={cn("flex items-center justify-center bg-[#F2EDE4]", className)}>
        <ImageIcon className="h-7 w-7 text-[#C5BCB0]" aria-hidden="true" />
      </div>
    )
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={cn("object-cover object-center", className)}
    />
  )
}

export function LuxuryDesignsPage() {
  const router = useRouter()
  const { menuItems, isLoading, error } = useMenu()
  const { categories } = useCategories()
  const { icons: categoryIcons } = useCategoryIcons()
  const { orderIds: bestSellerOrder } = useBestSellersConfig()
  const { config: cateringPhotosConfig } = useCateringPhotosConfig()
  const { items: cartItems, addItem, updateQuantity, removeItem, totalItems, totalPrice } = useCart()

  const [selectedCategory, setSelectedCategory] = useState<string>(BEST_ID)
  const [searchQuery, setSearchQuery] = useState("")
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [activeProduct, setActiveProduct] = useState<MenuItem | null>(null)
  const [drawerQty, setDrawerQty] = useState(1)
  const [drawerOptions, setDrawerOptions] = useState<string[]>([])
  const [justAddedId, setJustAddedId] = useState<string | null>(null)

  const categoryStripRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!activeProduct && !menuOpen && !cartOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveProduct(null)
        setMenuOpen(false)
        setCartOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [activeProduct, menuOpen, cartOpen])

  const chapterCategories = useMemo<ChapterItem[]>(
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

  const featuredItems = useMemo(
    () => getBestSellerCandidates(menuItems, bestSellerOrder),
    [menuItems, bestSellerOrder]
  )

  const heroItem = useMemo(
    () => featuredItems.find((i) => Boolean(i.image)) ?? featuredItems[0],
    [featuredItems]
  )

  const cateringHeroPhoto = useMemo(
    () => cateringPhotosConfig.photos.find((p): p is string => Boolean(p)) ?? null,
    [cateringPhotosConfig.photos]
  )

  const chapterThumbnails = useMemo(() => {
    const map = new Map<string, string>()
    const bestIcon = categoryIcons["editorial_best"] ?? heroItem?.image
    if (bestIcon) map.set(BEST_ID, bestIcon)
    const cateringIcon = categoryIcons["editorial_catering"] ?? cateringHeroPhoto
    if (cateringIcon) map.set(CATERING_ID, cateringIcon)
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
  }, [heroItem, cateringHeroPhoto, chapterCategories, menuItems, categoryIcons])

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of cartItems) {
      map.set(entry.id, (map.get(entry.id) ?? 0) + entry.quantity)
    }
    return map
  }, [cartItems])

  const isSearching = searchQuery.trim().length > 0
  const activeCatObj = chapterCategories.find((c) => c.id === selectedCategory)

  const displayedItems = useMemo(() => {
    if (isSearching) return smartFilterMenuItems(menuItems, searchQuery)
    if (selectedCategory === BEST_ID) return featuredItems
    return menuItems.filter((item) => (activeCatObj?.dbCategories || []).includes(item.category))
  }, [isSearching, menuItems, searchQuery, selectedCategory, featuredItems, activeCatObj])

  const selectCategory = useCallback(
    (id: string) => {
      if (id === CATERING_ID) {
        setMenuOpen(false)
        router.push("/catering")
        return
      }
      setSelectedCategory(id)
      setSearchQuery("")
      setMenuOpen(false)
    },
    [router]
  )

  const scrollCategories = (dir: 1 | -1) => {
    categoryStripRef.current?.scrollBy({ left: dir * 240, behavior: "smooth" })
  }

  const openProductSheet = useCallback(
    (item: MenuItem) => {
      if (isTraySizeVariantItem(item)) {
        router.push(`/product/${item.id}`)
        return
      }
      setActiveProduct(item)
      setDrawerQty(1)
      const firstOpt = item.ingredients?.[0]
      setDrawerOptions(item.limit === 1 && firstOpt && !getTrayAddonPrice(firstOpt) ? [firstOpt] : [])
    },
    [router]
  )

  const quickAddOrOpen = useCallback(
    (item: MenuItem) => {
      if (item.inStock === false) return
      const isTray = isTraySizeVariantItem(item)
      const hasOptions = isTray || (item.ingredients?.length ?? 0) > 0
      if (hasOptions) {
        openProductSheet(item)
        return
      }
      addItem(item, 1)
      setJustAddedId(item.id)
      window.setTimeout(() => {
        setJustAddedId((curr) => (curr === item.id ? null : curr))
      }, 1200)
    },
    [addItem, openProductSheet]
  )

  // Drawer pricing
  const drawerVariantOptions = useMemo(
    () =>
      activeProduct?.limit === 1 && (activeProduct.ingredients?.length ?? 0) > 0
        ? (activeProduct.ingredients ?? []).map((raw) => ({
            raw,
            ...parseVariantOption(raw, activeProduct.price),
          }))
        : [],
    [activeProduct]
  )
  const drawerHasSingleVariant = drawerVariantOptions.length > 0
  const drawerMultiOptions =
    !drawerHasSingleVariant && activeProduct?.ingredients?.length
      ? activeProduct.ingredients.map((raw) => ({ raw, ...parseVariantOption(raw, activeProduct.price) }))
      : []
  const selectedVariant = drawerHasSingleVariant
    ? drawerVariantOptions.find((opt) => opt.raw === drawerOptions[0])
    : undefined
  const drawerUnitPrice =
    (selectedVariant?.price ?? activeProduct?.price ?? 0) +
    getSelectedTrayAddonTotal(activeProduct?.ingredients ?? [], drawerOptions)
  const drawerTotal = activeProduct ? drawerUnitPrice * drawerQty : 0

  const toggleDrawerOption = (raw: string) => {
    if (drawerHasSingleVariant) {
      setDrawerOptions((curr) => (getTrayAddonPrice(raw) && curr.includes(raw) ? [] : [raw]))
      return
    }
    const maxSel = activeProduct?.limit || 0
    setDrawerOptions((prev) => {
      if (prev.includes(raw)) return prev.filter((v) => v !== raw)
      if (maxSel > 0 && prev.length >= maxSel) return prev
      return [...prev, raw]
    })
  }

  const confirmDrawerAdd = () => {
    if (!activeProduct || activeProduct.inStock === false) return
    const labels = drawerOptions
      .map((raw) => parseVariantOption(raw, activeProduct.price).label)
      .filter(Boolean)
    addItem({ ...activeProduct, price: drawerUnitPrice }, drawerQty, labels.length > 0 ? labels : undefined)
    setJustAddedId(activeProduct.id)
    setActiveProduct(null)
    window.setTimeout(() => setJustAddedId(null), 1200)
  }

  return (
    <div
      dir="rtl"
      className="min-h-dvh pb-[calc(6.5rem+env(safe-area-inset-bottom))]"
      style={{ background: CANVAS, color: INK, fontFamily: ARABIC_FONT }}
    >
      {/* Top Preview Mode Switcher */}
      <div
        className="relative z-50 border-b"
        style={{ background: INK, color: SURFACE, borderColor: "rgba(255,255,255,0.1)" }}
      >
        <div className="mx-auto flex h-11 max-w-5xl items-center justify-between gap-2 px-3">
          <Link
            href="/"
            className="inline-flex min-h-9 flex-shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 text-[12px] font-semibold text-white/90 no-underline transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>الرئيسية</span>
          </Link>

          <span
            className="inline-flex min-h-8 items-center rounded-full px-3.5 text-[12px] font-semibold"
            style={{ background: ACCENT, color: SURFACE }}
          >
            Atelier
          </span>

          <Link
            href="/cards"
            className="inline-flex min-h-9 flex-shrink-0 items-center whitespace-nowrap rounded-full bg-white/10 px-3 text-[11.5px] font-semibold text-white/85 no-underline transition-colors hover:bg-white/20"
          >
            Cards ↗
          </Link>
        </div>
      </div>

      {/* Sticky Calm Header — Two-dash on right, أمل سناكس centered, Search & Bag on left */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-sm"
        style={{ background: "rgba(248,247,245,0.96)", borderColor: HAIRLINE }}
      >
        <div className="mx-auto grid h-14 max-w-5xl grid-cols-[1fr_auto_1fr] items-center px-4">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="فتح قائمة الأقسام"
            className="-ms-2 flex h-11 w-11 items-center justify-center justify-self-start rounded-full border-none bg-transparent transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
          >
            <span className="flex flex-col items-center justify-center gap-[5px]">
              <span className="h-[1.5px] w-[18px] rounded-full" style={{ background: INK }} />
              <span className="h-[1.5px] w-[18px] rounded-full" style={{ background: INK }} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => selectCategory(BEST_ID)}
            className="justify-self-center rounded-md border-none bg-transparent px-2 py-1 text-[18px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
            style={{ color: INK }}
          >
            أمل سناكس
          </button>

          <div className="-me-2 flex items-center gap-0.5 justify-self-end">
            <button
              type="button"
              onClick={() => {
                searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                searchInputRef.current?.focus()
              }}
              aria-label="البحث في القائمة"
              className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
              style={{ color: INK }}
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
              style={{ color: INK }}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.7} />
              {totalItems > 0 ? (
                <span
                  className="absolute bottom-2 end-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums text-white"
                  style={{ background: ACCENT }}
                >
                  {totalItems}
                </span>
              ) : null}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Error state */}
        {error ? (
          <div className="mx-auto mt-6 max-w-5xl px-5">
            <div className="rounded-2xl p-4 text-sm font-medium text-white" style={{ background: INK }}>
              {error}
            </div>
          </div>
        ) : null}

        {/* ============================================================
            HERO STAGE — Atelier Frameless, Price-Free, Warm Luxury Editorial
           ============================================================ */}
        {!isSearching && !isLoading ? (
          <section className="overflow-hidden pt-10 text-center sm:pt-14">
            <div className="mx-auto max-w-2xl px-6">
              <p
                dir="ltr"
                className="m-0 text-[11px] font-semibold uppercase tracking-[0.24em]"
                style={{ color: MUTED, fontFamily: EN_FONT }}
              >
                AMAL SNACKS
              </p>
              <p
                className="mx-auto m-0 mt-3 max-w-[26ch] text-[20px] font-medium leading-relaxed sm:text-[26px]"
                style={{ color: INK }}
              >
                ضيافة يومية وبوفيهات فاخرة تُحضّر طازجة كل يوم.
              </p>
            </div>

            {heroItem?.image ? (
              <button
                type="button"
                onClick={() => openProductSheet(heroItem)}
                aria-label={heroItem.name}
                className="relative mt-8 block aspect-[4/3.1] w-full overflow-hidden border-none bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334] sm:mx-auto sm:aspect-[16/9] sm:max-w-5xl"
              >
                <CleanPhoto
                  src={heroItem.image}
                  alt={heroItem.name}
                  priority
                  sizes="(min-width: 1024px) 1024px, 100vw"
                  className="transition-transform duration-500 active:scale-[1.015]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-16"
                  style={{
                    background: `linear-gradient(to bottom, ${CANVAS} 0%, rgba(248,247,245,0) 100%)`,
                  }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                  style={{
                    background: `linear-gradient(to top, ${CANVAS} 0%, rgba(248,247,245,0) 100%)`,
                  }}
                />
              </button>
            ) : null}
          </section>
        ) : null}

        {/* ============================================================
            HERO FULL SQUIRCLE CATEGORY BAR (Atelier Warm Palette)
           ============================================================ */}
        {!isSearching ? (
          <div className="relative mx-auto max-w-5xl py-4">
            <button
              type="button"
              onClick={() => scrollCategories(1)}
              aria-label="الأقسام السابقة"
              className="absolute start-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/92 shadow-sm sm:flex"
              style={{ color: MUTED }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="الأقسام التالية"
              className="absolute end-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/92 shadow-sm sm:flex"
              style={{ color: MUTED }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              ref={categoryStripRef}
              data-category-strip
              className="flex gap-4 overflow-x-auto px-5 pb-1 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {chapterCategories.map((cat) => {
                const isActive = cat.id === selectedCategory
                const thumbSrc = chapterThumbnails.get(cat.id)
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    aria-label={cat.label}
                    aria-pressed={isActive}
                    className="flex w-[80px] flex-shrink-0 flex-col items-center gap-2 border-none bg-transparent p-0 text-center outline-none transition-transform active:scale-95 focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]"
                  >
                    <span
                      className="relative block h-[72px] w-[72px] overflow-hidden rounded-[22px] transition-all"
                      style={{
                        background: SURFACE,
                        boxShadow: isActive
                          ? "0 6px 18px rgba(0,0,0,0.1)"
                          : "0 2px 10px rgba(0,0,0,0.06)",
                        transform: isActive ? "scale(1.03)" : "none",
                      }}
                    >
                      <CleanPhoto src={thumbSrc} alt="" sizes="72px" />
                    </span>
                    <span
                      className="line-clamp-2 w-full text-[12px] leading-[1.3]"
                      style={{
                        color: isActive ? INK : MUTED,
                        fontWeight: isActive ? 600 : 400,
                      }}
                    >
                      {cat.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="-mt-1 h-1 w-1 rounded-full transition-opacity"
                      style={{ background: INK, opacity: isActive ? 1 : 0 }}
                    />
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {/* Quiet Search Bar (16px font for iOS, 44px height) */}
        <div className="mx-auto max-w-5xl px-5 pb-6">
          <div
            className="flex h-12 items-center gap-3 rounded-full border px-4 transition-colors focus-within:border-[#C14334]"
            style={{ background: SURFACE, borderColor: HAIRLINE }}
          >
            <Search className="h-4 w-4 flex-shrink-0" style={{ color: MUTED }} aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="البحث في القائمة"
              placeholder="ابحث عن صنف أو صينية..."
              className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base font-normal outline-none placeholder:text-[#8C8482]"
              style={{ color: INK }}
            />
            {isSearching ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
                className="-me-2 flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
                style={{ color: MUTED }}
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="mx-auto max-w-5xl space-y-6 px-5">
            <div className="aspect-[4/3.6] w-full bg-[#EFE9E0] motion-safe:animate-pulse" />
            <div className="grid grid-cols-2 gap-4">
              <div className="aspect-[3/4] bg-[#EFE9E0] motion-safe:animate-pulse" />
              <div className="aspect-[3/4] bg-[#EFE9E0] motion-safe:animate-pulse" />
            </div>
          </div>
        ) : displayedItems.length === 0 ? (
          /* Empty State */
          <div className="mx-auto max-w-5xl px-5 py-12 text-center">
            <p className="m-0 text-[16px] font-semibold" style={{ color: INK }}>
              لا توجد أصناف مطابقة حاليًا
            </p>
            <p className="m-0 mt-1.5 text-[14px] leading-relaxed" style={{ color: MUTED }}>
              جرّب البحث بكلمة أخرى أو تصفّح جميع الأقسام.
            </p>
            {isSearching ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border-none px-6 text-[14px] font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334] focus-visible:ring-offset-2"
                style={{ background: ACCENT }}
              >
                عرض القائمة كاملة
              </button>
            ) : null}
          </div>
        ) : (
          /* ============================================================
             PRODUCT CARDS — Big, Frameless, Luxury 60-30-10 Restraint
             ============================================================ */
          <section className="mx-auto max-w-5xl">
            {/* ATELIER — Big Full-Bleed Editorial Showcase Cards (Zero Frames) */}
            <div className="grid grid-cols-1 gap-y-12 sm:grid-cols-2 sm:gap-x-6 sm:px-5">
                {displayedItems.map((item, idx) => {
                  const qty = cartQtyById.get(item.id) ?? 0
                  const added = justAddedId === item.id
                  const isTray = isTraySizeVariantItem(item)
                  const hasOptions = isTray || (item.ingredients?.length ?? 0) > 0
                  const isOutOfStock = item.inStock === false

                  return (
                    <article
                      key={item.id}
                      className={cn("flex flex-col text-start", isOutOfStock && "opacity-55")}
                    >
                      <button
                        type="button"
                        onClick={() => openProductSheet(item)}
                        className="relative block aspect-[4/3.6] w-full overflow-hidden border-none bg-[#F2EDE4] p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
                      >
                        <CleanPhoto
                          src={item.image}
                          alt={item.name}
                          priority={idx < 2}
                          sizes="(min-width: 640px) 48vw, 100vw"
                          className="transition-transform duration-500 hover:scale-[1.02]"
                        />
                        {qty > 0 ? (
                          <span
                            className="absolute end-4 top-4 flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[12px] font-bold tabular-nums text-white"
                            style={{ background: ACCENT }}
                          >
                            {qty}
                          </span>
                        ) : null}
                        {isOutOfStock ? (
                          <span className="absolute inset-x-0 bottom-0 bg-[#1A1718]/80 py-1.5 text-center text-[12px] font-medium text-white">
                            نفذت الكمية
                          </span>
                        ) : null}
                      </button>

                      <div className="flex flex-1 flex-col px-5 pt-4 sm:px-1">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <h2 className="m-0 text-[20px] font-bold leading-snug" style={{ color: INK }}>
                              {item.name}
                            </h2>
                            {item.description ? (
                              <p
                                className="m-0 mt-1.5 line-clamp-2 text-[14px] leading-relaxed"
                                style={{ color: MUTED }}
                              >
                                {item.description}
                              </p>
                            ) : null}
                          </div>
                          <p className="m-0 flex-shrink-0 pt-0.5 text-[18px] font-bold" style={{ color: INK }}>
                            <PriceWithRiyalLogo value={item.price} />
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4" style={{ borderColor: HAIRLINE }}>
                          <span className="text-[12.5px] font-medium" style={{ color: MUTED }}>
                            {isTray ? "صينية مخصّصة · ٧ أصناف" : hasOptions ? "خيارات متعددة" : "يُحضّر طازجًا"}
                          </span>

                          <button
                            type="button"
                            disabled={isOutOfStock}
                            onClick={() => quickAddOrOpen(item)}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-none px-5 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334] focus-visible:ring-offset-2"
                            style={{ background: added ? INK : ACCENT }}
                          >
                            {added ? (
                              <>
                                <Check className="h-4 w-4" aria-hidden="true" />
                                <span>أُضيف</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                                <span>{isTray ? "صمّم الصينية" : hasOptions ? "اختر الخيارات" : "أضف للسلة"}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
          </section>
        )}
      </main>

      {/* Thumb-Reach Sticky Bottom Checkout Pill */}
      {totalItems > 0 ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-full px-3 py-2 shadow-[0_12px_32px_rgba(26,23,24,0.22)]" style={{ background: INK, color: SURFACE }}>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-11 items-center gap-2.5 border-none bg-transparent ps-2 text-start text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
            >
              <span
                className="flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[12px] font-bold tabular-nums text-white"
                style={{ background: ACCENT }}
              >
                {totalItems}
              </span>
              <span className="text-[14px] font-semibold">
                <PriceWithRiyalLogo value={totalPrice} />
              </span>
            </button>

            <button
              type="button"
              onClick={() => router.push("/checkout?variant=atelier")}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-none px-5 text-[14px] font-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{ background: ACCENT }}
            >
              <span>إتمام الطلب</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Product Detail / Option Bottom Sheet */}
      {activeProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div onClick={() => setActiveProduct(null)} className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="luxury-product-title"
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[90dvh] max-w-lg flex-col overflow-hidden rounded-t-[26px]"
            style={{ background: SURFACE }}
          >
            <div className="flex h-14 flex-shrink-0 items-center justify-between border-b px-5" style={{ borderColor: HAIRLINE }}>
              <h2 id="luxury-product-title" className="m-0 truncate text-[17px] font-bold" style={{ color: INK }}>
                {activeProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setActiveProduct(null)}
                aria-label="إغلاق"
                className="-me-2 flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
                style={{ color: INK }}
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F2EDE4]">
                <CleanPhoto src={activeProduct.image} alt={activeProduct.name} sizes="480px" />
              </div>

              <div className="mt-5 flex items-baseline justify-between gap-3 text-start">
                <h3 className="m-0 text-[21px] font-bold leading-snug" style={{ color: INK }}>
                  {activeProduct.name}
                </h3>
                <span className="flex-shrink-0 text-[19px] font-bold" style={{ color: INK }}>
                  <PriceWithRiyalLogo value={drawerUnitPrice} />
                </span>
              </div>

              {activeProduct.description ? (
                <p className="m-0 mt-2 text-start text-[14px] leading-relaxed" style={{ color: MUTED }}>
                  {activeProduct.description}
                </p>
              ) : null}

              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-6 grid gap-2.5 border-none p-0">
                  <legend className="mb-2.5 p-0 text-[15px] font-bold" style={{ color: INK }}>
                    اختر خيارك
                  </legend>
                  {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).map((opt) => {
                    const selected = drawerOptions.includes(opt.raw)
                    const surcharge = getTrayAddonPrice(opt.raw)
                    return (
                      <button
                        key={opt.raw}
                        type="button"
                        onClick={() => toggleDrawerOption(opt.raw)}
                        aria-pressed={selected}
                        className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334]"
                        style={{
                          background: selected ? "#FFECE1" : SURFACE,
                          border: selected ? `1.5px solid ${ACCENT}` : `1px solid ${HAIRLINE}`,
                          color: INK,
                        }}
                      >
                        <span className="text-[15px] font-semibold">
                          {surcharge ? "مع الصينية" : opt.label}
                        </span>
                        <span className="text-[14px] font-semibold" style={{ color: selected ? ACCENT : INK }}>
                          {surcharge ? (
                            <span dir="ltr" className="inline-flex items-center gap-1">
                              + <PriceWithRiyalLogo value={surcharge} />
                            </span>
                          ) : drawerHasSingleVariant ? (
                            <PriceWithRiyalLogo value={opt.price} />
                          ) : selected ? (
                            "محدد ✓"
                          ) : null}
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}

              <div className="mt-6 flex items-center justify-between gap-4 border-t pt-5" style={{ borderColor: HAIRLINE }}>
                <div className="inline-flex items-center gap-2 rounded-full border px-2 py-1" style={{ borderColor: HAIRLINE }}>
                  <button
                    type="button"
                    onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
                    aria-label="تقليل الكمية"
                    className="flex h-10 w-10 items-center justify-center rounded-full border-none bg-transparent"
                    style={{ color: INK }}
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-6 text-center text-[15px] font-bold tabular-nums">{drawerQty}</span>
                  <button
                    type="button"
                    onClick={() => setDrawerQty((q) => q + 1)}
                    aria-label="زيادة الكمية"
                    className="flex h-10 w-10 items-center justify-center rounded-full border-none bg-transparent"
                    style={{ color: INK }}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeProduct.inStock === false}
                  onClick={confirmDrawerAdd}
                  className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border-none px-5 text-[15px] font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C14334] focus-visible:ring-offset-2"
                  style={{ background: ACCENT }}
                >
                  <span>أضف للسلة</span>
                  <span>·</span>
                  <PriceWithRiyalLogo value={drawerTotal} />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Category Slide-Over Menu */}
      {menuOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="الأقسام"
            className="absolute inset-y-0 start-0 flex w-full max-w-xs flex-col shadow-xl"
            style={{ background: CANVAS }}
          >
            <div className="flex h-14 items-center justify-between border-b px-5" style={{ borderColor: HAIRLINE }}>
              <span className="text-[17px] font-bold" style={{ color: INK }}>الأقسام</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق القائمة"
                className="-me-2 flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: INK }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-4">
              <div className="space-y-1">
                {chapterCategories.map((cat) => {
                  const active = cat.id === selectedCategory
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => selectCategory(cat.id)}
                      className="flex min-h-12 w-full items-center justify-between rounded-2xl border-none px-4 text-start text-[15px] transition-colors"
                      style={{
                        background: active ? STONE : "transparent",
                        color: active ? ACCENT : INK,
                        fontWeight: active ? 700 : 500,
                      }}
                    >
                      <span>{cat.label}</span>
                      <ChevronLeft className="h-4 w-4 opacity-50" aria-hidden="true" />
                    </button>
                  )
                })}
              </div>
            </nav>
          </div>
        </div>
      ) : null}

      {/* Cart Bottom Sheet */}
      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div onClick={() => setCartOpen(false)} className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="السلة"
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[85dvh] max-w-lg flex-col overflow-hidden rounded-t-[26px]"
            style={{ background: SURFACE }}
          >
            <div className="flex h-14 items-center justify-between border-b px-5" style={{ borderColor: HAIRLINE }}>
              <span className="text-[17px] font-bold" style={{ color: INK }}>
                السلة ({totalItems})
              </span>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="إغلاق السلة"
                className="-me-2 flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: INK }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {cartItems.length === 0 ? (
                <p className="py-10 text-center text-[14px]" style={{ color: MUTED }}>
                  السلة فارغة حاليًا
                </p>
              ) : (
                <div className="divide-y" style={{ borderColor: HAIRLINE }}>
                  {cartItems.map((ci) => (
                    <div key={ci.cartKey} className="flex items-center justify-between gap-3 py-3.5">
                      <div className="min-w-0 flex-1 text-start">
                        <p className="m-0 truncate text-[15px] font-bold" style={{ color: INK }}>
                          {ci.name}
                        </p>
                        <p className="m-0 mt-0.5 text-[13px]" style={{ color: MUTED }}>
                          <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-2 rounded-full border px-1.5 py-0.5" style={{ borderColor: HAIRLINE }}>
                        <button
                          type="button"
                          onClick={() =>
                            ci.quantity <= 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1)
                          }
                          aria-label="تقليل"
                          className="flex h-9 w-9 items-center justify-center rounded-full border-none bg-transparent"
                          style={{ color: INK }}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-5 text-center text-[14px] font-bold tabular-nums">{ci.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                          aria-label="زيادة"
                          className="flex h-9 w-9 items-center justify-center rounded-full border-none bg-transparent"
                          style={{ color: INK }}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div className="border-t p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]" style={{ borderColor: HAIRLINE }}>
                <div className="mb-3 flex items-center justify-between text-[15px] font-bold">
                  <span>المجموع</span>
                  <PriceWithRiyalLogo value={totalPrice} />
                </div>
                <button
                  type="button"
                  onClick={() => router.push("/checkout?variant=atelier")}
                  className="flex min-h-12 w-full items-center justify-center rounded-full border-none text-[15px] font-bold text-white transition-opacity hover:opacity-90"
                  style={{ background: ACCENT }}
                >
                  إتمام الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

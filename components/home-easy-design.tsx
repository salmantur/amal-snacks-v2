"use client"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import {
  Check,
  ChevronRight,
  ImageIcon,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import { useCart, type CartItem, type MenuItem } from "@/components/cart-provider"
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

// Senior-Friendly AAA High-Contrast Warm Hospitality Tokens
const EASY_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'
const EASY_CANVAS = "#FFFDF9" // Warm glare-free paper white
const EASY_SURFACE = "#F4EFE6"
const EASY_CARD = "#FFFFFF"
const EASY_INK = "#111111" // ~18:1 contrast on canvas
const EASY_MUTED = "#4A4543" // ~9:1 AAA contrast on canvas
const EASY_BORDER = "#CFC6B8" // Clearly visible borders (never faint hairlines)
const EASY_BERRY = "#A82B52" // 6.8:1 AAA contrast with white
const EASY_BLUSH = "#FDF1F4"
const EASY_GREEN = "#19613D" // 7.5:1 AAA contrast with white
const EASY_GREEN_SOFT = "#EAF6EF"

const BEST_ID = "editorial_best"
const CATERING_ID = "editorial_catering"

type EasyCategory = { id: string; label: string; dbCategories?: string[] }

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

function EasyPhoto({
  src,
  alt,
  className,
  sizes = "480px",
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
        style={{ background: EASY_SURFACE }}
      >
        <ImageIcon className="h-8 w-8" style={{ color: EASY_BORDER }} aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className={cn("relative overflow-hidden rounded-[inherit]", className)} style={{ background: EASY_SURFACE }}>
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
 * Large, unmistakable single-column card engineered for older users:
 * Big photo, 21px title, 16px readable description, 22px price, and huge 56px action button
 * (switches directly into big on-card [+ / −] controls once added to bag!).
 */
const EasyProductCard = memo(function EasyProductCard({
  item,
  simpleCartEntry,
  onOpen,
  onQuickAdd,
  onUpdateQty,
  onRemove,
  priority = false,
}: {
  item: MenuItem
  simpleCartEntry?: CartItem
  onOpen: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem, e: MouseEvent) => void
  onUpdateQty: (cartKey: string, qty: number) => void
  onRemove: (cartKey: string) => void
  priority?: boolean
}) {
  const isOutOfStock = item.inStock === false
  const hasOptions =
    isTraySizeVariantItem(item) ||
    (item.ingredients?.length ?? 0) > 0 ||
    item.category === "trays" ||
    item.category === "eid"

  return (
    <article
      className="flex flex-col overflow-hidden rounded-[22px] bg-white p-4"
      style={{ border: `1.5px solid ${EASY_BORDER}` }}
    >
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="w-full border-none bg-transparent p-0 text-start"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[16px]">
          <EasyPhoto
            src={item.image}
            alt={item.name}
            priority={priority}
            className={cn("absolute inset-0", isOutOfStock && "opacity-50")}
            sizes="(min-width: 768px) 460px, 94vw"
          />
          {isOutOfStock ? (
            <span className="absolute start-3 top-3 rounded-full bg-[#111111] px-3.5 py-1.5 text-[14px] font-bold text-white">
              غير متوفر حاليًا
            </span>
          ) : null}
        </div>

        <div className="pt-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="m-0 text-[21px] font-extrabold leading-snug" style={{ color: EASY_INK }}>
              {item.name}
            </h3>
            <span
              className="shrink-0 rounded-[12px] px-3 py-1.5 text-[20px] font-extrabold"
              style={{ background: EASY_SURFACE, color: EASY_INK }}
            >
              <PriceWithRiyalLogo value={item.price} />
            </span>
          </div>

          {item.description ? (
            <p className="mt-2 text-[16px] font-medium leading-[1.65]" style={{ color: EASY_MUTED }}>
              {item.description}
            </p>
          ) : null}
        </div>
      </button>

      {/* Huge 56px Unmistakable Action Area */}
      <div className="mt-4 pt-1">
        {isOutOfStock ? (
          <div
            className="flex h-14 w-full items-center justify-center rounded-[14px] text-[17px] font-bold"
            style={{ background: EASY_SURFACE, color: EASY_MUTED }}
          >
            غير متوفر حاليًا
          </div>
        ) : simpleCartEntry && !hasOptions ? (
          <div
            className="flex h-14 items-center justify-between gap-2 rounded-[14px] px-2"
            style={{ background: EASY_GREEN_SOFT, border: `2px solid ${EASY_GREEN}` }}
          >
            <button
              type="button"
              onClick={() => onUpdateQty(simpleCartEntry.cartKey, simpleCartEntry.quantity + 1)}
              aria-label={`زيادة كمية ${item.name}`}
              className="flex h-12 w-14 items-center justify-center rounded-[10px] border-none text-white"
              style={{ background: EASY_GREEN }}
            >
              <Plus className="h-6 w-6" strokeWidth={2.5} />
            </button>

            <span className="text-[18px] font-extrabold tabular-nums" style={{ color: EASY_GREEN }}>
              في السلة: {simpleCartEntry.quantity}
            </span>

            <button
              type="button"
              onClick={() =>
                simpleCartEntry.quantity === 1
                  ? onRemove(simpleCartEntry.cartKey)
                  : onUpdateQty(simpleCartEntry.cartKey, simpleCartEntry.quantity - 1)
              }
              aria-label={simpleCartEntry.quantity === 1 ? `حذف ${item.name}` : `تقليل كمية ${item.name}`}
              className="flex h-12 w-14 items-center justify-center rounded-[10px] border bg-white"
              style={{ borderColor: EASY_GREEN, color: EASY_GREEN }}
            >
              {simpleCartEntry.quantity === 1 ? <Trash2 className="h-5 w-5" /> : <Minus className="h-6 w-6" strokeWidth={2.5} />}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[18px] font-extrabold text-white transition-transform active:scale-[0.98]"
            style={{ background: EASY_BERRY }}
          >
            <Plus className="h-5 w-5" strokeWidth={2.5} aria-hidden="true" />
            <span>{hasOptions ? "اختر التفاصيل وأضف للسلة" : "أضف إلى السلة"}</span>
          </button>
        )}
      </div>
    </article>
  )
})

function EasyCateringSection({
  onSelectTier,
  photos,
}: {
  onSelectTier: (tierId: string) => void
  photos: (string | null)[]
}) {
  const validPhotos = photos.filter((p): p is string => Boolean(p))
  return (
    <div className="space-y-6 px-4 pb-10 pt-2">
      {validPhotos.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {validPhotos.slice(0, 4).map((url, i) => (
            <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-[16px]" style={{ background: EASY_SURFACE }}>
              <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="240px" className="object-cover" />
            </div>
          ))}
        </div>
      ) : null}

      <div>
        <h2 className="m-0 text-[24px] font-extrabold" style={{ color: EASY_INK }}>
          اختر باقة المناسبة:
        </h2>
        <p className="mt-1.5 text-[16px] font-medium" style={{ color: EASY_MUTED }}>
          جميع الباقات تشمل توصيل مجاني ويمكنك اختيار أطباقك بحرية.
        </p>

        <div className="mt-4 space-y-4">
          {CATERING_TIERS.map((tier) => (
            <div
              key={tier.id}
              className="rounded-[22px] bg-white p-5"
              style={{
                border: tier.highlighted ? `2.5px solid ${EASY_BERRY}` : `1.5px solid ${EASY_BORDER}`,
              }}
            >
              {tier.highlighted ? (
                <span
                  className="mb-2 inline-block rounded-full px-3.5 py-1 text-[13px] font-extrabold text-white"
                  style={{ background: EASY_BERRY }}
                >
                  الأكثر طلبًا
                </span>
              ) : null}
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="m-0 text-[22px] font-extrabold" style={{ color: EASY_INK }}>{tier.label}</h3>
                <span className="text-[24px] font-extrabold" style={{ color: EASY_BERRY }}>
                  <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                </span>
              </div>
              <p className="mt-1 text-[16px] font-bold" style={{ color: EASY_MUTED }}>
                تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
              </p>

              <div className="my-4 h-px" style={{ background: EASY_BORDER }} />

              <div className="space-y-2.5">
                {tier.features.map((f) => (
                  <div key={f} className="flex items-start gap-2.5 text-[16px] font-medium" style={{ color: EASY_INK }}>
                    <Check className="mt-1 h-5 w-5 flex-shrink-0" style={{ color: EASY_GREEN }} />
                    <span>{f}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className="mt-5 flex h-14 w-full items-center justify-center rounded-[14px] border-none text-[18px] font-extrabold text-white"
                style={{ background: EASY_BERRY }}
              >
                اختر هذه الباقة ←
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function HomeEasyDesign() {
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

  const [cartOpen, setCartOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null)
  const [drawerQty, setDrawerQty] = useState(1)
  const [drawerIngredients, setDrawerIngredients] = useState<string[]>([])
  const [statusBanner, setStatusBanner] = useState<string | null>(null)

  const allCategories = useMemo<EasyCategory[]>(
    () => [
      { id: BEST_ID, label: "الأكثر طلبًا" },
      { id: CATERING_ID, label: "كاترينج المناسبات" },
      ...categories.filter((c: Category) => c.isVisible).map((c) => ({ id: c.id, label: c.label, dbCategories: c.dbCategories })),
    ],
    [categories]
  )

  const requestedCategory = searchParams.get("category")
  const selectedCategory = allCategories.find((c) => c.id === requestedCategory)?.id ?? BEST_ID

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
        router.push("/catering?design=easy")
        return
      }
      if (isCateringMode) {
        router.push(id === BEST_ID ? "/?design=easy" : `/?design=easy&category=${encodeURIComponent(id)}`)
        return
      }
      setSearchQuery("")
      updateMenuUrl(id, "")
    },
    [isCateringMode, router]
  )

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
  const activeCategory = allCategories.find((c) => c.id === selectedCategory)
  const baseGrid = useMemo(
    () =>
      isBestCategory
        ? featuredItems
        : menuItems.filter((item) => (activeCategory?.dbCategories || []).includes(item.category)),
    [isBestCategory, featuredItems, menuItems, activeCategory]
  )
  const gridItems = isSearching ? searchResults : baseGrid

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

  const flashNotice = useCallback((msg: string) => {
    setStatusBanner(msg)
    window.setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 2500)
  }, [])

  const openProduct = useCallback(
    (item: MenuItem) => {
      if (isTraySizeVariantItem(item)) {
        rememberMenuPosition()
        router.push(`/product/${item.id}?design=easy`)
        return
      }
      setSelectedProduct(item)
      setDrawerQty(1)
      const firstOption = item.ingredients?.[0]
      setDrawerIngredients(item.limit === 1 && firstOption && !getTrayAddonPrice(firstOption) ? [firstOption] : [])
      setDrawerOpen(true)
    },
    [router]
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
      flashNotice(`تمت إضافة «${item.name}» إلى السلة ✓`)
    },
    [addItem, flashNotice, openProduct]
  )

  const goCheckout = useCallback(() => {
    setCartOpen(false)
    rememberMenuPosition()
    router.push("/checkout?design=easy")
  }, [router])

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
    flashNotice(`تمت إضافة «${selectedProduct.name}» إلى السلة ✓`)
  }

  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)

  return (
    <div
      className="min-h-dvh motion-safe:animate-fade-in"
      dir="rtl"
      style={{ background: EASY_CANVAS, color: EASY_INK, fontFamily: EASY_FONT }}
    >
      {/* Clear Labeled Top Header — Zero cryptic icons */}
      <header
        className="sticky top-0 z-40 border-b-2 bg-white/95 backdrop-blur-md"
        style={{ borderColor: EASY_BORDER }}
      >
        <div className="mx-auto flex min-h-[64px] max-w-4xl items-center justify-between gap-3 px-4 py-2">
          <button
            type="button"
            onClick={() => {
              selectCategory(BEST_ID)
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            className="border-none bg-transparent p-0 text-start text-[22px] font-extrabold"
            style={{ color: EASY_INK }}
          >
            أمل سناك
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="فتح السلة"
            className="flex min-h-12 items-center gap-2 rounded-[14px] border-none px-4 text-[16px] font-extrabold transition-transform active:scale-95"
            style={
              totalItems > 0
                ? { background: EASY_GREEN, color: "#FFFFFF" }
                : { background: EASY_SURFACE, color: EASY_INK, border: `1.5px solid ${EASY_BORDER}` }
            }
          >
            <ShoppingBag className="h-5 w-5" aria-hidden="true" />
            <span>السلة</span>
            {totalItems > 0 ? (
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[14px] tabular-nums">
                {totalItems}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      {/* Large Reassuring Confirmation Banner */}
      {statusBanner ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 top-20 z-50 mx-auto max-w-md rounded-[16px] px-5 py-4 text-center text-[17px] font-extrabold text-white shadow-xl"
          style={{ background: EASY_GREEN }}
        >
          {statusBanner}
        </div>
      ) : null}

      <main className={cn("mx-auto max-w-4xl", totalItems > 0 ? "pb-[calc(6.5rem+env(safe-area-inset-bottom))]" : "pb-10")}>
        {error ? (
          <div className="mx-4 mt-4 rounded-[16px] p-4 text-[16px] font-bold text-white" style={{ background: EASY_BERRY }}>
            {error}
          </div>
        ) : null}

        {/* Clear Welcoming Title + Easy Search Box */}
        <div className="px-4 pb-4 pt-5 text-start">
          <h1 className="m-0 text-[28px] font-extrabold leading-tight" style={{ color: EASY_INK }}>
            {isCateringMode ? "باقات كاترينج المناسبات" : "اطلب بكل سهولة"}
          </h1>
          <p className="mt-1.5 text-[16px] font-medium" style={{ color: EASY_MUTED }}>
            {isCateringMode
              ? "اختر الباقة المناسبة وسنجهزها لك بالكامل."
              : "اختر القسم بالأسفل، ثم اضغط «أضف إلى السلة»."}
          </p>

          {!isCateringMode ? (
            <div
              className="mt-4 flex h-14 items-center gap-2.5 rounded-[16px] bg-white px-4 focus-within:ring-2 focus-within:ring-[#A82B52]"
              style={{ border: `1.5px solid ${EASY_BORDER}` }}
            >
              <Search className="h-5 w-5 flex-shrink-0" style={{ color: EASY_MUTED }} aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                aria-label="البحث في القائمة"
                placeholder="اكتب اسم الصنف للبحث..."
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-[18px] font-medium outline-none placeholder:text-[#6B6566]"
                style={{ color: EASY_INK }}
              />
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  className="flex min-h-11 items-center rounded-[10px] border-none px-3 text-[15px] font-extrabold"
                  style={{ background: EASY_SURFACE, color: EASY_INK }}
                >
                  مسح
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* All Categories Visible Together in Big 2-Column Grid (NO hidden horizontal swiping!) */}
        {!isSearching ? (
          <section className="px-4 pb-5">
            <h2 className="mb-2.5 text-start text-[16px] font-extrabold" style={{ color: EASY_MUTED }}>
              الأقسام:
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {allCategories.map((cat) => {
                const isCatering = cat.id === CATERING_ID
                const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    aria-label={cat.label}
                    aria-pressed={isActive}
                    className="flex min-h-14 items-center justify-between gap-2 rounded-[14px] px-4 py-2.5 text-start text-[16px] font-extrabold transition-colors"
                    style={
                      isActive
                        ? { background: EASY_BERRY, color: "#FFFFFF", border: `2px solid ${EASY_BERRY}` }
                        : { background: EASY_CARD, color: EASY_INK, border: `1.5px solid ${EASY_BORDER}` }
                    }
                  >
                    <span className="leading-snug">{cat.label}</span>
                    {isActive ? <Check className="h-5 w-5 flex-shrink-0" strokeWidth={2.5} aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>
          </section>
        ) : null}

        {/* Content Area */}
        {isCateringMode ? (
          <EasyCateringSection
            onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}&design=easy`)}
            photos={cateringPhotosConfig.photos}
          />
        ) : (
          <section className="px-4">
            <div className="mb-3.5 flex items-baseline justify-between">
              <h2 className="m-0 text-[22px] font-extrabold" style={{ color: EASY_INK }}>
                {isSearching ? `نتائج البحث (${gridItems.length})` : activeCategory?.label}
              </h2>
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  className="min-h-11 border-none bg-transparent px-2 text-[16px] font-extrabold underline"
                  style={{ color: EASY_BERRY }}
                >
                  عرض الكل
                </button>
              ) : null}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-[320px] rounded-[22px] motion-safe:animate-pulse" style={{ background: EASY_SURFACE }} />
                ))}
              </div>
            ) : gridItems.length === 0 ? (
              <div
                className="rounded-[20px] bg-white px-6 py-12 text-center text-[18px] font-bold"
                style={{ border: `1.5px solid ${EASY_BORDER}`, color: EASY_MUTED }}
              >
                {isSearching ? "لم نجد صنفًا بهذا الاسم، جرّب كلمة أخرى" : "لا توجد أصناف في هذا القسم حاليًا"}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {gridItems.map((item, idx) => {
                  const simpleCartEntry = cartItems.find(
                    (ci) => ci.id === item.id && (!ci.selectedIngredients || ci.selectedIngredients.length === 0)
                  )
                  return (
                    <EasyProductCard
                      key={item.id}
                      item={item}
                      simpleCartEntry={simpleCartEntry}
                      onOpen={openProduct}
                      onQuickAdd={quickAdd}
                      onUpdateQty={updateQuantity}
                      onRemove={removeItem}
                      priority={idx === 0}
                    />
                  )
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Impossible-to-Miss Bottom Order Bar (only when items are in cart) */}
      {totalItems > 0 && !drawerOpen && !cartOpen ? (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t-2 bg-white px-4 pt-3 shadow-[0_-10px_28px_rgba(0,0,0,0.12)]"
          style={{
            borderColor: EASY_BORDER,
            paddingBottom: "max(0.9rem, env(safe-area-inset-bottom))",
          }}
        >
          <div className="mx-auto flex max-w-4xl items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex h-14 flex-shrink-0 items-center justify-center rounded-[14px] bg-white px-4 text-[16px] font-extrabold"
              style={{ border: `2px solid ${EASY_INK}`, color: EASY_INK }}
            >
              مراجعة السلة
            </button>
            <button
              type="button"
              onClick={goCheckout}
              className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-[14px] border-none px-4 text-[18px] font-extrabold text-white"
              style={{ background: EASY_GREEN }}
            >
              <span>إتمام الطلب</span>
              <span aria-hidden="true">·</span>
              <PriceWithRiyalLogo value={totalPrice} />
            </button>
          </div>
        </div>
      ) : null}

      {/* Senior-Friendly Product Option Sheet */}
      {drawerOpen && selectedProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl" style={{ fontFamily: EASY_FONT }}>
          <div onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-black/55" />
          <div
            ref={drawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="easy-product-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, drawerDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[540px] flex-col overflow-hidden rounded-t-[24px] outline-none"
            style={{ background: EASY_CANVAS }}
          >
            <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b-2 bg-white px-5 py-3.5" style={{ borderColor: EASY_BORDER }}>
              <h2 id="easy-product-title" className="m-0 truncate text-[20px] font-extrabold" style={{ color: EASY_INK }}>
                {selectedProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex min-h-12 flex-shrink-0 items-center gap-1 rounded-[12px] border px-3.5 text-[15px] font-extrabold"
                style={{ background: EASY_SURFACE, borderColor: EASY_BORDER, color: EASY_INK }}
              >
                <span>إغلاق</span>
                <span aria-hidden="true">✕</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[18px]">
                <EasyPhoto src={selectedProduct.image} alt={selectedProduct.name} className="absolute inset-0" sizes="500px" />
              </div>

              <p aria-live="polite" className="mt-4 text-start text-[26px] font-extrabold" style={{ color: EASY_BERRY }}>
                <PriceWithRiyalLogo value={drawerUnitPrice} />
              </p>

              {selectedProduct.description ? (
                <p className="mt-2 text-start text-[16px] font-medium leading-relaxed" style={{ color: EASY_MUTED }}>
                  {selectedProduct.description}
                </p>
              ) : null}

              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-5 grid gap-3 border-none p-0">
                  <legend className="mb-3 p-0 text-[18px] font-extrabold" style={{ color: EASY_INK }}>
                    اختر الإضافة أو الحجم:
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
                        className="flex min-h-[66px] w-full items-center justify-between gap-3 rounded-[14px] px-4 py-3.5 text-start text-[17px] font-bold"
                        style={{
                          background: isSelected ? EASY_BLUSH : EASY_CARD,
                          border: isSelected ? `2.5px solid ${EASY_BERRY}` : `1.5px solid ${EASY_BORDER}`,
                          color: EASY_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1">{surcharge ? "مع الصينية" : option.label}</span>
                        <span className="flex shrink-0 items-center gap-2.5">
                          {surcharge ? (
                            <span dir="ltr" className="inline-flex items-center gap-1 text-[16px] font-extrabold tabular-nums">
                              + <PriceWithRiyalLogo value={surcharge} />
                            </span>
                          ) : drawerHasSingleVariant ? (
                            <PriceWithRiyalLogo value={option.price} className="text-[16px] font-extrabold" />
                          ) : null}
                          <span
                            aria-hidden="true"
                            className="flex h-7 w-7 items-center justify-center rounded-full text-[14px] font-black"
                            style={
                              isSelected
                                ? { background: EASY_BERRY, color: "#FFFFFF" }
                                : { border: `2px solid ${EASY_BORDER}`, color: "transparent" }
                            }
                          >
                            ✓
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}
            </div>

            <div className="flex flex-shrink-0 flex-col gap-3 border-t-2 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4" style={{ borderColor: EASY_BORDER }}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[17px] font-extrabold" style={{ color: EASY_INK }}>الكمية:</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setDrawerQty((q) => q + 1)}
                    aria-label="زيادة"
                    className="flex h-14 w-14 items-center justify-center rounded-[14px] border-none text-white"
                    style={{ background: EASY_BERRY }}
                  >
                    <Plus className="h-6 w-6" strokeWidth={2.5} />
                  </button>
                  <span className="min-w-[32px] text-center text-[22px] font-extrabold tabular-nums">{drawerQty}</span>
                  <button
                    type="button"
                    onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
                    aria-label="تقليل"
                    className="flex h-14 w-14 items-center justify-center rounded-[14px] border-2 bg-white"
                    style={{ borderColor: EASY_INK, color: EASY_INK }}
                  >
                    <Minus className="h-6 w-6" strokeWidth={2.5} />
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={drawerOutOfStock}
                onClick={addFromDrawer}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[18px] font-extrabold text-white disabled:opacity-45"
                style={{ background: drawerOutOfStock ? EASY_MUTED : EASY_GREEN }}
              >
                {drawerOutOfStock ? (
                  "غير متوفر حاليًا"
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

      {/* Senior-Friendly Large Clear Bag Sheet */}
      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl" style={{ fontFamily: EASY_FONT }}>
          <div onClick={() => setCartOpen(false)} className="absolute inset-0 bg-black/55" />
          <div
            ref={cartDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="easy-bag-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, cartDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] max-w-[540px] flex-col overflow-hidden rounded-t-[24px] outline-none"
            style={{ background: EASY_CANVAS }}
          >
            <div className="flex flex-shrink-0 items-center justify-between gap-3 border-b-2 bg-white px-5 py-3.5" style={{ borderColor: EASY_BORDER }}>
              <h2 id="easy-bag-title" className="m-0 text-[21px] font-extrabold" style={{ color: EASY_INK }}>
                سلتك ({totalItems})
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="flex min-h-12 items-center gap-1 rounded-[12px] border px-3.5 text-[15px] font-extrabold"
                style={{ background: EASY_SURFACE, borderColor: EASY_BORDER, color: EASY_INK }}
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                <span>رجوع</span>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
              {cartItems.length > 0 ? (
                <div className="space-y-3">
                  {cartItems.map((ci) => (
                    <div
                      key={ci.cartKey}
                      className="rounded-[18px] bg-white p-4"
                      style={{ border: `1.5px solid ${EASY_BORDER}` }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 text-start">
                          <p className="m-0 text-[18px] font-extrabold" style={{ color: EASY_INK }}>{ci.name}</p>
                          {ci.selectedIngredients?.length ? (
                            <p className="mt-1 text-[14px] font-medium leading-relaxed" style={{ color: EASY_MUTED }}>
                              {ci.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-[19px] font-extrabold" style={{ color: EASY_BERRY }}>
                          <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 pt-2" style={{ borderTop: `1px solid ${EASY_SURFACE}` }}>
                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                            aria-label="زيادة الكمية"
                            className="flex h-12 w-12 items-center justify-center rounded-[12px] border-none text-white"
                            style={{ background: EASY_BERRY }}
                          >
                            <Plus className="h-5 w-5" strokeWidth={2.5} />
                          </button>
                          <span className="min-w-[28px] text-center text-[19px] font-extrabold tabular-nums">{ci.quantity}</span>
                          <button
                            type="button"
                            onClick={() => (ci.quantity === 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1))}
                            aria-label={ci.quantity === 1 ? "حذف العنصر" : "تقليل الكمية"}
                            className="flex h-12 w-12 items-center justify-center rounded-[12px] border-2 bg-white"
                            style={{ borderColor: EASY_INK, color: EASY_INK }}
                          >
                            <Minus className="h-5 w-5" strokeWidth={2.5} />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(ci.cartKey)}
                          className="flex min-h-12 items-center gap-1.5 rounded-[12px] border bg-white px-3.5 text-[14px] font-extrabold"
                          style={{ borderColor: EASY_BORDER, color: EASY_BERRY }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-16 text-center">
                  <p className="m-0 text-[20px] font-extrabold" style={{ color: EASY_INK }}>سلتك فارغة حاليًا</p>
                  <p className="mt-2 text-[16px]" style={{ color: EASY_MUTED }}>اختر أصنافك من القائمة واضغط «أضف إلى السلة»</p>
                </div>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div className="flex-shrink-0 border-t-2 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4" style={{ borderColor: EASY_BORDER }}>
                <div className="mb-3.5 flex items-center justify-between">
                  <span className="text-[19px] font-extrabold" style={{ color: EASY_INK }}>المجموع</span>
                  <span className="text-[24px] font-extrabold" style={{ color: EASY_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={goCheckout}
                  className="flex h-14 w-full items-center justify-center rounded-[14px] border-none text-[18px] font-extrabold text-white"
                  style={{ background: EASY_GREEN }}
                >
                  إتمام الطلب ←
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

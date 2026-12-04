"use client"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import { useRouter, usePathname } from "next/navigation"
import {
  Check,
  ImageIcon,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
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

// Minimal Button-First Warm Amal Palette (Locked 60-30-10)
const FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'
const CANVAS = "#FAF8F5"
const SURFACE = "#FFFFFF"
const SAND = "#F2EDE4"
const LINE = "#E5DFD6"
const INK = "#1A1718"
const MUTED = "#6B6566"
const BERRY = "#C23862"
const BLUSH = "#FDF1F4"
const GREEN = "#2E6F52"
const GREEN_SOFT = "#EEF6F2"

const BEST_ID = "editorial_best"
const CATERING_ID = "editorial_catering"

type TapCategory = { id: string; label: string; dbCategories?: string[] }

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

    const frame = window.requestAnimationFrame(() => {
      const container = containerRef.current
      if (!container) return
      const target = container.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      ;(target ?? container).focus()
    })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
      }
    }

    document.addEventListener("keydown", onKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.style.touchAction = previousTouchAction
      const focusTarget = returnFocusRef.current
      if (focusTarget?.isConnected) {
        window.requestAnimationFrame(() => focusTarget.focus())
      }
    }
  }, [open, setOpen])

  return containerRef
}

function getEffectiveItemLimit(item: MenuItem): number {
  const options = item.ingredients || []
  if (options.length === 0) return 0
  if (typeof item.limit === "number" && item.limit > 0) return item.limit
  return options.length
}

function isQuickAddItem(item: MenuItem): boolean {
  if (item.inStock === false) return false
  if (isTraySizeVariantItem(item)) return false
  if ((item.ingredients || []).length > 0) return false
  return true
}

const TapProductCard = memo(function TapProductCard({
  item,
  inCartQty,
  onOpen,
  onQuickAdd,
  onDecrement,
  priority = false,
}: {
  item: MenuItem
  inCartQty: number
  onOpen: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem) => void
  onDecrement: (item: MenuItem) => void
  priority?: boolean
}) {
  const outOfStock = item.inStock === false
  const quickAdd = isQuickAddItem(item)
  const canStepDirect = quickAdd && inCartQty > 0

  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-[22px] bg-white transition-all",
        outOfStock && "opacity-55"
      )}
      style={{
        border: inCartQty > 0 ? `2px solid ${BERRY}` : `1px solid ${LINE}`,
        boxShadow: "0 4px 16px -10px rgba(26,23,24,0.12)",
      }}
    >
      <button
        type="button"
        onClick={() => onOpen(item)}
        className="group relative aspect-square w-full overflow-hidden border-none p-0 text-start"
        style={{ background: SAND }}
        aria-label={item.name}
      >
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(min-width: 768px) 220px, 46vw"
            quality={80}
            priority={priority}
            className="object-cover transition-transform duration-300 group-active:scale-[0.98]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
            <ImageIcon className="h-8 w-8 opacity-40" />
          </div>
        )}

        {inCartQty > 0 ? (
          <span
            className="absolute end-2.5 top-2.5 flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[13px] font-extrabold tabular-nums text-white shadow-sm"
            style={{ background: BERRY }}
          >
            {inCartQty}
          </span>
        ) : null}

        {outOfStock ? (
          <span className="absolute inset-x-0 bottom-0 bg-[#1A1718]/80 py-1.5 text-center text-[12px] font-bold text-white">
            غير متوفر
          </span>
        ) : null}
      </button>

      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="border-none bg-transparent p-0 text-start"
        >
          <h3 className="m-0 line-clamp-2 min-h-[2.45rem] text-[14.5px] font-bold leading-snug" style={{ color: INK }}>
            {item.name}
          </h3>
          <div className="mt-1 text-[16px] font-extrabold" style={{ color: INK }}>
            <PriceWithRiyalLogo value={item.price} />
          </div>
        </button>

        {outOfStock ? (
          <button
            type="button"
            disabled
            className="flex h-11 w-full items-center justify-center rounded-[12px] border-none text-[13.5px] font-bold"
            style={{ background: SAND, color: MUTED }}
          >
            غير متوفر
          </button>
        ) : canStepDirect ? (
          <div
            className="flex h-11 w-full items-center justify-between rounded-[12px] p-1"
            style={{ background: BLUSH, border: `1.5px solid ${BERRY}` }}
          >
            <button
              type="button"
              onClick={() => onQuickAdd(item)}
              aria-label="زيادة"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border-none text-white"
              style={{ background: BERRY }}
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} />
            </button>
            <span className="text-[15px] font-extrabold tabular-nums" style={{ color: BERRY }}>
              {inCartQty}
            </span>
            <button
              type="button"
              onClick={() => onDecrement(item)}
              aria-label="إنقاص"
              className="flex h-9 w-9 items-center justify-center rounded-[10px] border-none bg-white"
              style={{ color: BERRY }}
            >
              <Minus className="h-4 w-4" strokeWidth={2.5} />
            </button>
          </div>
        ) : quickAdd ? (
          <button
            type="button"
            onClick={() => onQuickAdd(item)}
            aria-label={`إضافة ${item.name}`}
            className="flex h-11 w-full items-center justify-center gap-1.5 rounded-[12px] border-none text-[14px] font-bold text-white active:opacity-90"
            style={{ background: BERRY }}
          >
            <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            <span>إضافة</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(item)}
            aria-label={`اختيار ${item.name}`}
            className="flex h-11 w-full items-center justify-center rounded-[12px] border-none text-[14px] font-bold text-white active:opacity-90"
            style={{ background: INK }}
          >
            اختيار
          </button>
        )}
      </div>
    </article>
  )
})

function TapProductSheet({
  item,
  onClose,
  onAdded,
}: {
  item: MenuItem | null
  onClose: () => void
  onAdded: () => void
}) {
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [selectedOptions, setSelectedOptions] = useState<string[]>([])
  const sheetRef = useDialogA11y(Boolean(item), (open) => {
    if (!open) onClose()
  })

  if (!item) return null

  const options = item.ingredients || []
  const effectiveLimit = getEffectiveItemLimit(item)
  const isSingleChoice = effectiveLimit === 1 && options.length > 0
  const parsedOptions = options.map((raw) => ({ raw, parsed: parseVariantOption(raw, item.price) }))
  const hasVariantPrices = isSingleChoice && parsedOptions.some((o) => o.raw.includes("::"))

  const selectedSingle = isSingleChoice ? parsedOptions.find((o) => selectedOptions.includes(o.parsed.label)) : undefined
  const addonTotal = !hasVariantPrices ? getSelectedTrayAddonTotal(options, selectedOptions) : 0
  const unitPrice = hasVariantPrices && selectedSingle ? selectedSingle.parsed.price : item.price + addonTotal
  const lineTotal = unitPrice * quantity
  const outOfStock = item.inStock === false

  const toggleOption = (label: string) => {
    if (isSingleChoice) {
      setSelectedOptions([label])
      return
    }
    setSelectedOptions((prev) => {
      if (prev.includes(label)) return prev.filter((entry) => entry !== label)
      if (effectiveLimit > 0 && prev.length >= effectiveLimit) return prev
      return [...prev, label]
    })
  }

  const handleAdd = () => {
    if (outOfStock) return
    const finalSelections = isSingleChoice && selectedOptions.length === 0 && parsedOptions[0]
      ? [parsedOptions[0].parsed.label]
      : selectedOptions
    const finalPrice =
      hasVariantPrices && finalSelections[0]
        ? (parsedOptions.find((o) => o.parsed.label === finalSelections[0])?.parsed.price ?? unitPrice)
        : unitPrice
    addItem({ ...item, price: finalPrice }, quantity, finalSelections)
    onAdded()
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 backdrop-blur-[2px] md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        tabIndex={-1}
        dir="rtl"
        onKeyDown={(e) => trapFocusOnTab(e, sheetRef.current)}
        onClick={(e: MouseEvent) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[26px] md:rounded-[26px]"
        style={{ background: CANVAS, fontFamily: FONT_STACK, color: INK }}
      >
        <div className="relative aspect-[16/10] w-full flex-shrink-0" style={{ background: SAND }}>
          {item.image ? (
            <Image src={item.image} alt={item.name} fill sizes="460px" quality={84} className="object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
              <ImageIcon className="h-10 w-10 opacity-40" />
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute end-3 top-3 flex h-11 w-11 items-center justify-center rounded-full border-none bg-white/95 shadow-md"
            style={{ color: INK }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="m-0 text-[20px] font-bold leading-snug" style={{ color: INK }}>
              {item.name}
            </h2>
            <span className="flex-shrink-0 text-[19px] font-extrabold" style={{ color: BERRY }}>
              <PriceWithRiyalLogo value={unitPrice} />
            </span>
          </div>

          {parsedOptions.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {parsedOptions.map(({ raw, parsed }) => {
                const selected = selectedOptions.includes(parsed.label)
                const addonPrice = !hasVariantPrices ? getTrayAddonPrice(parsed.label) : 0
                return (
                  <button
                    key={raw}
                    type="button"
                    onClick={() => toggleOption(parsed.label)}
                    aria-pressed={selected}
                    className="flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[16px] px-3 py-2.5 text-center transition-all"
                    style={{
                      background: selected ? BLUSH : SURFACE,
                      border: selected ? `2px solid ${BERRY}` : `1px solid ${LINE}`,
                      color: selected ? BERRY : INK,
                    }}
                  >
                    <span className="text-[14px] font-bold leading-snug">{parsed.label}</span>
                    {hasVariantPrices ? (
                      <span className="text-[13px] font-extrabold">
                        <PriceWithRiyalLogo value={parsed.price} />
                      </span>
                    ) : addonPrice > 0 ? (
                      <span className="text-[12.5px] font-bold" style={{ color: BERRY }}>
                        +{addonPrice} ﷼
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ) : null}
        </div>

        <div
          className="flex flex-shrink-0 items-center gap-2.5 border-t bg-white px-4 pt-3"
          style={{ borderColor: LINE, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
        >
          <div className="flex h-12 flex-shrink-0 items-center gap-1 rounded-[14px] px-1" style={{ background: SAND }}>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="زيادة"
              className="flex h-10 w-10 items-center justify-center rounded-[10px] border-none bg-white"
              style={{ color: INK }}
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
            </button>
            <span className="min-w-7 text-center text-[16px] font-extrabold tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="إنقاص"
              className="flex h-10 w-10 items-center justify-center rounded-[10px] border-none bg-white"
              style={{ color: INK }}
            >
              <Minus className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={outOfStock}
            className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-[14px] border-none text-[16px] font-bold text-white disabled:opacity-45"
            style={{ background: BERRY }}
          >
            <span>أضف</span>
            <span aria-hidden="true">·</span>
            <PriceWithRiyalLogo value={lineTotal} />
          </button>
        </div>
      </div>
    </div>
  )
}

function TapBagSheet({
  open,
  onClose,
  onCheckout,
}: {
  open: boolean
  onClose: () => void
  onCheckout: () => void
}) {
  const { items, totalPrice, updateQuantity, removeItem } = useCart()
  const sheetRef = useDialogA11y(open, (next) => {
    if (!next) onClose()
  })

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[210] flex items-end justify-center bg-black/50 backdrop-blur-[2px] md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="السلة"
        tabIndex={-1}
        dir="rtl"
        onKeyDown={(e) => trapFocusOnTab(e, sheetRef.current)}
        onClick={(e: MouseEvent) => e.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[26px] md:rounded-[26px]"
        style={{ background: CANVAS, fontFamily: FONT_STACK, color: INK }}
      >
        <div
          className="flex flex-shrink-0 items-center justify-between border-b bg-white px-5 py-3.5"
          style={{ borderColor: LINE }}
        >
          <h2 className="m-0 text-[19px] font-bold">السلة</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-11 w-11 items-center justify-center rounded-full border-none"
            style={{ background: SAND, color: INK }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
              <ShoppingBag className="h-10 w-10 opacity-30" style={{ color: MUTED }} />
              <p className="m-0 text-[16px] font-bold" style={{ color: MUTED }}>
                السلة فارغة
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((cartItem: CartItem) => (
                <div
                  key={cartItem.cartKey}
                  className="flex items-center gap-3 rounded-[18px] bg-white p-3"
                  style={{ border: `1px solid ${LINE}` }}
                >
                  <div
                    className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-[12px]"
                    style={{ background: SAND }}
                  >
                    {cartItem.image ? (
                      <Image src={cartItem.image} alt={cartItem.name} fill sizes="64px" className="object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
                        <ImageIcon className="h-5 w-5 opacity-40" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 text-start">
                    <p className="m-0 truncate text-[15px] font-bold">{cartItem.name}</p>
                    <p className="m-0 mt-0.5 text-[15px] font-extrabold" style={{ color: BERRY }}>
                      <PriceWithRiyalLogo value={cartItem.price * cartItem.quantity} />
                    </p>
                  </div>

                  <div className="flex flex-shrink-0 items-center gap-1 rounded-[12px] p-1" style={{ background: SAND }}>
                    <button
                      type="button"
                      onClick={() => updateQuantity(cartItem.cartKey, cartItem.quantity + 1)}
                      aria-label="زيادة"
                      className="flex h-9 w-9 items-center justify-center rounded-[10px] border-none bg-white"
                      style={{ color: INK }}
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.3} />
                    </button>
                    <span className="min-w-6 text-center text-[15px] font-extrabold tabular-nums">
                      {cartItem.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        cartItem.quantity <= 1
                          ? removeItem(cartItem.cartKey)
                          : updateQuantity(cartItem.cartKey, cartItem.quantity - 1)
                      }
                      aria-label={cartItem.quantity <= 1 ? "حذف" : "إنقاص"}
                      className="flex h-9 w-9 items-center justify-center rounded-[10px] border-none bg-white"
                      style={{ color: cartItem.quantity <= 1 ? BERRY : INK }}
                    >
                      {cartItem.quantity <= 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" strokeWidth={2.3} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 ? (
          <div
            className="flex-shrink-0 border-t bg-white px-4 pt-3"
            style={{ borderColor: LINE, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
          >
            <button
              type="button"
              onClick={onCheckout}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[17px] font-bold text-white"
              style={{ background: GREEN }}
            >
              <span>إتمام الطلب</span>
              <span aria-hidden="true">·</span>
              <PriceWithRiyalLogo value={totalPrice} />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function HomeEasyDesign() {
  const router = useRouter()
  const pathname = usePathname()
  const { menuItems, isLoading: menuLoading } = useMenu()
  const { categories: dbCategories } = useCategories()
  const { orderIds: bestSellerOrder } = useBestSellersConfig()
  const { config: cateringPhotosConfig } = useCateringPhotosConfig()
  const { items: cartItems, totalItems, totalPrice, addItem, updateQuantity, removeItem } = useCart()

  const isCateringRoute = pathname === "/catering"
  const [activeCategory, setActiveCategory] = useState<string>(isCateringRoute ? CATERING_ID : BEST_ID)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    setActiveCategory(isCateringRoute ? CATERING_ID : BEST_ID)
  }, [isCateringRoute])

  useEffect(() => {
    restoreMenuPosition()
  }, [])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 1400)
  }, [])

  const bestSellers = useMemo(
    () => getBestSellerCandidates(menuItems, bestSellerOrder),
    [menuItems, bestSellerOrder]
  )

  const categories = useMemo<TapCategory[]>(() => {
    const dynamicCats: TapCategory[] = dbCategories.map((cat: Category) => ({
      id: cat.id,
      label: cat.label,
      dbCategories: [cat.id],
    }))
    return [
      { id: BEST_ID, label: "الأكثر طلبًا" },
      ...dynamicCats,
      { id: CATERING_ID, label: "كاترينج المناسبات" },
    ]
  }, [dbCategories])

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of cartItems) {
      map.set(entry.id, (map.get(entry.id) ?? 0) + entry.quantity)
    }
    return map
  }, [cartItems])

  const displayedItems = useMemo(() => {
    const trimmed = searchQuery.trim()
    if (trimmed) return smartFilterMenuItems(menuItems, trimmed)
    if (activeCategory === BEST_ID) return bestSellers
    if (activeCategory === CATERING_ID) return []
    const cat = categories.find((c) => c.id === activeCategory)
    if (!cat?.dbCategories) return menuItems
    return menuItems.filter((item) => cat.dbCategories?.includes(item.category))
  }, [activeCategory, bestSellers, categories, menuItems, searchQuery])

  const handleOpenItem = useCallback(
    (item: MenuItem) => {
      if (isTraySizeVariantItem(item)) {
        rememberMenuPosition()
        router.push(`/product/${item.id}?design=easy`)
        return
      }
      setSelectedItem(item)
    },
    [router]
  )

  const handleQuickAdd = useCallback(
    (item: MenuItem) => {
      addItem(item, 1, [])
      showToast(`تمت الإضافة ✓`)
    },
    [addItem, showToast]
  )

  const handleDecrement = useCallback(
    (item: MenuItem) => {
      const existing = cartItems.find((entry) => entry.id === item.id && (entry.selectedIngredients?.length ?? 0) === 0)
      if (!existing) return
      if (existing.quantity <= 1) {
        removeItem(existing.cartKey)
      } else {
        updateQuantity(existing.cartKey, existing.quantity - 1)
      }
    },
    [cartItems, removeItem, updateQuantity]
  )

  const handleGoCheckout = useCallback(() => {
    setBagOpen(false)
    rememberMenuPosition()
    router.push("/checkout?design=easy")
  }, [router])

  const showCateringView = !searchQuery.trim() && activeCategory === CATERING_ID

  return (
    <div
      dir="rtl"
      className="min-h-dvh pb-[calc(6.5rem+env(safe-area-inset-bottom))]"
      style={{ background: CANVAS, color: INK, fontFamily: FONT_STACK }}
    >
      {/* Minimal Sticky Top Bar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-xl"
        style={{ background: "rgba(250,248,245,0.95)", borderColor: LINE }}
      >
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => {
              setSearchQuery("")
              setActiveCategory(BEST_ID)
            }}
            className="border-none bg-transparent p-0 text-[20px] font-bold"
            style={{ color: INK }}
          >
            أمل سناك
          </button>

          <button
            type="button"
            onClick={() => setBagOpen(true)}
            className="flex h-11 items-center gap-2 rounded-full border-none px-4 text-[14.5px] font-bold"
            style={{
              background: totalItems > 0 ? BERRY : SURFACE,
              color: totalItems > 0 ? "#FFFFFF" : INK,
              border: totalItems > 0 ? "none" : `1px solid ${LINE}`,
            }}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>السلة</span>
            {totalItems > 0 ? (
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[13px] font-extrabold tabular-nums">
                {totalItems}
              </span>
            ) : null}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-4">
        {/* Clean 1-Line Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: MUTED }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث..."
            aria-label="البحث في القائمة"
            className="h-12 w-full rounded-[14px] bg-white pe-10 ps-10 text-base font-medium outline-none"
            style={{ border: `1px solid ${LINE}`, color: INK }}
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="مسح البحث"
              className="absolute end-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: MUTED }}
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {/* Visual Category Buttons — Zero Extra Labels */}
        {!searchQuery.trim() ? (
          <nav aria-label="أقسام القائمة" className="mt-3.5 flex flex-wrap gap-2">
            {categories.map((cat) => {
              const active = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-label={cat.label}
                  aria-pressed={active}
                  onClick={() => setActiveCategory(cat.id)}
                  className="flex min-h-11 items-center gap-1.5 rounded-[14px] px-4 py-2 text-[14px] font-bold transition-all"
                  style={{
                    background: active ? BLUSH : SURFACE,
                    border: active ? `1.5px solid ${BERRY}` : `1px solid ${LINE}`,
                    color: active ? BERRY : INK,
                  }}
                >
                  {active ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> : null}
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </nav>
        ) : null}

        {/* Content: Catering Cards or 2-Column Tactile Menu Grid */}
        {showCateringView ? (
          <section className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CATERING_TIERS.map((tier, tierIdx) => {
              const photo = cateringPhotosConfig.photos[tierIdx] ?? cateringPhotosConfig.photos[0]
              const guestsText = tier.guestLabel ? `${tier.guestLabel} ضيف` : `${tier.guestMin}–${tier.guestMax} ضيف`
              return (
                <article
                  key={tier.id}
                  className="flex flex-col overflow-hidden rounded-[22px] bg-white"
                  style={{ border: `1px solid ${LINE}` }}
                >
                  <div className="relative aspect-[16/10] w-full" style={{ background: SAND }}>
                    {photo ? (
                      <Image src={photo} alt={tier.label} fill sizes="(min-width: 640px) 340px, 92vw" className="object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
                        <ImageIcon className="h-8 w-8 opacity-40" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="m-0 text-[18px] font-bold">{tier.label}</h3>
                        <span className="text-[18px] font-extrabold" style={{ color: BERRY }}>
                          <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: SAND, color: INK }}>
                          {guestsText}
                        </span>
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: SAND, color: INK }}>
                          {tier.mainDishCount} سخانات
                        </span>
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: GREEN_SOFT, color: GREEN }}>
                          توصيل مجاني
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => router.push(`/catering/build?tier=${tier.id}&design=easy`)}
                      className="flex h-12 w-full items-center justify-center rounded-[14px] border-none text-[15px] font-bold text-white"
                      style={{ background: BERRY }}
                    >
                      اختيار الباقة
                    </button>
                  </div>
                </article>
              )
            })}
          </section>
        ) : menuLoading && menuItems.length === 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-64 animate-pulse rounded-[22px] bg-[#EFE9DF]" />
            ))}
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="mt-12 text-center">
            <p className="m-0 text-[16px] font-bold" style={{ color: MUTED }}>
              لا توجد نتائج
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 h-11 rounded-[12px] border-none px-5 text-[14px] font-bold text-white"
                style={{ background: INK }}
              >
                عرض الكل
              </button>
            ) : null}
          </div>
        ) : (
          <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {displayedItems.map((item, idx) => (
              <TapProductCard
                key={item.id}
                item={item}
                inCartQty={cartQtyById.get(item.id) ?? 0}
                onOpen={handleOpenItem}
                onQuickAdd={handleQuickAdd}
                onDecrement={handleDecrement}
                priority={idx < 4}
              />
            ))}
          </section>
        )}
      </main>

      {/* Compact Floating Checkout Pill (Only When Cart Has Items) */}
      {totalItems > 0 ? (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4"
          style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
        >
          <div
            className="pointer-events-auto flex w-full max-w-[440px] items-center gap-2 rounded-full bg-white/95 p-1.5 shadow-[0_14px_34px_-10px_rgba(26,23,24,0.28)] backdrop-blur-xl"
            style={{ border: `1px solid ${LINE}` }}
          >
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label="السلة"
              className="flex h-12 items-center gap-1.5 rounded-full border-none px-4 text-[14px] font-bold"
              style={{ background: SAND, color: INK }}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">{totalItems}</span>
            </button>

            <button
              type="button"
              onClick={handleGoCheckout}
              className="flex h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-full border-none px-4 text-[15.5px] font-bold text-white"
              style={{ background: GREEN }}
            >
              <span>إتمام الطلب</span>
              <span aria-hidden="true">·</span>
              <PriceWithRiyalLogo value={totalPrice} />
            </button>
          </div>
        </div>
      ) : null}

      {toastMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 z-[240] mx-auto max-w-[260px] rounded-full px-4 py-2.5 text-center text-[14px] font-bold text-white shadow-lg"
          style={{ background: INK, top: "max(4rem, env(safe-area-inset-top))" }}
        >
          {toastMessage}
        </div>
      ) : null}

      <TapProductSheet
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAdded={() => showToast("تمت الإضافة ✓")}
      />

      <TapBagSheet
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        onCheckout={handleGoCheckout}
      />
    </div>
  )
}

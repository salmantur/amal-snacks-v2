"use client"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import dynamic from "next/dynamic"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import {
  Check,
  Home,
  ImageIcon,
  LayoutGrid,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import { useCart, type MenuItem } from "@/components/cart-provider"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { useCategories, type Category } from "@/hooks/use-categories"
import { useCateringCardConfig } from "@/hooks/use-catering-card-config"
import { useCateringPhotosConfig } from "@/hooks/use-catering-photos-config"
import { useMenu } from "@/hooks/use-menu"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import { CATERING_TIERS } from "@/lib/catering"
import type { CateringCardColors } from "@/lib/catering-card-config"
import { trapFocusOnTab } from "@/lib/dialog-focus"
import { smartFilterMenuItems } from "@/lib/smart-search"
import { cn } from "@/lib/utils"
import { getSelectedTrayAddonTotal, getTrayAddonPrice } from "@/lib/tray-addons"
import { isTraySizeVariantItem, parseVariantOption } from "@/lib/tray-configurator"

/**
 * Scroll-locks the page, traps focus, closes on Escape, and restores focus to
 * the trigger on close — reused across the product, bag, and menu sheets.
 */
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

    const focusTimeout = window.setTimeout(() => {
      containerRef.current?.focus()
    }, 0)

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

export type HomePreviewVariant = "studio" | "soft" | "market" | "editorial"

// Apple × ASOS Design Tokens for Amal Snacks (WCAG AA verified)
const APPLE_CANVAS = "#FFFFFF"
const APPLE_SURFACE = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_BORDER = "#D2D2D7"
const AMAL_ACCENT = "#B84B2B" // 5.15:1 contrast with white
const AMAL_ACCENT_TINT = "#FDF4F1"
const AMAL_GREEN = "#1E6B45"
const AMAL_GREEN_TINT = "#ECF6F0"

const EDITORIAL_BEST_ID = "editorial_best"
const EDITORIAL_CATERING_ID = "editorial_catering"

const AUTO_DISMISS_MS = 4000
const EXIT_ANIMATION_MS = 180

type EditorialCategory = { id: string; label: string; dbCategories?: string[] }

function ProductThumb({
  src,
  alt,
  className,
  sizes = "240px",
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
        style={{ background: APPLE_SURFACE }}
      >
        <ImageIcon className="h-5 w-5" style={{ color: APPLE_BORDER }} aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className={cn("relative overflow-hidden rounded-[inherit]", className)} style={{ background: APPLE_SURFACE }}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  )
}

function CateringPhotoScroller({ photos }: { photos: (string | null)[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const root = scrollerRef.current
    if (!root) return

    const observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries.reduce<IntersectionObserverEntry | null>(
          (best, entry) => (entry.intersectionRatio > (best?.intersectionRatio ?? 0) ? entry : best),
          null
        )
        if (!mostVisible || mostVisible.intersectionRatio <= 0) return
        const index = cardRefs.current.findIndex((el) => el === mostVisible.target)
        if (index !== -1) setActiveIndex(index)
      },
      { root, threshold: [0.5, 0.75, 1] }
    )

    cardRefs.current.forEach((el) => el && observer.observe(el))
    return () => observer.disconnect()
  }, [photos.length])

  return (
    <div>
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1.5 touch-pan-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((url, i) => (
          <div
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el
            }}
            className="relative h-[256px] w-[204px] flex-shrink-0 snap-start overflow-hidden rounded-[22px]"
            style={{ background: APPLE_SURFACE }}
          >
            {url ? (
              <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="204px" className="object-cover" />
            ) : (
              <div
                className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-[22px] border border-dashed p-3 text-center"
                style={{ borderColor: APPLE_BORDER }}
              >
                <ImageIcon className="h-6 w-6" style={{ color: APPLE_MUTED }} />
                <span className="text-[11px]" style={{ color: APPLE_MUTED }}>
                  صورة حقيقية من إحدى مناسباتنا
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {photos.map((_, i) => (
          <span
            key={i}
            className="h-[5px] rounded-full transition-all"
            style={{
              width: i === activeIndex ? 18 : 5,
              background: i === activeIndex ? APPLE_INK : APPLE_BORDER,
            }}
          />
        ))}
      </div>
    </div>
  )
}

function EditorialCateringLanding({
  onSelectTier,
  cardColors,
  photos,
}: {
  onSelectTier: (tierId: string) => void
  cardColors: CateringCardColors
  photos: (string | null)[]
}) {
  return (
    <div className="mt-3 px-4 pb-8">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="m-0 text-[15px] font-extrabold" style={{ color: APPLE_INK }}>
          من مناسباتنا
        </h2>
        <span className="text-[12px] font-medium" style={{ color: APPLE_MUTED }}>
          صور حقيقية للضيافة
        </span>
      </div>
      <div className="-mx-4 mb-8">
        <CateringPhotoScroller photos={photos} />
      </div>

      <div className="mb-4 text-start">
        <h2 className="font-serif-text m-0 text-[22px] font-black" style={{ color: APPLE_INK }}>
          اختر باقتك
        </h2>
        <p className="mt-1 text-[13px]" style={{ color: APPLE_MUTED }}>
          باقات بأحجام مختلفة تناسب مناسبتك — اختر الباقة وخصص أطباقك
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {CATERING_TIERS.map((tier) => {
          const popular = tier.highlighted
          return (
            <div
              key={tier.id}
              className="relative flex flex-col rounded-[24px] p-5"
              style={{
                background: popular ? APPLE_INK : APPLE_SURFACE,
                border: popular ? `1.5px solid ${APPLE_INK}` : `1px solid ${APPLE_BORDER_SOFT}`,
                boxShadow: popular ? "0 18px 36px -22px rgba(0,0,0,0.45)" : "none",
              }}
            >
              {popular && (
                <span
                  className="mb-3 inline-flex w-fit items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold text-white"
                  style={{ background: AMAL_ACCENT }}
                >
                  الأكثر طلبًا
                </span>
              )}
              <h3
                className="font-serif-text m-0 text-[19px] font-black"
                style={{ color: popular ? "#FFFFFF" : APPLE_INK }}
              >
                {tier.label}
              </h3>
              <p
                className="mt-1 text-[12.5px] font-medium"
                style={{ color: popular ? "rgba(255,255,255,0.74)" : APPLE_MUTED }}
              >
                تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
              </p>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span
                  className="text-[26px] font-black"
                  style={{ color: popular ? "#FFFFFF" : APPLE_INK }}
                >
                  <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                </span>
              </div>
              <div
                className="my-4 h-px"
                style={{ background: popular ? "rgba(255,255,255,0.14)" : APPLE_BORDER_SOFT }}
              />
              <div className="flex flex-1 flex-col gap-2.5">
                {tier.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 text-[13px]"
                    style={{ color: popular ? "rgba(255,255,255,0.86)" : "#3A3A3C" }}
                  >
                    <Check
                      className="h-4 w-4 flex-shrink-0"
                      style={{ color: popular ? "#F5A087" : AMAL_ACCENT }}
                    />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className="mt-5 flex min-h-12 w-full items-center justify-center rounded-[12px] border-none text-[14px] font-extrabold text-white transition-transform active:scale-[0.98]"
                style={{ background: popular ? AMAL_ACCENT : cardColors.background_highlighted || APPLE_INK }}
              >
                اختر هذه الباقة
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * ASOS-inspired 2-column grid card:
 * Sharp edge-to-edge food photography + floating 44px quick-add circle +
 * bold tabular price first, crisp 2-line Arabic title underneath, and subtle
 * "خيارات متعددة" micro-tag (mirroring ASOS's "MORE COLOURS").
 */
const AsosProductCard = memo(function AsosProductCard({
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
    <div
      onClick={() => onOpen(item)}
      className="group cursor-pointer transition-transform duration-200 active:scale-[0.985]"
    >
      <div
        className="relative aspect-[4/4.3] overflow-hidden rounded-[14px]"
        style={{ background: APPLE_SURFACE }}
      >
        <ProductThumb
          src={item.image}
          alt={item.name}
          className={cn("absolute inset-0 transition-transform duration-300 group-hover:scale-[1.03]", isOutOfStock && "opacity-55")}
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 48vw"
        />

        {isOutOfStock ? (
          <span
            className="absolute start-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md"
            style={{ background: "rgba(29,29,31,0.78)" }}
          >
            نفذت الكمية
          </span>
        ) : null}

        <button
          type="button"
          disabled={isOutOfStock}
          onClick={(e) => onQuickAdd(item, e)}
          aria-label={`إضافة ${item.name}`}
          className="absolute bottom-2.5 end-2.5 flex h-11 w-11 items-center justify-center rounded-full border-none text-[18px] font-bold leading-none backdrop-blur-md transition-all active:scale-90 disabled:cursor-not-allowed disabled:opacity-45"
          style={{
            background: isFlashed ? APPLE_INK : "rgba(255,255,255,0.92)",
            color: isFlashed ? "#FFFFFF" : APPLE_INK,
            boxShadow: "0 4px 14px rgba(0,0,0,0.14)",
          }}
        >
          {isFlashed ? "✓" : "+"}
        </button>
      </div>

      <div className="pt-2.5 text-start">
        <p className="m-0 text-[15px] font-black leading-tight" style={{ color: APPLE_INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>
        <h3
          className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-[1.4]"
          style={{ color: "#3A3A3C" }}
        >
          {item.name}
        </h3>
        {hasOptions ? (
          <span className="mt-1 inline-block text-[11px] font-bold" style={{ color: APPLE_MUTED }}>
            خيارات متعددة
          </span>
        ) : null}
      </div>
    </div>
  )
})

/**
 * Apple Spotlight Feature Card (inspired by Apple's iPhone Duo & iPhone Essentials cards):
 * Calm #F5F5F7 rounded-[24px] surface, bold centered serif heading, crisp subtitle,
 * dual Apple pill CTAs ("اطلب الآن" + "التفاصيل"), and clean framed food photography.
 */
const AppleSpotlightCard = memo(function AppleSpotlightCard({
  item,
  isFlashed,
  onOpen,
  onQuickAdd,
  priority = false,
}: {
  item: MenuItem
  isFlashed: boolean
  onOpen: (item: MenuItem) => void
  onQuickAdd: (item: MenuItem, e: MouseEvent) => void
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
      onClick={() => onOpen(item)}
      className="flex w-full cursor-pointer flex-col overflow-hidden rounded-[24px] pt-6 transition-transform duration-200 active:scale-[0.99]"
      style={{
        background: APPLE_SURFACE,
        border: `1px solid ${APPLE_BORDER_SOFT}`,
      }}
    >
      <div className="flex flex-col items-center px-5 text-center">
        {hasOptions ? (
          <span className="mb-1.5 text-[11px] font-extrabold" style={{ color: AMAL_ACCENT }}>
            خيارات متعددة
          </span>
        ) : null}
        <h3 className="font-serif-text m-0 text-[22px] font-black leading-[1.25]" style={{ color: APPLE_INK }}>
          {item.name}
        </h3>
        {item.description ? (
          <p className="mt-1.5 line-clamp-2 max-w-[30ch] text-[13.5px] leading-[1.6]" style={{ color: APPLE_MUTED }}>
            {item.description}
          </p>
        ) : null}
        <p className="mt-2.5 text-[16px] font-black" style={{ color: APPLE_INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>

        <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={(e) => onQuickAdd(item, e)}
            aria-label={`إضافة ${item.name}`}
            className="flex min-h-11 items-center justify-center rounded-full border-none px-6 text-[13.5px] font-extrabold text-white transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background: isOutOfStock ? APPLE_MUTED : isFlashed ? APPLE_INK : AMAL_ACCENT,
            }}
          >
            {isOutOfStock ? "نفذت الكمية" : isFlashed ? "أُضيف ✓" : "اطلب الآن"}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onOpen(item)
            }}
            className="flex min-h-11 items-center justify-center rounded-full bg-white/80 px-5 text-[13.5px] font-bold transition-colors active:scale-95"
            style={{
              border: `1.5px solid ${APPLE_BORDER}`,
              color: APPLE_INK,
            }}
          >
            التفاصيل
          </button>
        </div>
      </div>

      <div className="relative mx-4 mt-5 aspect-[4/3] overflow-hidden rounded-t-[18px]">
        <ProductThumb
          src={item.image}
          alt={item.name}
          priority={priority}
          className={cn("absolute inset-0", isOutOfStock && "opacity-55")}
          sizes="(min-width: 1024px) 320px, (min-width: 768px) 50vw, 94vw"
        />
        {isOutOfStock ? (
          <span
            className="absolute start-3 top-3 rounded-full px-3 py-1 text-[11.5px] font-bold text-white backdrop-blur-md"
            style={{ background: "rgba(29,29,31,0.8)" }}
          >
            نفذت الكمية
          </span>
        ) : null}
      </div>
    </article>
  )
})

type AddedPopupProps = {
  item: MenuItem
  totalItems: number
  totalPrice: number
  closing: boolean
  onClose: () => void
  onCheckout: () => void
}

function EditorialAddedPopup1a({ item, totalItems, totalPrice, closing, onClose, onCheckout }: AddedPopupProps) {
  return (
    <div
      className={cn(
        "pointer-events-auto absolute end-4 top-0 w-[236px] rounded-[20px] border p-3.5",
        closing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
      )}
      style={{
        background: APPLE_CANVAS,
        borderColor: APPLE_BORDER_SOFT,
        boxShadow: "0 20px 44px -18px rgba(0,0,0,0.28)",
      }}
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div
          className="flex items-center gap-1.5 rounded-full px-2.5 py-1"
          style={{ background: AMAL_GREEN_TINT }}
        >
          <span
            className="flex h-4 w-4 motion-safe:animate-pop items-center justify-center rounded-full text-[10px] font-extrabold text-white"
            style={{ background: AMAL_GREEN }}
          >
            ✓
          </span>
          <span className="text-[11.5px] font-extrabold" style={{ color: AMAL_GREEN }}>
            أُضيف إلى السلة
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="flex h-8 w-8 items-center justify-center rounded-full border-none bg-transparent text-[16px] leading-none"
          style={{ color: APPLE_MUTED }}
        >
          ×
        </button>
      </div>
      <div className="mb-3 flex items-center gap-2.5 border-b pb-2.5" style={{ borderColor: APPLE_BORDER_SOFT }}>
        <ProductThumb src={item.image} alt={item.name} className="h-11 w-11 flex-shrink-0 rounded-[12px]" />
        <div className="min-w-0 flex-1 text-start">
          <p className="m-0 truncate text-[13px] font-bold" style={{ color: APPLE_INK }}>
            {item.name}
          </p>
          <p className="m-0 mt-0.5 text-[12px] font-semibold" style={{ color: APPLE_MUTED }}>
            <PriceWithRiyalLogo value={totalPrice} /> · {totalItems} أصناف
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onCheckout}
        className="flex h-11 w-full items-center justify-center rounded-[12px] border-none text-[13px] font-extrabold text-white transition-transform active:scale-[0.98]"
        style={{ background: AMAL_ACCENT }}
      >
        إتمام الطلب
      </button>
      <div className="mt-2.5 h-[3px] overflow-hidden rounded-full" style={{ background: APPLE_BORDER_SOFT }}>
        <div className="h-full motion-safe:animate-shrink-width" style={{ background: AMAL_ACCENT }} />
      </div>
    </div>
  )
}

type FlyToCartFlight = {
  id: number
  image?: string
  startRect: DOMRect
}

const FLY_TO_CART_DURATION_MS = 520
const FLY_TO_CART_SIZE_PX = 44

function FlyingCartImage({
  flight,
  cartRef,
  onDone,
}: {
  flight: FlyToCartFlight
  cartRef: { current: HTMLButtonElement | null }
  onDone: (id: number) => void
}) {
  const imageRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const image = imageRef.current
    const cartRect = cartRef.current?.getBoundingClientRect()
    if (!image || !cartRect) {
      onDone(flight.id)
      return
    }

    const startX = flight.startRect.left + flight.startRect.width / 2
    const startY = flight.startRect.top + flight.startRect.height / 2
    const endX = cartRect.left + cartRect.width / 2
    const endY = cartRect.top + cartRect.height / 2
    const arcHeight = Math.min(120, Math.abs(endX - startX) * 0.45 + 40)

    let rafId: number
    let start: number | null = null

    const tick = (now: number) => {
      if (start === null) start = now
      const t = Math.min(1, (now - start) / FLY_TO_CART_DURATION_MS)
      const eased = 1 - Math.pow(1 - t, 3)
      const x = startX + (endX - startX) * eased
      const y = startY + (endY - startY) * eased - Math.sin(t * Math.PI) * arcHeight
      const scale = 1 - 0.82 * eased
      const opacity = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25

      image.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`
      image.style.opacity = String(opacity)

      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        onDone(flight.id)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [flight, cartRef, onDone])

  return (
    <div
      ref={imageRef}
      aria-hidden="true"
      className="pointer-events-none fixed z-[70] overflow-hidden rounded-full border-2 border-white shadow-[0_8px_20px_rgba(0,0,0,0.3)] motion-reduce:hidden"
      style={{
        left: 0,
        top: 0,
        width: FLY_TO_CART_SIZE_PX,
        height: FLY_TO_CART_SIZE_PX,
        transform: `translate3d(${flight.startRect.left + flight.startRect.width / 2}px, ${flight.startRect.top + flight.startRect.height / 2}px, 0) translate(-50%, -50%)`,
      }}
    >
      {flight.image ? (
        <Image src={flight.image} alt="" fill sizes={`${FLY_TO_CART_SIZE_PX}px`} className="object-cover" />
      ) : null}
    </div>
  )
}

function updateMenuUrl(category: string | null, query: string) {
  const url = new URL(window.location.href)
  if (category && category !== EDITORIAL_BEST_ID) url.searchParams.set("category", category)
  else url.searchParams.delete("category")
  if (query) url.searchParams.set("q", query)
  else url.searchParams.delete("q")
  window.history.replaceState(null, "", url)
}

function EditorialPreview() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const isCateringMode = pathname === "/catering"
  const { menuItems, isLoading, error } = useMenu()
  const { categories, loading: loadingCategories } = useCategories()
  const { orderIds: bestSellerOrder } = useBestSellersConfig()
  const { config: cateringCardColors } = useCateringCardConfig()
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
  const [activeProductImageIdx, setActiveProductImageIdx] = useState(0)
  const [drawerQty, setDrawerQty] = useState(1)
  const [drawerIngredients, setDrawerIngredients] = useState<string[]>([])
  const [flashId, setFlashId] = useState<string | null>(null)
  const [addedPopup, setAddedPopup] = useState<{ key: number; item: MenuItem; totalItems: number; totalPrice: number } | null>(null)
  const [addedPopupClosing, setAddedPopupClosing] = useState(false)
  const addedPopupTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const addedPopupExitTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const categoryPillRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const cartIconRef = useRef<HTMLButtonElement | null>(null)
  const drawerImageRef = useRef<HTMLDivElement | null>(null)
  const [flyingItems, setFlyingItems] = useState<FlyToCartFlight[]>([])

  useEffect(() => {
    return () => {
      if (addedPopupTimeoutRef.current) clearTimeout(addedPopupTimeoutRef.current)
      if (addedPopupExitTimeoutRef.current) clearTimeout(addedPopupExitTimeoutRef.current)
    }
  }, [])

  // Visual chapter categories shown in the Apple thumbnail nav (menu categories only;
  // Catering lives cleanly in the ASOS 2-way segmented switcher + bottom dock + drawer).
  const menuChapterCategories = useMemo<EditorialCategory[]>(
    () => [
      { id: EDITORIAL_BEST_ID, label: "الأكثر طلبًا" },
      ...categories.filter((c: Category) => c.isVisible).map((c) => ({ id: c.id, label: c.label, dbCategories: c.dbCategories })),
    ],
    [categories]
  )

  const drawerCategories = useMemo<EditorialCategory[]>(
    () => [
      { id: EDITORIAL_BEST_ID, label: "الأكثر طلبًا" },
      { id: EDITORIAL_CATERING_ID, label: "كاترينج المناسبات" },
      ...categories.filter((c: Category) => c.isVisible).map((c) => ({ id: c.id, label: c.label, dbCategories: c.dbCategories })),
    ],
    [categories]
  )

  const requestedCategory = searchParams.get("category")
  const selectedCategory = menuChapterCategories.find((category) => category.id === requestedCategory)?.id ?? EDITORIAL_BEST_ID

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
      if (id === EDITORIAL_CATERING_ID) {
        setMenuOpen(false)
        router.push("/catering")
        return
      }
      if (isCateringMode) {
        setMenuOpen(false)
        router.push(id === EDITORIAL_BEST_ID ? "/" : `/?category=${encodeURIComponent(id)}`)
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
    const pill = categoryPillRefs.current.get(selectedCategory)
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
  const isBestCategory = selectedCategory === EDITORIAL_BEST_ID
  const featuredItems = useMemo(
    () => getBestSellerCandidates(menuItems, bestSellerOrder),
    [menuItems, bestSellerOrder]
  )

  // Map each chapter category to a crisp live thumbnail from real Supabase menu items
  const categoryThumbnails = useMemo(() => {
    const map = new Map<string, string>()
    const bestThumb = featuredItems.find((i) => i.image)?.image ?? menuItems.find((i) => i.image)?.image
    if (bestThumb) map.set(EDITORIAL_BEST_ID, bestThumb)
    for (const cat of menuChapterCategories) {
      if (cat.id === EDITORIAL_BEST_ID) continue
      const match = menuItems.find(
        (item) => item.image && item.inStock !== false && (cat.dbCategories || []).includes(item.category)
      ) ?? menuItems.find((item) => item.image && (cat.dbCategories || []).includes(item.category))
      if (match?.image) map.set(cat.id, match.image)
    }
    return map
  }, [featuredItems, menuItems, menuChapterCategories])

  const activeCategory = menuChapterCategories.find((c) => c.id === selectedCategory)
  const baseGrid = useMemo(
    () =>
      isBestCategory
        ? featuredItems
        : menuItems.filter((item) => (activeCategory?.dbCategories || []).includes(item.category)),
    [isBestCategory, featuredItems, menuItems, activeCategory]
  )
  const gridItems = isSearching ? searchResults : baseGrid
  const gridSectionLabel = isSearching ? `نتائج البحث (${gridItems.length})` : activeCategory?.label || ""

  const drawerGallery = useMemo(() => {
    if (!selectedProduct) return []
    const list = [selectedProduct.image, ...(selectedProduct.images ?? [])].filter(Boolean)
    return Array.from(new Set(list))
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
  const drawerDescription = selectedProduct?.description
  const drawerOutOfStock = selectedProduct?.inStock === false

  const openProduct = useCallback(
    (item: MenuItem) => {
      if (isTraySizeVariantItem(item)) {
        rememberMenuPosition()
        router.push(`/product/${item.id}`)
        return
      }
      setSelectedProduct(item)
      setActiveProductImageIdx(0)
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

  const removeFlyingItem = useCallback((id: number) => {
    setFlyingItems((prev) => prev.filter((f) => f.id !== id))
  }, [])

  const launchFlyToCart = useCallback((image: string | undefined, originEl: Element | null) => {
    if (!originEl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const startRect = originEl.getBoundingClientRect()
    setFlyingItems((prev) => [...prev, { id: Date.now() + Math.random(), image, startRect }])
  }, [])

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
      launchFlyToCart(item.image, e.currentTarget)
      showAddedToCartPopup(item, 1)
    },
    [addItem, launchFlyToCart, openProduct, showAddedToCartPopup]
  )

  const checkoutFromAddedPopup = useCallback(() => {
    closeAddedPopup()
    rememberMenuPosition()
    router.push("/checkout")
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
    launchFlyToCart(itemToAdd.image, drawerImageRef.current)
    addItem(itemToAdd, drawerQty, selectedLabels.length > 0 ? selectedLabels : undefined)
    setDrawerOpen(false)
    showAddedToCartPopup(itemToAdd, drawerQty)
  }

  const drawerTotal = selectedProduct ? drawerUnitPrice * drawerQty : 0
  const anyOverlayOpen = drawerOpen || cartOpen || menuOpen

  const drawerDialogRef = useDialogA11y(drawerOpen, setDrawerOpen)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  return (
    <div className="min-h-dvh motion-safe:animate-fade-in" dir="rtl" style={{ background: APPLE_CANVAS }}>
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col" style={{ background: APPLE_CANVAS }}>
        {/* Sticky Apple Frosted Top Header */}
        <header
          className="sticky top-0 z-40 grid h-[calc(3.75rem+env(safe-area-inset-top))] shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b px-4 pt-[env(safe-area-inset-top)] backdrop-blur-xl"
          style={{
            background: "rgba(255,255,255,0.88)",
            borderColor: APPLE_BORDER_SOFT,
          }}
        >
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="فتح القائمة"
            className="flex h-11 w-11 justify-self-start items-center justify-center rounded-full border-none bg-transparent p-0 transition-colors active:bg-black/5"
          >
            <span className="flex flex-col items-start justify-center gap-[5px]">
              <span className="h-[1.75px] w-[18px] rounded-full" style={{ background: APPLE_INK }} />
              <span className="h-[1.75px] w-[12px] rounded-full" style={{ background: APPLE_INK }} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => selectCategory(EDITORIAL_BEST_ID)}
            className="font-serif-text border-none bg-transparent p-0 text-[18px] font-black"
            style={{ color: APPLE_INK }}
          >
            أمل سناك
          </button>

          <button
            ref={cartIconRef}
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="فتح السلة"
            className="relative flex h-11 min-w-11 justify-self-end items-center justify-center gap-2 rounded-full border-none px-2.5 transition-transform active:scale-95"
            style={{ background: totalItems > 0 ? APPLE_SURFACE : "transparent" }}
          >
            {totalItems > 0 ? (
              <span className="text-[12.5px] font-extrabold" style={{ color: APPLE_INK }}>
                <PriceWithRiyalLogo value={totalPrice} />
              </span>
            ) : null}
            <span className="relative flex h-6 w-6 items-center justify-center">
              <ShoppingBag className="h-[20px] w-[20px]" strokeWidth={1.8} style={{ color: APPLE_INK }} />
              {totalItems > 0 ? (
                <span
                  className="absolute -end-1.5 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-black text-white tabular-nums"
                  style={{ background: AMAL_ACCENT, border: "1.5px solid #FFFFFF" }}
                >
                  {totalItems}
                </span>
              ) : null}
            </span>
          </button>
        </header>

        {flyingItems.map((flight) => (
          <FlyingCartImage key={flight.id} flight={flight} cartRef={cartIconRef} onDone={removeFlyingItem} />
        ))}

        {addedPopup ? (
          <div className="pointer-events-none fixed inset-x-0 top-[calc(4.25rem+env(safe-area-inset-top))] z-40 mx-auto max-w-5xl">
            <EditorialAddedPopup1a
              key={addedPopup.key}
              item={addedPopup.item}
              totalItems={addedPopup.totalItems}
              totalPrice={addedPopup.totalPrice}
              closing={addedPopupClosing}
              onClose={closeAddedPopup}
              onCheckout={checkoutFromAddedPopup}
            />
          </div>
        ) : null}

        <main className="min-w-0 flex-1 pb-[calc(6rem+env(safe-area-inset-bottom))]">
          {error ? (
            <div className="mx-4 mt-4 rounded-[14px] p-3.5 text-[13px] font-semibold text-white" style={{ background: AMAL_ACCENT }}>
              {error}
            </div>
          ) : null}

          {/* Editorial Title + ASOS Search Pill + Connected 2-Way Segmented Mode Toggle */}
          <div className="px-4 pb-4 pt-5">
            <span className="mb-1.5 block text-[12px] font-bold" style={{ color: AMAL_ACCENT }}>
              {isCateringMode ? "كاترينج وضيافة المناسبات" : "مأكولات وضيافة · الشرقية"}
            </span>
            <h1 className="font-serif-text m-0 text-[34px] font-black leading-[1.1] sm:text-[40px]" style={{ color: APPLE_INK }}>
              تُحضّر بحب لمناسباتك
            </h1>
            {isCateringMode ? (
              <p className="mt-2 max-w-[44ch] text-[13.5px] leading-[1.65]" style={{ color: APPLE_MUTED }}>
                باقات كاترينج متكاملة لأي مناسبة — اختر باقتك، خصص أطباقك، وسنتولى الباقي حتى تسليم الطلب.
              </p>
            ) : null}

            {/* ASOS-inspired Recessed Pill Search Input (16px to prevent iOS Safari zoom) */}
            {!isCateringMode ? (
              <div
                className="mt-4 flex h-11 items-center gap-2 rounded-full px-3.5 transition-shadow focus-within:ring-2 focus-within:ring-[#1D1D1F]/15"
                style={{ background: APPLE_SURFACE }}
              >
                <Search className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_MUTED }} aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => changeSearch(e.target.value)}
                  aria-label="البحث في القائمة"
                  placeholder="ابحث عن وجبتك المفضلة"
                  className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base outline-none placeholder:text-[#6E6E73]"
                  style={{ color: APPLE_INK }}
                />
                {isSearching ? (
                  <button
                    type="button"
                    onClick={() => changeSearch("")}
                    aria-label="مسح البحث"
                    className="flex h-11 w-11 -me-2 items-center justify-center rounded-full border-none bg-transparent p-0"
                    style={{ color: APPLE_MUTED }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            ) : null}

            {/* ASOS Connected 2-Way Mode Capsule: [ القائمة | كاترينج المناسبات ] */}
            <div
              className="mt-3.5 grid grid-cols-2 rounded-full p-1"
              style={{ background: APPLE_SURFACE }}
              role="navigation"
              aria-label="وضع التصفح"
            >
              <button
                type="button"
                onClick={() => {
                  if (isCateringMode) selectCategory(EDITORIAL_BEST_ID)
                }}
                aria-pressed={!isCateringMode}
                className="flex min-h-11 items-center justify-center rounded-full border-none text-[13.5px] font-extrabold transition-all"
                style={
                  !isCateringMode
                    ? {
                        background: APPLE_CANVAS,
                        color: APPLE_INK,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                      }
                    : { background: "transparent", color: APPLE_MUTED }
                }
              >
                القائمة
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isCateringMode) selectCategory(EDITORIAL_CATERING_ID)
                }}
                aria-pressed={isCateringMode}
                className="flex min-h-11 items-center justify-center gap-1.5 rounded-full border-none text-[13.5px] font-extrabold transition-all"
                style={
                  isCateringMode
                    ? {
                        background: APPLE_CANVAS,
                        color: AMAL_ACCENT,
                        boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                      }
                    : { background: "transparent", color: APPLE_MUTED }
                }
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                كاترينج المناسبات
              </button>
            </div>
          </div>

          {/* Search Results View */}
          {isSearching ? (
            <section className="px-4 pt-1">
              <div className="mb-3.5 flex items-center justify-between">
                <h2 className="m-0 text-[14px] font-extrabold" style={{ color: APPLE_INK }}>
                  {gridSectionLabel}
                </h2>
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  className="min-h-11 border-none bg-transparent px-2 text-[12.5px] font-bold"
                  style={{ color: AMAL_ACCENT }}
                >
                  عرض الكل
                </button>
              </div>
              {gridItems.length === 0 ? (
                <div
                  className="rounded-[20px] px-6 py-12 text-center text-[14px]"
                  style={{ background: APPLE_SURFACE, color: APPLE_MUTED }}
                >
                  لا توجد نتائج مطابقة لبحثك
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                  {gridItems.map((item) => (
                    <AsosProductCard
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
            <div key={EDITORIAL_CATERING_ID} className="motion-safe:animate-fade-in">
              <EditorialCateringLanding
                onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}`)}
                cardColors={cateringCardColors}
                photos={cateringPhotosConfig.photos}
              />
            </div>
          ) : (
            <div>
              {/* Apple Visual Chapter Nav Strip (sticky right under header) */}
              <div
                className="sticky top-[calc(3.75rem+env(safe-area-inset-top))] z-30 border-y py-3 backdrop-blur-xl"
                style={{
                  background: "rgba(255,255,255,0.92)",
                  borderColor: APPLE_BORDER_SOFT,
                }}
              >
                <div
                  data-category-strip
                  className="flex gap-3 overflow-x-auto px-4 motion-safe:scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
                >
                  {menuChapterCategories.map((cat) => {
                    const isActive = cat.id === selectedCategory
                    const thumbSrc = categoryThumbnails.get(cat.id)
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
                        className="group flex w-[72px] flex-shrink-0 flex-col items-center gap-1.5 border-none bg-transparent p-0 text-center transition-transform active:scale-95"
                      >
                        <span
                          className="relative block h-14 w-14 overflow-hidden rounded-[14px] transition-all"
                          style={{
                            background: APPLE_SURFACE,
                            boxShadow: isActive
                              ? `0 0 0 2px ${APPLE_CANVAS}, 0 0 0 4px ${APPLE_INK}`
                              : `inset 0 0 0 1px ${APPLE_BORDER_SOFT}`,
                          }}
                        >
                          <ProductThumb src={thumbSrc} alt="" className="h-full w-full" sizes="56px" />
                        </span>
                        <span
                          className="line-clamp-2 w-full text-[11.5px] leading-[1.3]"
                          style={{
                            color: isActive ? APPLE_INK : APPLE_MUTED,
                            fontWeight: isActive ? 800 : 600,
                          }}
                        >
                          {cat.label}
                        </span>
                        {cat.id === EDITORIAL_BEST_ID ? (
                          <span
                            aria-hidden="true"
                            className="-mt-0.5 text-[10px] font-extrabold"
                            style={{ color: AMAL_ACCENT }}
                          >
                            الأكثر
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Product Content Area — no duplicate "الأكثر طلبًا" heading under the chapter bar */}
              <div key={selectedCategory} className="mt-5 px-4 pb-4 motion-safe:animate-fade-in">
                {!isBestCategory && !isLoading && gridItems.length > 0 ? (
                  <div className="mb-3.5 flex items-baseline justify-between">
                    <h2 className="font-serif-text m-0 text-[20px] font-black" style={{ color: APPLE_INK }}>
                      {gridSectionLabel}
                    </h2>
                    <span className="text-[12px] font-semibold tabular-nums" style={{ color: APPLE_MUTED }}>
                      {gridItems.length} صنف
                    </span>
                  </div>
                ) : null}

                {isLoading ? (
                  <div
                    className={
                      isBestCategory
                        ? "grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
                        : "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4"
                    }
                  >
                    {(isBestCategory ? [1, 2, 3] : [1, 2, 3, 4, 5, 6]).map((i) => (
                      <div
                        key={i}
                        className={cn(
                          "motion-safe:animate-pulse",
                          isBestCategory ? "aspect-[4/4.5] rounded-[24px]" : "aspect-[4/5] rounded-[14px]"
                        )}
                        style={{ background: APPLE_SURFACE }}
                      />
                    ))}
                  </div>
                ) : gridItems.length === 0 ? (
                  <div
                    className="rounded-[20px] px-6 py-12 text-center text-[14px]"
                    style={{ background: APPLE_SURFACE, color: APPLE_MUTED }}
                  >
                    لا توجد أصناف في هذا القسم حاليًا
                  </div>
                ) : isBestCategory ? (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {gridItems.map((item, idx) => (
                      <AppleSpotlightCard
                        key={item.id}
                        item={item}
                        isFlashed={flashId === item.id}
                        onOpen={openProduct}
                        onQuickAdd={quickAdd}
                        priority={idx === 0}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
                    {gridItems.map((item) => (
                      <AsosProductCard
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
            </div>
          )}
        </main>
      </div>

      {/* ASOS Floating Liquid-Glass Bottom Dock */}
      {!anyOverlayOpen ? (
        <nav
          aria-label="التنقل السريع"
          className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
          style={{ bottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
        >
          <div
            className="pointer-events-auto flex items-center gap-1 rounded-full px-2 py-1.5"
            style={{
              background: "rgba(29,29,31,0.88)",
              backdropFilter: "blur(24px) saturate(180%)",
              WebkitBackdropFilter: "blur(24px) saturate(180%)",
              border: "1px solid rgba(255,255,255,0.16)",
              boxShadow: "0 16px 38px rgba(0,0,0,0.28)",
            }}
          >
            <button
              type="button"
              onClick={() => {
                selectCategory(EDITORIAL_BEST_ID)
                window.scrollTo({ top: 0, behavior: "smooth" })
              }}
              aria-label="الرئيسية"
              className="flex h-11 items-center gap-1.5 rounded-full border-none px-4 text-[12px] font-bold transition-colors"
              style={{
                background: !isCateringMode && isBestCategory ? "rgba(255,255,255,0.16)" : "transparent",
                color: !isCateringMode && isBestCategory ? "#FFFFFF" : "rgba(255,255,255,0.72)",
              }}
            >
              <Home className="h-[18px] w-[18px]" strokeWidth={2} />
              <span className="hidden xs:inline sm:inline">الرئيسية</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="الأقسام"
              className="flex h-11 items-center gap-1.5 rounded-full border-none px-4 text-[12px] font-bold transition-colors"
              style={{
                background: !isCateringMode && !isBestCategory ? "rgba(255,255,255,0.16)" : "transparent",
                color: !isCateringMode && !isBestCategory ? "#FFFFFF" : "rgba(255,255,255,0.72)",
              }}
            >
              <LayoutGrid className="h-[18px] w-[18px]" strokeWidth={2} />
              <span className="hidden xs:inline sm:inline">الأقسام</span>
            </button>

            <button
              type="button"
              onClick={() => selectCategory(EDITORIAL_CATERING_ID)}
              aria-label="كاترينج"
              className="flex h-11 items-center gap-1.5 rounded-full border-none px-4 text-[12px] font-bold transition-colors"
              style={{
                background: isCateringMode ? "rgba(255,255,255,0.16)" : "transparent",
                color: isCateringMode ? "#FFFFFF" : "rgba(255,255,255,0.72)",
              }}
            >
              <Sparkles className="h-[18px] w-[18px]" strokeWidth={2} />
              <span className="hidden xs:inline sm:inline">كاترينج</span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="السلة"
              className="relative flex h-11 items-center gap-2 rounded-full border-none px-4 text-[12.5px] font-extrabold text-white transition-transform active:scale-95"
              style={{
                background: totalItems > 0 ? AMAL_ACCENT : "rgba(255,255,255,0.1)",
              }}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={2} />
              {totalItems > 0 ? (
                <span className="tabular-nums">{totalItems}</span>
              ) : (
                <span className="hidden sm:inline">السلة</span>
              )}
            </button>
          </div>
        </nav>
      ) : null}

      {/* Apple-Inspired Product Detail Sheet */}
      {drawerOpen && selectedProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 motion-safe:animate-fade-in"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
          />
          <div
            ref={drawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-drawer-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, drawerDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] max-w-[500px] flex-col overflow-hidden rounded-t-[24px] motion-safe:animate-slide-up outline-none"
            style={{ background: APPLE_CANVAS }}
          >
            {/* Apple Sticky Product Sub-Header */}
            <div
              className="flex flex-shrink-0 items-center justify-between gap-3 border-b px-5 py-3"
              style={{ borderColor: APPLE_BORDER_SOFT, background: "rgba(255,255,255,0.95)" }}
            >
              <h2
                id="editorial-drawer-title"
                className="font-serif-text m-0 truncate text-[17px] font-black"
                style={{ color: APPLE_INK }}
              >
                {selectedProduct.name}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none text-[18px] font-bold"
                style={{ background: APPLE_SURFACE, color: APPLE_INK }}
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {/* Hero Photo + ASOS Pagination Dots + Apple Thumbnail Strip */}
              <div className="relative">
                <div
                  ref={drawerImageRef}
                  className="relative w-full"
                  style={{ aspectRatio: "1.28", background: APPLE_SURFACE }}
                >
                  <ProductThumb
                    src={drawerGallery[activeProductImageIdx] ?? selectedProduct.image}
                    alt={selectedProduct.name}
                    className="absolute inset-0"
                    sizes="(min-width: 500px) 500px, 100vw"
                  />
                  {drawerGallery.length > 1 ? (
                    <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5">
                      {drawerGallery.map((_, i) => (
                        <span
                          key={i}
                          className="h-1.5 rounded-full transition-all"
                          style={{
                            width: i === activeProductImageIdx ? 18 : 6,
                            background: i === activeProductImageIdx ? APPLE_INK : "rgba(255,255,255,0.85)",
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                </div>

                {drawerGallery.length > 1 ? (
                  <div className="flex gap-2 overflow-x-auto px-5 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {drawerGallery.map((imgUrl, idx) => (
                      <button
                        key={imgUrl}
                        type="button"
                        onClick={() => setActiveProductImageIdx(idx)}
                        aria-label={`صورة ${idx + 1}`}
                        className="relative h-14 w-14 flex-shrink-0 overflow-hidden rounded-[12px] p-0"
                        style={{
                          border: idx === activeProductImageIdx ? `2px solid ${AMAL_ACCENT}` : `1px solid ${APPLE_BORDER_SOFT}`,
                          background: APPLE_SURFACE,
                        }}
                      >
                        <Image src={imgUrl} alt="" fill sizes="56px" className="object-cover" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="px-5 pt-5 text-start">
                <p aria-live="polite" className="m-0 text-[24px] font-black" style={{ color: APPLE_INK }}>
                  <PriceWithRiyalLogo value={drawerUnitPrice} />
                </p>
                {drawerDescription ? (
                  <p className="mt-2 text-[14px] leading-[1.65]" style={{ color: APPLE_MUTED }}>
                    {drawerDescription}
                  </p>
                ) : null}
              </div>

              {/* Apple "Choose your model" Stacked Option Cards */}
              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset className="mt-5 grid gap-2.5 border-none px-5">
                  <legend className="mb-2.5 p-0 text-[15px] font-black" style={{ color: APPLE_INK }}>
                    اختر خيارك
                    {drawerMaxMultiSelections > 1 ? (
                      <span className="ms-2 text-[12px] font-semibold" style={{ color: APPLE_MUTED }}>
                        (حتى {drawerMaxMultiSelections} خيارات)
                      </span>
                    ) : null}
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
                        className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-[14px] px-4 py-3 text-start text-[14px] font-bold transition-all"
                        style={{
                          border: isSelected ? `2px solid ${AMAL_ACCENT}` : `1.5px solid ${APPLE_BORDER}`,
                          background: isSelected ? AMAL_ACCENT_TINT : APPLE_CANVAS,
                          color: APPLE_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1">{surcharge ? "مع الصينية" : option.label}</span>
                        <span className="flex shrink-0 items-center gap-2.5">
                          {surcharge ? (
                            <span dir="ltr" className="flex items-center gap-1 text-[13.5px] font-extrabold tabular-nums" style={{ color: APPLE_INK }}>
                              + <PriceWithRiyalLogo value={surcharge} />
                            </span>
                          ) : drawerHasSingleVariant ? (
                            <span className="text-[13.5px] font-extrabold">
                              <PriceWithRiyalLogo value={option.price} />
                            </span>
                          ) : null}
                          <span
                            aria-hidden="true"
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black"
                            style={
                              isSelected
                                ? { background: AMAL_ACCENT, color: "#FFFFFF" }
                                : { border: `1.5px solid ${APPLE_BORDER}`, color: "transparent" }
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

              {/* Apple Delivery & Pickup Reassurance Block */}
              <div
                className="mx-5 my-5 flex flex-col gap-3 rounded-[16px] p-4"
                style={{ background: APPLE_SURFACE }}
              >
                <div className="flex items-start gap-3 text-start">
                  <Truck className="mt-0.5 h-[18px] w-[18px] flex-shrink-0" style={{ color: APPLE_INK }} />
                  <div className="text-[13px] leading-snug">
                    <p className="m-0 font-bold" style={{ color: APPLE_INK }}>
                      التوصيل
                    </p>
                    <p className="m-0 mt-0.5" style={{ color: APPLE_MUTED }}>
                      متاح للدمام والخبر والظهران بمواعيد محددة
                    </p>
                  </div>
                </div>
                <div className="h-px" style={{ background: APPLE_BORDER_SOFT }} />
                <div className="flex items-start gap-3 text-start">
                  <ShoppingBag className="mt-0.5 h-[18px] w-[18px] flex-shrink-0" style={{ color: APPLE_INK }} />
                  <div className="text-[13px] leading-snug">
                    <p className="m-0 font-bold" style={{ color: APPLE_INK }}>
                      الاستلام من المحل
                    </p>
                    <p className="m-0 mt-0.5" style={{ color: APPLE_MUTED }}>
                      جاهز حسب الموعد المختار — بدون رسوم توصيل
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Add-to-Bag Footer */}
            <div
              className="flex flex-shrink-0 items-center gap-3 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5"
              style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_CANVAS }}
            >
              <div
                className="flex h-[52px] items-center rounded-[12px] px-1"
                style={{ border: `1.5px solid ${APPLE_BORDER}` }}
              >
                <button
                  type="button"
                  onClick={() => setDrawerQty((q) => q + 1)}
                  aria-label="زيادة"
                  className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[18px] font-black leading-none"
                  style={{ color: APPLE_INK }}
                >
                  +
                </button>
                <span className="min-w-[20px] text-center text-[15px] font-extrabold tabular-nums" style={{ color: APPLE_INK }}>
                  {drawerQty}
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
                  aria-label="تقليل"
                  className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[18px] font-black leading-none"
                  style={{ color: APPLE_INK }}
                >
                  –
                </button>
              </div>
              <button
                type="button"
                disabled={drawerOutOfStock}
                onClick={addFromDrawer}
                className="flex h-[52px] flex-1 items-center justify-center gap-2 rounded-[12px] border-none text-[15px] font-extrabold text-white transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                style={{ background: drawerOutOfStock ? APPLE_MUTED : AMAL_ACCENT }}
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

      {/* Apple Bag Sheet */}
      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 motion-safe:animate-fade-in"
            style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
          />
          <div
            ref={cartDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-cart-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, cartDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] max-w-[500px] flex-col overflow-hidden rounded-t-[24px] motion-safe:animate-slide-up outline-none"
            style={{ background: APPLE_CANVAS }}
          >
            <div
              className="flex flex-shrink-0 items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: APPLE_BORDER_SOFT }}
            >
              <div className="flex items-center gap-2">
                <h2 id="editorial-cart-title" className="font-serif-text m-0 text-[18px] font-black" style={{ color: APPLE_INK }}>
                  سلتك
                </h2>
                {totalItems > 0 ? (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11.5px] font-extrabold tabular-nums"
                    style={{ background: APPLE_SURFACE, color: APPLE_MUTED }}
                  >
                    {totalItems}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none text-[18px] font-bold"
                style={{ background: APPLE_SURFACE, color: APPLE_INK }}
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">
              {cartItems.length > 0 ? (
                <div className="flex flex-col">
                  {cartItems.map((ci) => (
                    <div
                      key={ci.cartKey}
                      className="flex items-center gap-3 py-3.5"
                      style={{ borderBottom: `1px solid ${APPLE_BORDER_SOFT}` }}
                    >
                      <ProductThumb src={ci.image} alt={ci.name} className="h-14 w-14 flex-shrink-0 rounded-[12px]" sizes="56px" />
                      <div className="min-w-0 flex-1 text-start">
                        <p className="m-0 text-[14px] font-bold" style={{ color: APPLE_INK }}>
                          {ci.name}
                        </p>
                        {ci.selectedIngredients?.length ? (
                          <p className="mt-1 break-words text-[12px]" style={{ color: APPLE_MUTED }}>
                            {ci.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                          </p>
                        ) : null}
                        <p className="mt-1 text-[13.5px] font-extrabold" style={{ color: APPLE_INK }}>
                          <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                        </p>
                      </div>
                      <div
                        className="flex items-center rounded-[10px]"
                        style={{ background: APPLE_SURFACE }}
                      >
                        <button
                          type="button"
                          onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                          aria-label="زيادة الكمية"
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[15px] font-black"
                          style={{ color: APPLE_INK }}
                        >
                          +
                        </button>
                        <span className="min-w-[16px] text-center text-[13.5px] font-extrabold tabular-nums" style={{ color: APPLE_INK }}>
                          {ci.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            ci.quantity === 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1)
                          }
                          aria-label={ci.quantity === 1 ? "حذف العنصر" : "تقليل الكمية"}
                          className="flex h-11 w-10 items-center justify-center border-none bg-transparent text-[15px] font-black"
                          style={{ color: ci.quantity === 1 ? AMAL_ACCENT : APPLE_INK }}
                        >
                          {ci.quantity === 1 ? "×" : "–"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-5 py-14 text-center">
                  <div
                    className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full"
                    style={{ background: APPLE_SURFACE }}
                  >
                    <ShoppingBag className="h-6 w-6" style={{ color: APPLE_MUTED }} />
                  </div>
                  <p className="m-0 text-[14.5px] font-bold" style={{ color: APPLE_INK }}>
                    سلتك فارغة حاليًا
                  </p>
                  <p className="mt-1 text-[13px]" style={{ color: APPLE_MUTED }}>
                    أضف أصنافك المفضلة للبدء بالطلب
                  </p>
                </div>
              )}
            </div>

            {cartItems.length > 0 ? (
              <div
                className="flex-shrink-0 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
                style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_CANVAS }}
              >
                {/* Correct Arabic RTL Ledger: label on start (right), price on end (left) */}
                <div className="mb-3.5 flex items-center justify-between">
                  <span className="text-[14.5px] font-bold" style={{ color: APPLE_MUTED }}>
                    المجموع
                  </span>
                  <span className="text-[20px] font-black" style={{ color: APPLE_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={checkoutFromAddedPopup}
                  className="flex h-[52px] w-full items-center justify-center rounded-[12px] border-none text-[15px] font-extrabold text-white transition-transform active:scale-[0.98]"
                  style={{ background: AMAL_ACCENT }}
                >
                  إتمام الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Apple Side Categories Drawer */}
      {menuOpen ? (
        <div className="fixed inset-0 z-[60]" dir="rtl">
          <div
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 motion-safe:animate-fade-in"
            style={{ background: "rgba(0,0,0,0.4)", backdropFilter: "blur(4px)" }}
          />
          <div
            ref={menuDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-menu-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, menuDialogRef.current)}
            className="absolute inset-y-0 start-0 flex w-[80%] max-w-[310px] flex-col outline-none"
            style={{ background: APPLE_CANVAS }}
          >
            <div
              className="flex flex-shrink-0 items-center justify-between border-b px-5 pb-3.5 pt-[max(1.25rem,env(safe-area-inset-top))]"
              style={{ borderColor: APPLE_BORDER_SOFT }}
            >
              <span id="editorial-menu-title" className="font-serif-text text-[18px] font-black" style={{ color: APPLE_INK }}>
                الأقسام
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none text-[18px] font-bold"
                style={{ background: APPLE_SURFACE, color: APPLE_INK }}
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-2">
              {drawerCategories.map((cat) => {
                const isCatering = cat.id === EDITORIAL_CATERING_ID
                const isActive = isCateringMode ? isCatering : !isCatering && cat.id === selectedCategory
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    className="flex min-h-12 w-full items-center justify-between rounded-[12px] border-none px-3 text-start text-[15px] transition-colors"
                    style={{
                      background: isActive ? AMAL_ACCENT_TINT : "transparent",
                      color: isActive ? AMAL_ACCENT : APPLE_INK,
                      fontWeight: isActive ? 800 : 600,
                    }}
                  >
                    <span>{cat.label}</span>
                    {isCatering ? (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-extrabold"
                        style={{ background: AMAL_ACCENT_TINT, color: AMAL_ACCENT }}
                      >
                        مناسبات
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
            {cartItems.length > 0 ? (
              <div
                className="flex-shrink-0 border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5"
                style={{ borderColor: APPLE_BORDER_SOFT }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    checkoutFromAddedPopup()
                  }}
                  className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15px] font-extrabold text-white"
                  style={{ background: AMAL_ACCENT }}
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

// Opt-in design previews (?homeui=studio|soft|market) - code-split into their own chunk.
const StudioPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.StudioPreview))
const SoftPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.SoftPreview))
const MarketPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.MarketPreview))

export function HomeLayoutPreview({
  variant,
}: {
  variant: HomePreviewVariant
}) {
  if (variant === "soft") return <SoftPreview />
  if (variant === "market") return <MarketPreview />
  if (variant === "editorial") return <EditorialPreview />
  return <StudioPreview />
}

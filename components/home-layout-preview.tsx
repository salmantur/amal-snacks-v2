"use client"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import dynamic from "next/dynamic"
import { useRouter, usePathname, useSearchParams } from "next/navigation"
import { Check, ImageIcon } from "lucide-react"
import { memo, useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from "react"
import { useCart, type CartItem, type MenuItem } from "@/components/cart-provider"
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
import { getSelectedTrayAddonTotal, getTrayAddonPrice, resolveTrayAddonSelections } from "@/lib/tray-addons"
import { isTraySizeVariantItem, parseVariantOption } from "@/lib/tray-configurator"

/**
 * Scroll-locks the page, traps focus, closes on Escape, and restores focus to
 * the trigger on close - the same behavior cart-sheet.tsx / time-picker.tsx
 * already implement, reused here for the editorial home's three sheets.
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

const EDITORIAL_INK = "oklch(16% 0.01 280)"
const EDITORIAL_ACCENT = "oklch(56% 0.17 28)"
const EDITORIAL_MUTED = "oklch(45% 0.015 270)"
const EDITORIAL_MUTED_SOFT = "oklch(48% 0.02 270)"
const EDITORIAL_MUTED_FAINTER = "oklch(55% 0.02 270)"
const EDITORIAL_SURFACE = "oklch(98% 0.003 75)"
const EDITORIAL_BORDER = "oklch(93% 0.008 270)"
const EDITORIAL_BORDER_STRONG = "oklch(90% 0.01 270)"
const EDITORIAL_IMG_BG = "oklch(93% 0.02 75)"
const EDITORIAL_BEST_ID = "editorial_best"
const EDITORIAL_CATERING_ID = "editorial_catering"

const AUTO_DISMISS_MS = 4000
const EXIT_ANIMATION_MS = 180

type EditorialCategory = { id: string; label: string; dbCategories?: string[] }

function EditorialBagIcon() {
  return (
    <span className="relative inline-block h-[15px] w-[17px]">
      <span
        className="absolute right-[3.5px] top-[-5px] h-[7px] w-[9px] rounded-t-[9px] box-border"
        style={{ border: `1.6px solid ${EDITORIAL_INK}`, borderBottom: "none" }}
      />
      <span
        className="absolute bottom-0 right-0 h-[12px] w-[17px] box-border"
        style={{ border: `1.6px solid ${EDITORIAL_INK}` }}
      />
    </span>
  )
}

function EditorialProductImage({ src, alt, className, sizes = "240px" }: {
  src?: string
  alt: string
  className?: string
  sizes?: string
}) {
  if (!src) {
    return <div className={cn("rounded-[inherit]", className)} style={{ background: EDITORIAL_IMG_BG }} />
  }
  return (
    <div className={cn("relative overflow-hidden rounded-[inherit]", className)} style={{ background: EDITORIAL_IMG_BG }}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
    </div>
  )
}

// Horizontal snap-scroll carousel of trust photos, with dot pagination tracking
// the centered card via IntersectionObserver (sidesteps RTL scrollLeft-direction
// inconsistencies across browsers that plague scrollLeft-based index math).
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
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1.5 touch-pan-x [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((url, i) => (
          <div
            key={i}
            ref={(el) => {
              cardRefs.current[i] = el
            }}
            className="relative h-[248px] w-[192px] flex-shrink-0 snap-start overflow-hidden rounded-[20px]"
            style={{ background: EDITORIAL_IMG_BG }}
          >
            {url ? (
              <Image src={url} alt="صورة حقيقية من إحدى مناسباتنا" fill sizes="192px" className="object-cover" />
            ) : (
              <div
                className="flex h-full w-full flex-col items-center justify-center gap-1.5 rounded-[20px] border border-dashed p-3 text-center"
                style={{ borderColor: EDITORIAL_BORDER_STRONG }}
              >
                <ImageIcon className="h-6 w-6" style={{ color: EDITORIAL_MUTED_FAINTER }} />
                <span className="text-[10.5px]" style={{ color: EDITORIAL_MUTED_FAINTER }}>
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
              width: i === activeIndex ? 16 : 5,
              background: i === activeIndex ? EDITORIAL_ACCENT : EDITORIAL_BORDER_STRONG,
            }}
          />
        ))}
      </div>
    </div>
  )
}

// The catering landing content (trust photo carousel + package tier cards) rendered
// in place of the regular product grid when the "كاترينج المناسبات" pill is
// active - shares the editorial home's header/search/category-bar chrome above
// it (see EditorialPreview), matching the same editorial ink/accent tokens.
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
    <div className="mt-2.5 px-5 pb-10">
      <h2 className="mb-3.5 text-right text-[13px] font-bold tracking-[0.4px]" style={{ color: EDITORIAL_MUTED }}>
        من مناسباتنا
      </h2>
      <div className="-mx-5 mb-8">
        <CateringPhotoScroller photos={photos} />
      </div>

      <h2 className="mb-1 text-[17px] font-extrabold" style={{ color: EDITORIAL_INK }}>
        اختر باقتك
      </h2>
      <p className="mb-4 text-[12.5px]" style={{ color: EDITORIAL_MUTED_SOFT }}>
        باقات بأحجام مختلفة تناسب مناسبتك
      </p>
      <div className="flex flex-col gap-3.5">
        {CATERING_TIERS.map((tier) => {
          const popular = tier.highlighted
          return (
            <div
              key={tier.id}
              className="relative rounded-[20px] p-5"
              style={{
                background: popular ? cardColors.background_highlighted : cardColors.background,
                border: popular ? "none" : `1px solid ${cardColors.border}`,
                boxShadow: popular ? "0 16px 32px -20px rgba(20,15,10,0.35)" : "none",
              }}
            >
              {popular && (
                <span
                  className="absolute -top-2.5 right-5 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold text-white"
                  style={{ background: cardColors.accent }}
                >
                  الأكثر طلبًا
                </span>
              )}
              <h3
                className="text-[16px] font-extrabold"
                style={{ color: popular ? cardColors.text_highlighted : cardColors.text }}
              >
                {tier.label}
              </h3>
              <p
                className="mt-0.5 text-[12px]"
                style={{ color: popular ? cardColors.muted_text_highlighted : cardColors.muted_text }}
              >
                تكفي {tier.guestLabel ?? `${tier.guestMin}–${tier.guestMax} ضيف`}
              </p>
              <div className="mt-2.5 flex items-baseline gap-1.5">
                <span
                  className="text-[24px] font-black"
                  style={{ color: popular ? cardColors.text_highlighted : cardColors.text }}
                >
                  <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                </span>
              </div>
              <div
                className="my-3.5 h-px"
                style={{ background: popular ? "rgba(255,255,255,.15)" : cardColors.border }}
              />
              <div className="flex flex-col gap-2">
                {tier.features.map((feature) => (
                  <div
                    key={feature}
                    className="flex items-center gap-2 text-[12.5px]"
                    style={{ color: popular ? cardColors.muted_text_highlighted : cardColors.muted_text }}
                  >
                    <Check className="h-3.5 w-3.5 flex-shrink-0" style={{ color: cardColors.accent }} />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onSelectTier(tier.id)}
                className="mt-4 block h-[46px] w-full rounded-full border-none text-center text-[13.5px] font-extrabold"
                style={{ background: popular ? cardColors.accent : cardColors.background_highlighted, color: "#fff" }}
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

function hasRequiredSingleOption(item: MenuItem) {
  return item.limit === 1 && item.ingredients?.some((option) => option.trim() && !getTrayAddonPrice(option))
}

function opensItemOptions(item: MenuItem) {
  return isTraySizeVariantItem(item) || hasRequiredSingleOption(item) || item.ingredients?.some(getTrayAddonPrice)
}

const SOLD_OUT_LABEL = "نفدت الكمية"

function getItemActionLabel(item: MenuItem) {
  if (item.inStock === false) return `${SOLD_OUT_LABEL}: ${item.name}`
  return opensItemOptions(item) ? `اختر الخيارات: ${item.name}` : `إضافة ${item.name}`
}

// "2a" reference card: image with an overlaid quick-add circle, name and price below.
// No description - kept deliberately minimal, same layout for every grid on the home page
// (search results, category browsing, and the best-sellers landing view).
const EditorialProductCard = memo(function EditorialProductCard({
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
  const isSoldOut = item.inStock === false
  const showOptions = opensItemOptions(item)
  return (
    <div
      onClick={() => onOpen(item)}
      className="cursor-pointer transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98]"
    >
      <div className="relative overflow-hidden rounded-[20px]" style={{ aspectRatio: "1" }}>
        <EditorialProductImage
          src={item.image}
          alt={item.name}
          className="absolute inset-0"
          sizes="(min-width: 1024px) 236px, (min-width: 640px) calc(33.333vw - 22.667px), calc(50vw - 27px)"
        />
        <button
          type="button"
          onClick={(e) => onQuickAdd(item, e)}
          aria-label={getItemActionLabel(item)}
          disabled={isSoldOut}
          className={cn(
            "absolute left-2.5 top-2.5 flex min-h-11 items-center justify-center rounded-full border-none font-semibold leading-none backdrop-blur-md transition-transform enabled:active:scale-90 disabled:cursor-default",
            isSoldOut || showOptions ? "max-w-[calc(100%-1.25rem)] px-3 text-xs" : "w-11 text-[15px]"
          )}
          style={{
            background: isFlashed ? EDITORIAL_INK : "rgba(255,255,255,0.85)",
            color: isFlashed ? "#fff" : EDITORIAL_INK,
            boxShadow: "0 4px 10px rgba(0,0,0,0.12)",
          }}
        >
          {isSoldOut ? SOLD_OUT_LABEL : showOptions ? "اختر الخيارات" : isFlashed ? "✓" : "+"}
        </button>
      </div>
      <div className="pt-4 text-right">
        <h3 className="m-0 text-[15px] font-semibold leading-[1.3]" style={{ color: EDITORIAL_INK }}>
          {item.name}
        </h3>
        <p className="mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium tracking-[0.02em]" style={{ color: EDITORIAL_MUTED_FAINTER }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>
      </div>
    </div>
  )
})

// "P1" reference card: full-width vertical layout with a translucent price badge, serif
// name, description, and a labeled add button - used only for the "الأكثر طلبًا" landing
// view, where the larger format and description give best-sellers more visual weight.
const EditorialBestSellerCardP1 = memo(function EditorialBestSellerCardP1({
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
  const isSoldOut = item.inStock === false
  const showOptions = opensItemOptions(item)
  return (
    <div onClick={() => onOpen(item)} className="flex w-full cursor-pointer flex-col gap-3.5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[24px]" style={{ boxShadow: "0 16px 32px -20px rgba(20,15,10,0.32)" }}>
        <EditorialProductImage src={item.image} alt={item.name} className="absolute inset-0" sizes="(min-width: 1024px) 310px, (min-width: 768px) 50vw, 100vw" />
        <div
          className="absolute left-3.5 top-3.5 flex h-8 items-center rounded-full px-3.5 text-[14px] font-extrabold backdrop-blur-md"
          style={{ background: "rgba(255,255,255,0.88)", color: EDITORIAL_INK, boxShadow: "0 1px 2px rgba(0,0,0,0.06)" }}
        >
          <PriceWithRiyalLogo value={item.price} />
        </div>
      </div>
      <div className="flex flex-col items-center gap-1.5 px-2 text-center">
        <h3 className="font-serif-text m-0 text-[19px] font-black leading-[1.3]" style={{ color: EDITORIAL_INK }}>
          {item.name}
        </h3>
        {item.description ? (
          <p className="m-0 text-[13.5px] leading-[1.7]" style={{ color: EDITORIAL_MUTED_SOFT }}>
            {item.description}
          </p>
        ) : null}
        <button
          type="button"
          onClick={(e) => onQuickAdd(item, e)}
          aria-label={getItemActionLabel(item)}
          disabled={isSoldOut}
          className="mt-1 flex h-11 w-auto shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-[22px] text-[13px] font-bold leading-none text-white transition-colors enabled:active:scale-[0.97] disabled:cursor-default"
          style={{ background: isSoldOut ? EDITORIAL_MUTED : isFlashed ? EDITORIAL_INK : EDITORIAL_ACCENT }}
        >
          {isSoldOut ? SOLD_OUT_LABEL : showOptions ? "اختر الخيارات" : isFlashed ? "أُضيف ✓" : "أضف للطلب"}
        </button>
      </div>
    </div>
  )
})

// "Added to cart" confirmation, anchored top-left under the header - mirrors the
// rounded-card language of the product cards above. Plays a spring drop-in on mount and
// a quick drop-out (via the `closing` prop) before the parent unmounts it, instead of
// just disappearing.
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
        "pointer-events-auto absolute right-auto top-0 w-[210px] rounded-[20px] border p-3.5",
        closing ? "motion-safe:animate-drop-out" : "motion-safe:animate-drop-in"
      )}
      style={{ left: 16, background: "#fff", borderColor: EDITORIAL_BORDER, boxShadow: "0 20px 44px -18px rgba(20,15,10,0.5)" }}
    >
      <div className="mb-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className="flex h-[18px] w-[18px] motion-safe:animate-pop items-center justify-center rounded-full text-[10px] font-extrabold text-white"
            style={{ background: "var(--checkout-green)" }}
          >
            ✓
          </span>
          <span className="text-[11.5px] font-extrabold" style={{ color: "var(--checkout-green)" }}>
            أُضيف إلى السلة
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="border-none bg-transparent p-0.5 text-[15px] leading-none"
          style={{ color: EDITORIAL_MUTED_FAINTER }}
        >
          ×
        </button>
      </div>
      <div className="mb-2.5 flex items-center gap-2.5 border-b pb-2.5" style={{ borderColor: EDITORIAL_BORDER }}>
        <EditorialProductImage src={item.image} alt={item.name} className="h-10 w-10 flex-shrink-0 rounded-[13px]" />
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-[13px] font-bold" style={{ color: EDITORIAL_INK }}>
            {item.name}
          </p>
          <p className="m-0 text-[11.5px] font-semibold" style={{ color: EDITORIAL_MUTED_FAINTER }}>
            <PriceWithRiyalLogo value={totalPrice} /> · {totalItems} أصناف
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onCheckout}
        className="h-[38px] w-full rounded-full border-none text-[12.5px] font-bold text-white transition-transform active:scale-[0.97]"
        style={{ background: EDITORIAL_ACCENT }}
      >
        إتمام الطلب
      </button>
      <div className="mt-2.5 h-[3px] overflow-hidden rounded-full" style={{ background: EDITORIAL_BORDER }}>
        <div className="h-full motion-safe:animate-shrink-width" style={{ background: EDITORIAL_ACCENT }} />
      </div>
    </div>
  )
}

type FlyToCartFlight = {
  id: number
  image?: string
  startRect: DOMRect
}

const FLY_TO_CART_DURATION_MS = 550
const FLY_TO_CART_SIZE_PX = 44

// Animates a clone of the added item's photo arcing from where it was added
// (the quick-add button, or the drawer's product photo) to the header cart
// icon - rAF-driven rather than a CSS transition so the arc height can scale
// with the actual on-screen distance instead of being a fixed keyframe.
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
    const arcHeight = Math.min(120, Math.abs(endX - startX) * 0.5 + 40)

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
      className="pointer-events-none fixed left-0 top-0 z-[70] overflow-hidden rounded-full border-2 border-white shadow-[0_8px_20px_rgba(20,15,10,0.35)] motion-reduce:hidden"
      style={{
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
  const { items: cartItems, addItem, replaceItem, updateQuantity, removeItem, totalItems, totalPrice } = useCart()

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "")
  useEffect(() => {
    const restoreSearch = () => setSearchQuery(new URLSearchParams(location.search).get("q") ?? "")
    window.addEventListener("popstate", restoreSearch)
    return () => window.removeEventListener("popstate", restoreSearch)
  }, [])
  const [menuOpen, setMenuOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [editingCartKey, setEditingCartKey] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<MenuItem | null>(null)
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

  const uiCategories = useMemo<EditorialCategory[]>(
    () => [
      { id: EDITORIAL_BEST_ID, label: "الأكثر طلبًا" },
      { id: EDITORIAL_CATERING_ID, label: "كاترينج المناسبات" },
      ...categories.filter((c: Category) => c.isVisible).map((c) => ({ id: c.id, label: c.label, dbCategories: c.dbCategories })),
    ],
    [categories]
  )

  const requestedCategory = searchParams.get("category")
  const selectedCategory = uiCategories.find((category) => category.id === requestedCategory)?.id ?? EDITORIAL_BEST_ID

  useEffect(() => {
    if (isLoading || loadingCategories || isCateringMode) return
    const frame = requestAnimationFrame(restoreMenuPosition)
    return () => cancelAnimationFrame(frame)
  }, [isLoading, loadingCategories, isCateringMode])

  // "/" and "/catering" are separate routes (see selectCategory below), so switching
  // between them is a real navigation - without prefetching, every tap re-fetches that
  // route's RSC payload from scratch, which is what actually made the transition feel
  // laggy rather than smooth (the fade-in has nothing to animate until that arrives).
  // Prefetching the other side up front means it's already cached by the time it's tapped.
  useEffect(() => {
    router.prefetch(isCateringMode ? "/" : "/catering")
  }, [isCateringMode, router])

  // Category pills double as navigation once catering is involved: tapping the
  // catering pill leaves this page entirely (it's a real route so it can be
  // linked to directly), and tapping a normal pill while already on /catering
  // returns to the homepage with that category preselected via ?category=.
  const selectCategory = useCallback(
    (id: string) => {
      if (id === EDITORIAL_CATERING_ID) {
        router.push("/catering")
        return
      }
      if (isCateringMode) {
        router.push(`/?category=${encodeURIComponent(id)}`)
        return
      }
      setSearchQuery("")
      updateMenuUrl(id, "")
      setMenuOpen(false)
    },
    [isCateringMode, router]
  )

  // Keeps the active pill smoothly scrolled into view, both when tapping a pill
  // near the edge of the row and when a category is selected from elsewhere
  // (the side menu, or the ?category= link from /catering) where the bar itself
  // wasn't touched.
  useEffect(() => {
    const activeId = isCateringMode ? EDITORIAL_CATERING_ID : selectedCategory
    const pill = categoryPillRefs.current.get(activeId)
    const strip = pill?.parentElement
    if (strip && pill) {
      const bounds = strip.getBoundingClientRect()
      const button = pill.getBoundingClientRect()
      strip.scrollBy({ left: button.left + button.width / 2 - bounds.left - bounds.width / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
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
  const activeCategory = uiCategories.find((c) => c.id === selectedCategory)
  const baseGrid = useMemo(
    () =>
      isBestCategory
        ? featuredItems
        : menuItems.filter((item) => (activeCategory?.dbCategories || []).includes(item.category)),
    [isBestCategory, featuredItems, menuItems, activeCategory]
  )
  const gridItems = isSearching ? searchResults : baseGrid
  const gridSectionLabel = isSearching
    ? `نتائج البحث (${gridItems.length})`
    : activeCategory?.label || ""

  // Some products require picking one priced option (e.g. tray sizes) before they can be
  // added correctly - ingredients formatted "label::price", exactly one selectable. Adding
  // without this always charged the base price and recorded no selection at all.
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
  const drawerOutOfStock = (menuItems.find((item) => item.id === selectedProduct?.id)?.inStock ?? selectedProduct?.inStock) === false
  const drawerNeedsOption = selectedProduct && hasRequiredSingleOption(selectedProduct) && !selectedVariant

  const openProduct = useCallback(
    (item: MenuItem) => {
      // Tray products sized via ingredients ("label::price" options, exactly one pick) get
      // their own full page (the TrayPicker layout with its 7-of-N item grid) instead of the
      // bottom-sheet drawer used for everything else.
      if (isTraySizeVariantItem(item)) {
        rememberMenuPosition()
        router.push(`/product/${item.id}`)
        return
      }
      setSelectedProduct(item)
      setDrawerQty(1)
      const firstOption = item.ingredients?.[0]
      setDrawerIngredients(item.ingredients?.length === 1 && firstOption && hasRequiredSingleOption(item) ? [firstOption] : [])
      setDrawerOpen(true)
    },
    [router]
  )

  function editCartItem(line: CartItem, product: MenuItem) {
    const options = product.ingredients ?? []
    const selected = new Set(resolveTrayAddonSelections(options, line.selectedIngredients ?? []))
    const matching = options.filter((option) => selected.has(parseVariantOption(option, product.price).label))
    setEditingCartKey(line.cartKey)
    setSelectedProduct(product)
    setDrawerQty(line.quantity)
    setDrawerIngredients((product.limit ?? 0) > 0 ? matching.slice(0, product.limit) : matching)
    setCartOpen(false)
    setDrawerOpen(true)
  }

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false)
    if (editingCartKey !== null) {
      setEditingCartKey(null)
      setCartOpen(true)
    }
  }, [editingCartKey])

  // Plays the drop-out animation before unmounting instead of just disappearing.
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

  // Shared by every add-to-cart entry point (quick-add and the product drawer) so the
  // confirmation always shows, however the item was added.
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

  // Snapshots the origin element's position *before* triggering any state update that
  // might unmount it (e.g. closing the drawer), so the flight always starts from where
  // the item actually was on screen.
  const launchFlyToCart = useCallback((image: string | undefined, originEl: Element | null) => {
    if (!originEl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const startRect = originEl.getBoundingClientRect()
    setFlyingItems((prev) => [...prev, { id: Date.now() + Math.random(), image, startRect }])
  }, [])

  const quickAdd = useCallback(
    (item: MenuItem, e: MouseEvent) => {
      e.stopPropagation()
      if (item.inStock === false) return
      if (opensItemOptions(item)) {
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
      setDrawerIngredients((current) => getTrayAddonPrice(raw) && current.includes(raw) ? [] : [raw])
      return
    }
    setDrawerIngredients((prev) => {
      if (prev.includes(raw)) return prev.filter((v) => v !== raw)
      if (drawerMaxMultiSelections > 0 && prev.length >= drawerMaxMultiSelections) return prev
      return [...prev, raw]
    })
  }

  const addFromDrawer = () => {
    if (!selectedProduct || drawerOutOfStock || drawerNeedsOption) return
    const selectedLabels = drawerIngredients.map((raw) => parseVariantOption(raw, selectedProduct.price).label).filter(Boolean)
    const itemToAdd = { ...selectedProduct, price: drawerUnitPrice }
    if (editingCartKey !== null) {
      replaceItem(editingCartKey, itemToAdd, drawerQty, selectedLabels)
      closeDrawer()
      return
    }
    launchFlyToCart(itemToAdd.image, drawerImageRef.current)
    addItem(itemToAdd, drawerQty, selectedLabels.length > 0 ? selectedLabels : undefined)
    closeDrawer()
    showAddedToCartPopup(itemToAdd, drawerQty)
  }

  const drawerTotal = selectedProduct ? drawerUnitPrice * drawerQty : 0

  const drawerDialogRef = useDialogA11y(drawerOpen, closeDrawer)
  const cartDialogRef = useDialogA11y(cartOpen, setCartOpen)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  return (
    // EditorialPreview backs both "/" and "/catering" (see app/catering/page.tsx) as
    // separate route segments, so switching between them fully unmounts/remounts this
    // component - animate-fade-in on the fresh mount smooths that swap (and the
    // skeleton -> content swap on first load) instead of the content popping in instantly.
    <div className="min-h-dvh motion-safe:animate-fade-in" dir="rtl" style={{ background: EDITORIAL_SURFACE }}>
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col" style={{ background: EDITORIAL_SURFACE }}>
        <div
          className="sticky top-0 z-40 grid h-[calc(4rem+env(safe-area-inset-top))] shrink-0 grid-cols-[1fr_auto_1fr] items-center px-5 pt-[env(safe-area-inset-top)]"
          style={{ background: EDITORIAL_SURFACE }}
        >
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="فتح القائمة"
            className="-m-[5px] flex h-11 w-11 justify-self-start items-center justify-center border-none bg-transparent p-0"
          >
            <span className="flex h-[34px] w-[34px] flex-col items-start justify-center gap-[5px]">
              <span className="h-[1.5px] w-[18px]" style={{ background: EDITORIAL_INK }} />
              <span className="h-[1.5px] w-[11px]" style={{ background: EDITORIAL_INK }} />
            </span>
          </button>
          <span className="font-serif-text text-[17px] font-black tracking-[0.2px]" style={{ color: EDITORIAL_INK }}>
            أمل سناك
          </span>
          {totalItems > 0 ? (
            <button
              ref={cartIconRef}
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="-m-[5px] flex min-h-11 justify-self-end items-center gap-2 rounded-full border-none py-[7px] pl-3.5 pr-[9px] transition-transform active:scale-95"
              style={{ background: "oklch(94% 0.03 28)" }}
            >
              <span className="text-[12.5px] font-extrabold" style={{ color: EDITORIAL_ACCENT }}>
                <PriceWithRiyalLogo value={totalPrice} />
              </span>
              <span className="relative flex h-[26px] w-[26px] items-center justify-center">
                <EditorialBagIcon />
                <span
                  className="absolute -right-1.5 -top-1.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-[3px] text-[9px] font-extrabold text-white"
                  style={{ background: EDITORIAL_ACCENT, border: "1.5px solid oklch(94% 0.03 28)" }}
                >
                  {totalItems}
                </span>
              </span>
            </button>
          ) : (
            <button
              ref={cartIconRef}
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح السلة"
              className="-m-[5px] flex h-11 w-11 justify-self-end items-center justify-center border-none bg-transparent p-0"
            >
              <span className="relative flex h-[34px] w-[34px] items-center justify-center">
                <EditorialBagIcon />
              </span>
            </button>
          )}
        </div>

        {flyingItems.map((flight) => (
          <FlyingCartImage key={flight.id} flight={flight} cartRef={cartIconRef} onDone={removeFlyingItem} />
        ))}

        {addedPopup ? (
          <div className="pointer-events-none fixed inset-x-0 z-40 top-[calc(4.5rem+env(safe-area-inset-top))] mx-auto max-w-5xl">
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

        <div className="min-w-0 flex-1 pb-[env(safe-area-inset-bottom)]">
          {error ? (
            <div className="mx-5 mt-5 rounded-xl p-3.5 text-[13px] font-semibold text-white" style={{ background: EDITORIAL_ACCENT }}>
              {error}
            </div>
          ) : null}
          <div className="px-5 pb-[22px] pt-5">
            {isCateringMode ? (
              <span
                className="mb-2.5 inline-block rounded-full px-3.5 py-1.5 text-[11px] font-extrabold text-white"
                style={{ background: EDITORIAL_ACCENT }}
              >
                كاترينج المناسبات
              </span>
            ) : (
              <span
                className="mb-2.5 block text-[11px] font-bold"
                style={{ color: EDITORIAL_ACCENT }}
              >
                مأكولات وضيافة
              </span>
            )}
            <h1 className="font-serif-text m-0 text-[40px] font-black leading-[1.05]" style={{ color: EDITORIAL_INK }}>
              تُحضّر بحب
              <br />
              لمناسباتك
            </h1>
            {isCateringMode && (
              <p className="mt-2.5 text-[13.5px] leading-[1.65]" style={{ color: EDITORIAL_MUTED_SOFT }}>
                باقات كاترينج جاهزة لأي مناسبة — اختر باقتك، خصص أطباقك، وسنتولى الباقي حتى تسليم الطلب.
              </p>
            )}
          </div>

          {!isCateringMode && (
            <div
              className="relative mx-5 mb-5 flex items-center pb-2.5 focus-within:outline focus-within:outline-2 focus-within:outline-offset-4"
              style={{ borderBottom: `1.5px solid ${EDITORIAL_INK}` }}
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => changeSearch(e.target.value)}
                aria-label="البحث في القائمة"
                placeholder="ابحث عن وجبتك المفضلة"
                className="min-h-11 min-w-0 flex-1 border-none bg-transparent p-0 text-base outline-none sm:min-h-0 sm:text-[15px]"
                style={{ color: EDITORIAL_INK }}
              />
              {isSearching ? (
                <button
                  type="button"
                  onClick={() => changeSearch("")}
                  aria-label="مسح البحث"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-none bg-transparent p-0 text-xl font-bold leading-none focus-visible:outline focus-visible:outline-2 sm:h-auto sm:w-auto sm:text-[16px]"
                  style={{ color: EDITORIAL_MUTED_FAINTER }}
                >
                  ×
                </button>
              ) : null}
            </div>
          )}

          {isSearching ? (
            <div>
              <h2
                className="mx-5 mb-3.5 text-right text-[13px] font-bold tracking-[0.4px]"
                style={{ color: EDITORIAL_MUTED }}
              >
                {gridSectionLabel}
              </h2>
              {gridItems.length === 0 ? (
                <div className="px-6 py-10 text-center text-[13px]" style={{ color: EDITORIAL_MUTED_FAINTER }}>
                  لا توجد نتائج مطابقة لبحثك
                </div>
              ) : null}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-5 px-5 pb-3">
                {gridItems.map((item) => (
                  <EditorialProductCard
                    key={item.id}
                    item={item}
                    isFlashed={flashId === item.id}
                    onOpen={openProduct}
                    onQuickAdd={quickAdd}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div
                className="sticky z-[6] mt-1.5 py-2.5 backdrop-blur-[8px]"
                style={{ top: 0, background: "oklch(98% 0.003 75 / 0.92)" }}
              >
                <div className="flex gap-2 overflow-x-auto motion-safe:scroll-smooth px-5 pb-0.5">
                  {uiCategories.map((cat) => {
                    const isCateringPill = cat.id === EDITORIAL_CATERING_ID
                    const isActive = isCateringMode ? isCateringPill : !isCateringPill && cat.id === selectedCategory
                    return (
                      <button
                        key={cat.id}
                        ref={(el) => {
                          if (el) categoryPillRefs.current.set(cat.id, el)
                          else categoryPillRefs.current.delete(cat.id)
                        }}
                        type="button"
                        onClick={() => selectCategory(cat.id)}
                        aria-pressed={isActive}
                        className="flex-shrink-0 whitespace-nowrap rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-colors"
                        style={
                          isCateringPill
                            ? {
                                border: `1.5px solid ${EDITORIAL_ACCENT}`,
                                background: isActive ? EDITORIAL_ACCENT : "transparent",
                                color: isActive ? "#fff" : EDITORIAL_ACCENT,
                              }
                            : {
                                border: "1.5px solid transparent",
                                background: isActive ? EDITORIAL_INK : "transparent",
                                color: isActive ? "#fff" : EDITORIAL_MUTED,
                              }
                        }
                      >
                        {cat.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {isCateringMode ? (
                <div key={EDITORIAL_CATERING_ID} className="motion-safe:animate-fade-in">
                  <EditorialCateringLanding
                    onSelectTier={(tierId) => router.push(`/catering/build?tier=${tierId}`)}
                    cardColors={cateringCardColors}
                    photos={cateringPhotosConfig.photos}
                  />
                </div>
              ) : (
                <div key={selectedCategory} className="mt-2.5 px-5 pb-6 motion-safe:animate-fade-in">
                  <h2 className="mb-3.5 text-right text-[13px] font-bold tracking-[0.4px]" style={{ color: EDITORIAL_MUTED }}>
                    {gridSectionLabel}
                  </h2>

                  {isLoading ? (
                    <div className={isBestCategory ? "grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3" : "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5"}>
                      {(isBestCategory ? [1, 2, 3] : [1, 2, 3, 4]).map((i) => (
                        <div
                          key={i}
                          className={cn("motion-safe:animate-pulse", isBestCategory ? "aspect-[4/3] rounded-[24px]" : "aspect-square rounded-[14px]")}
                          style={{ background: EDITORIAL_IMG_BG }}
                        />
                      ))}
                    </div>
                  ) : gridItems.length === 0 ? (
                    <div className="px-6 py-10 text-center text-[13px]" style={{ color: EDITORIAL_MUTED_FAINTER }}>
                      لا توجد أصناف في هذا القسم حاليًا
                    </div>
                  ) : isBestCategory ? (
                    <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
                      {gridItems.map((item) => (
                        <EditorialBestSellerCardP1
                          key={item.id}
                          item={item}
                          isFlashed={flashId === item.id}
                          onOpen={openProduct}
                          onQuickAdd={quickAdd}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-3.5 gap-y-5">
                      {gridItems.map((item) => (
                        <EditorialProductCard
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
              )}
            </div>
          )}
        </div>
      </div>

      {drawerOpen && selectedProduct ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div
            onClick={closeDrawer}
            className="absolute inset-0 motion-safe:animate-fade-in"
            style={{ background: "rgba(15,10,8,0.4)" }}
          />
          <div
            ref={drawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-drawer-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, drawerDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] max-w-[480px] flex-col overflow-hidden rounded-t-[24px] motion-safe:animate-slide-up outline-none"
            style={{ background: EDITORIAL_SURFACE }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div className="relative">
                <div
                  ref={drawerImageRef}
                  className="relative w-full"
                  style={{ aspectRatio: "1.3", background: EDITORIAL_IMG_BG }}
                >
                  <EditorialProductImage src={selectedProduct.image} alt={selectedProduct.name} className="absolute inset-0" />
                </div>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="إغلاق"
                  className="absolute left-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border-none text-[15px] font-bold"
                  style={{ background: "rgba(255,255,255,0.92)", color: EDITORIAL_INK }}
                >
                  ×
                </button>
              </div>
              <div className="px-5 pb-1 pt-[22px] text-right">
                <h2 id="editorial-drawer-title" className="font-serif-text m-0 text-[22px] font-black" style={{ color: EDITORIAL_INK }}>
                  {selectedProduct.name}
                </h2>
                <p className="mt-2 text-[13px] leading-[1.6]" style={{ color: EDITORIAL_MUTED_SOFT }}>
                  {drawerDescription}
                </p>
                <p aria-live="polite" className="mt-3.5 text-[19px] font-extrabold" style={{ color: EDITORIAL_MUTED }}>
                  <PriceWithRiyalLogo value={drawerUnitPrice} />
                </p>
              </div>

              {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).length > 0 ? (
                <fieldset disabled={drawerOutOfStock} className="grid gap-2 px-5 pt-4">
                  <legend className="px-5 pt-3 text-sm font-extrabold">خيارات الطلب</legend>
                  {(drawerHasSingleVariant ? drawerVariantOptions : drawerMultiOptions).map((option) => {
                    const isSelected = drawerIngredients.includes(option.raw)
                    const surcharge = getTrayAddonPrice(option.raw)
                    return (
                      <button
                        key={option.raw}
                        type="button"
                        onClick={() => toggleDrawerIngredient(option.raw)}
                        aria-pressed={isSelected}
                        className="flex min-h-14 items-center gap-3 rounded-2xl px-4 py-2.5 text-right text-sm font-bold motion-safe:transition-colors"
                        style={{
                          border: `1.5px solid ${isSelected ? EDITORIAL_INK : EDITORIAL_BORDER_STRONG}`,
                          background: isSelected ? EDITORIAL_INK : "transparent",
                          color: isSelected ? "#fff" : EDITORIAL_INK,
                        }}
                      >
                        <span className="min-w-0 flex-1">{surcharge ? "مع الصينية" : option.label}</span>
                        {surcharge ? (
                          <span dir="ltr" className="flex shrink-0 items-center gap-1">
                            + <PriceWithRiyalLogo value={surcharge} />
                          </span>
                        ) : drawerHasSingleVariant ? <PriceWithRiyalLogo value={option.price} /> : null}
                        <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-xs">
                          {isSelected ? "✓" : "+"}
                        </span>
                      </button>
                    )
                  })}
                </fieldset>
              ) : null}
            </div>
            <div className="flex flex-shrink-0 items-center gap-3 px-5 pb-[max(1.375rem,env(safe-area-inset-bottom))] pt-4">
              <div
                className="flex items-center gap-3.5 rounded-full px-4 py-2"
                style={{ border: `1.5px solid ${EDITORIAL_BORDER_STRONG}` }}
              >
                <button
                  type="button"
                  onClick={() => setDrawerQty((q) => q + 1)}
                  disabled={drawerOutOfStock}
                  aria-label="زيادة"
                  className="border-none bg-transparent text-[18px] font-black leading-none"
                  style={{ color: EDITORIAL_INK }}
                >
                  +
                </button>
                <span className="min-w-[16px] text-center text-[15px] font-extrabold">{drawerQty}</span>
                <button
                  type="button"
                  onClick={() => setDrawerQty((q) => Math.max(1, q - 1))}
                  disabled={drawerOutOfStock}
                  aria-label="تقليل"
                  className="border-none bg-transparent text-[18px] font-black leading-none"
                  style={{ color: EDITORIAL_INK }}
                >
                  –
                </button>
              </div>
              <button
                type="button"
                onClick={addFromDrawer}
                disabled={drawerOutOfStock || Boolean(drawerNeedsOption)}
                className="flex h-[50px] flex-1 items-center justify-center gap-2 rounded-full border-none text-[15px] font-extrabold text-white disabled:cursor-default"
                style={{ background: drawerOutOfStock || drawerNeedsOption ? EDITORIAL_MUTED : EDITORIAL_INK }}
              >
                {drawerOutOfStock ? SOLD_OUT_LABEL : drawerNeedsOption ? "اختر أحد الخيارات" : (
                  <>{editingCartKey === null ? "أضف إلى السلة" : "حفظ التعديلات"} · <PriceWithRiyalLogo value={drawerTotal} /></>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {cartOpen ? (
        <div className="fixed inset-0 z-50" dir="rtl">
          <div
            onClick={() => setCartOpen(false)}
            className="absolute inset-0 motion-safe:animate-fade-in"
            style={{ background: "rgba(15,10,8,0.4)" }}
          />
          <div
            ref={cartDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-cart-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, cartDialogRef.current)}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[calc(100dvh-max(0.75rem,env(safe-area-inset-top)))] max-w-[480px] flex-col overflow-hidden rounded-t-[24px] motion-safe:animate-slide-up outline-none"
            style={{ background: EDITORIAL_SURFACE }}
          >
            <div className="flex flex-shrink-0 items-center justify-between px-5 pb-3 pt-5">
              <h2 id="editorial-cart-title" className="m-0 text-[16px] font-extrabold" style={{ color: EDITORIAL_INK }}>
                سلتك
              </h2>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent text-[16px] font-bold"
                style={{ color: EDITORIAL_INK }}
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-1.5">
              {cartItems.length > 0 ? (
                <div className="flex flex-col">
                  {cartItems.map((ci) => {
                    const product = menuItems.find((item) => item.id === ci.id)
                    const canEdit = product && product.inStock !== false && product.ingredients?.length && !isTraySizeVariantItem(product)
                    return (
                      <div
                        key={ci.cartKey}
                        className="flex items-center gap-3 py-3"
                        style={{ borderBottom: `1px solid ${EDITORIAL_BORDER}` }}
                      >
                        <div className="min-w-0 flex-1 text-right">
                          <p className="m-0 text-[13.5px] font-bold" style={{ color: EDITORIAL_INK }}>
                            {ci.name}
                          </p>
                          {ci.selectedIngredients?.length ? (
                            <p className="mt-1 break-words text-[11.5px]" style={{ color: EDITORIAL_MUTED_FAINTER }}>
                              {ci.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                            </p>
                          ) : null}
                          {canEdit ? (
                            <button
                              type="button"
                              onClick={() => editCartItem(ci, product)}
                              aria-label={`تعديل خيارات ${ci.name}`}
                              className="mt-1 min-h-11 rounded-lg border-0 bg-transparent px-1 text-[13px] font-bold underline"
                              style={{ color: EDITORIAL_ACCENT }}
                            >
                              تعديل الخيارات
                            </button>
                          ) : null}
                          <p className="mt-1 text-[12.5px] font-bold" style={{ color: EDITORIAL_MUTED }}>
                            <PriceWithRiyalLogo value={ci.price * ci.quantity} />
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateQuantity(ci.cartKey, ci.quantity + 1)}
                            aria-label="زيادة الكمية"
                            className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[14px] font-black"
                            style={{ color: EDITORIAL_INK }}
                          >
                            +
                          </button>
                          <span className="min-w-[14px] text-center text-[13px] font-extrabold">{ci.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              ci.quantity === 1 ? removeItem(ci.cartKey) : updateQuantity(ci.cartKey, ci.quantity - 1)
                            }
                            aria-label={ci.quantity === 1 ? "حذف العنصر" : "تقليل الكمية"}
                            className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[14px] font-black"
                            style={{ color: ci.quantity === 1 ? "oklch(55% 0.18 25)" : EDITORIAL_INK }}
                          >
                            {ci.quantity === 1 ? "×" : "–"}
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="px-5 py-[50px] text-center text-[13px]" style={{ color: EDITORIAL_MUTED_FAINTER }}>
                  سلتك فارغة، أضف شيئًا لذيذًا
                </div>
              )}
            </div>
            {cartItems.length > 0 ? (
              <div className="flex-shrink-0 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[17px] font-black" style={{ color: EDITORIAL_INK }}>
                    <PriceWithRiyalLogo value={totalPrice} />
                  </span>
                  <span className="text-[13px]" style={{ color: EDITORIAL_MUTED_SOFT }}>
                    المجموع
                  </span>
                </div>
                <button
                  type="button"
                  onClick={checkoutFromAddedPopup}
                  className="h-[50px] w-full rounded-full border-none text-[15px] font-extrabold text-white"
                  style={{ background: EDITORIAL_INK }}
                >
                  تأكيد الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {menuOpen ? (
        <div className="fixed inset-0 z-[60]" dir="rtl">
          <div
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 motion-safe:animate-fade-in"
            style={{ background: "rgba(15,10,8,0.35)" }}
          />
          <div
            ref={menuDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-menu-title"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, menuDialogRef.current)}
            className="absolute inset-y-0 right-0 flex w-[76%] max-w-[290px] flex-col outline-none"
            style={{ background: EDITORIAL_SURFACE }}
          >
            <div className="flex flex-shrink-0 items-center justify-between px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
              <span id="editorial-menu-title" className="font-serif-text text-[16px] font-black" style={{ color: EDITORIAL_INK }}>
                القائمة
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center border-none bg-transparent text-[16px] font-bold"
                style={{ color: EDITORIAL_INK }}
              >
                ×
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5">
              {uiCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  className="block w-full border-none bg-transparent py-3.5 text-right text-[15px] font-semibold"
                  style={{ color: "oklch(20% 0.01 280)", borderBottom: `1px solid ${EDITORIAL_BORDER}` }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            {cartItems.length > 0 ? (
              <div className="flex-shrink-0 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false)
                    checkoutFromAddedPopup()
                  }}
                  className="h-[50px] w-full rounded-full border-none text-[15px] font-extrabold text-white"
                  style={{ background: EDITORIAL_INK }}
                >
                  اتمام الطلب
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

// Opt-in design previews (?homeui=studio|soft|market) - not linked from anywhere in the
// live app, so they're code-split into their own chunk instead of shipping to every visitor.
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

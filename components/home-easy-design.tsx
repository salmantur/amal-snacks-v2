"use client"

import { rememberMenuPosition, restoreMenuPosition } from "@/lib/menu-return"
import Image from "next/image"
import { useRouter, usePathname } from "next/navigation"
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Minus,
  Plus,
  PlusCircle,
  Search,
  ShoppingBag,
  Trash2,
  Truck,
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

// Locked Warm Amal 60-30-10 Palette + Apple-Clean Restraint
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

const WARM_OPTION_DOTS = ["#C23862", "#C9A581", "#7F9479", "#8E7A6E", "#4A4344"]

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

/**
 * Warm Amal Hero Showcase Card directly beneath the Sand Capsule Switcher (Screenshot 2)
 */
const WarmCleanHeroCard = memo(function WarmCleanHeroCard({
  item,
  inCartQty,
  onOpen,
}: {
  item: MenuItem
  inCartQty: number
  onOpen: (item: MenuItem) => void
}) {
  const outOfStock = item.inStock === false

  return (
    <article
      onClick={() => onOpen(item)}
      className={cn(
        "cursor-pointer overflow-hidden rounded-[20px] bg-white p-4 transition-transform duration-200 active:scale-[0.992]",
        outOfStock && "opacity-60"
      )}
      style={{
        border: inCartQty > 0 ? `1.5px solid ${BERRY}` : "1px solid transparent",
        boxShadow: "0 2px 16px rgba(26,23,24,0.04)",
      }}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px]" style={{ background: SAND }}>
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(min-width: 768px) 720px, 92vw"
            quality={84}
            priority
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
            <ImageIcon className="h-9 w-9 opacity-40" />
          </div>
        )}
        {inCartQty > 0 ? (
          <span
            className="absolute end-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-[11.5px] font-bold text-white tabular-nums"
            style={{ background: BERRY }}
          >
            {inCartQty}
          </span>
        ) : null}
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 px-1 text-start">
        <div className="min-w-0 flex-1">
          <span className="block text-[11.5px] font-semibold" style={{ color: BERRY }}>
            الأكثر طلبًا
          </span>
          <h2 className="m-0 mt-0.5 text-[21px] font-bold leading-snug" style={{ color: INK }}>
            {item.name}
          </h2>
          {item.description ? (
            <p className="m-0 mt-1 line-clamp-2 text-[13.5px] font-normal leading-relaxed" style={{ color: MUTED }}>
              {item.description}
            </p>
          ) : null}
        </div>
        <span className="flex-shrink-0 text-[16px] font-bold" style={{ color: INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </span>
      </div>
    </article>
  )
})

/**
 * Warm Amal Borderless 2-Column White Grid Card (Screenshot 3):
 * Floating on #FAF8F5 canvas, airy photo, subtle option dots, quiet eyebrow,
 * crisp 2-line title, bottom-aligned price — zero button clutter.
 */
const WarmCleanGridCard = memo(function WarmCleanGridCard({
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
  const outOfStock = item.inStock === false
  const optionCount = item.ingredients?.length ?? 0
  const isTray = isTraySizeVariantItem(item)
  const hasOptions = isTray || optionCount > 0 || item.category === "trays" || item.category === "eid"
  const dotCount = isTray ? 3 : Math.min(optionCount, 5)

  return (
    <article
      onClick={() => onOpen(item)}
      className={cn(
        "flex cursor-pointer flex-col overflow-hidden rounded-[20px] bg-white p-3.5 transition-transform duration-200 active:scale-[0.985]",
        outOfStock && "opacity-55"
      )}
      style={{
        border: inCartQty > 0 ? `1.5px solid ${BERRY}` : "1px solid transparent",
        boxShadow: "0 2px 14px rgba(26,23,24,0.035)",
      }}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl" style={{ background: SAND }}>
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(min-width: 768px) 240px, 44vw"
            quality={82}
            priority={priority}
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
            <ImageIcon className="h-7 w-7 opacity-40" />
          </div>
        )}

        {inCartQty > 0 ? (
          <span
            className="absolute end-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold tabular-nums text-white"
            style={{ background: BERRY }}
          >
            {inCartQty}
          </span>
        ) : null}

        {outOfStock ? (
          <span className="absolute inset-x-0 bottom-0 bg-[#1A1718]/80 py-1 text-center text-[11px] font-semibold text-white">
            غير متوفر
          </span>
        ) : null}
      </div>

      {dotCount > 1 ? (
        <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
          {Array.from({ length: dotCount }).map((_, idx) => (
            <span
              key={idx}
              className="h-2.5 w-2.5 rounded-full"
              style={{
                background: WARM_OPTION_DOTS[idx % WARM_OPTION_DOTS.length],
                boxShadow: "inset 0 1px 1px rgba(0,0,0,0.12)",
              }}
            />
          ))}
          {optionCount > 5 ? (
            <span className="text-[10px] font-medium" style={{ color: MUTED }}>
              +
            </span>
          ) : null}
        </div>
      ) : (
        <div className="mt-2.5" />
      )}

      <div className="mt-2 flex flex-1 flex-col text-start">
        {hasOptions ? (
          <span className="mb-0.5 text-[11px] font-semibold" style={{ color: BERRY }}>
            خيارات متعددة
          </span>
        ) : isBestSeller ? (
          <span className="mb-0.5 text-[11px] font-semibold" style={{ color: BERRY }}>
            الأكثر طلبًا
          </span>
        ) : null}

        <h3 className="m-0 line-clamp-2 text-[14.5px] font-bold leading-[1.38]" style={{ color: INK }}>
          {item.name}
        </h3>

        <p className="m-0 mt-auto pt-3 text-[14px] font-semibold" style={{ color: INK }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>
      </div>
    </article>
  )
})

/**
 * Mid-Grid Full-Width Editorial Spotlight Card (Screenshot 3)
 */
function WarmEditorialSpotlight({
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
      className="col-span-2 cursor-pointer overflow-hidden rounded-[20px] bg-white px-5 pb-5 pt-6 text-start transition-transform duration-200 active:scale-[0.992] sm:col-span-3"
      style={{ boxShadow: "0 2px 16px rgba(26,23,24,0.04)" }}
    >
      <p className="m-0 text-[12px] font-semibold" style={{ color: MUTED }}>
        كاترينج المناسبات
      </p>
      <h2 className="m-0 mt-1.5 text-[23px] font-bold leading-[1.22] sm:text-[27px]" style={{ color: INK }}>
        سفرة تبيّض الوجه.
        <br />
        جاهزة من أول دقيقة.
      </h2>
      <span
        className="mt-2.5 inline-flex items-center gap-0.5 text-[13.5px] font-semibold"
        style={{ color: BERRY }}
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
              className="relative aspect-[4/4.6] overflow-hidden rounded-xl"
              style={{ background: SAND }}
            >
              <Image
                src={url}
                alt={`ضيافة مناسبات أمل سناك ${idx + 1}`}
                fill
                sizes="(min-width: 768px) 240px, 32vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
      ) : null}
    </article>
  )
}

/**
 * Pure White Airy Product Sheet + Stacked Dual CTAs (Screenshot 4)
 * Rendered in locked Warm Amal 60-30-10 tokens.
 */
function WarmCleanProductSheet({
  item,
  onClose,
  onAdded,
  onExpressCheckout,
}: {
  item: MenuItem | null
  onClose: () => void
  onAdded: () => void
  onExpressCheckout: () => void
}) {
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [selectedOptions, setSelectedOptions] = useState<string[]>([])
  const [showDeliveryInfo, setShowDeliveryInfo] = useState(false)
  const [showPickupInfo, setShowPickupInfo] = useState(false)
  const sheetRef = useDialogA11y(Boolean(item), (open) => {
    if (!open) onClose()
  })

  useEffect(() => {
    if (!item) return
    setQuantity(1)
    setShowDeliveryInfo(false)
    setShowPickupInfo(false)
    const opts = item.ingredients || []
    const effLimit = getEffectiveItemLimit(item)
    const firstRaw = opts[0]
    if (effLimit === 1 && firstRaw && !getTrayAddonPrice(firstRaw)) {
      setSelectedOptions([parseVariantOption(firstRaw, item.price).label])
    } else {
      setSelectedOptions([])
    }
  }, [item])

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

  const commitItem = (express: boolean) => {
    if (outOfStock) return
    const finalSelections =
      isSingleChoice && selectedOptions.length === 0 && parsedOptions[0]
        ? [parsedOptions[0].parsed.label]
        : selectedOptions
    const finalPrice =
      hasVariantPrices && finalSelections[0]
        ? (parsedOptions.find((o) => o.parsed.label === finalSelections[0])?.parsed.price ?? unitPrice)
        : unitPrice
    addItem({ ...item, price: finalPrice }, quantity, finalSelections)
    onClose()
    if (express) {
      onExpressCheckout()
    } else {
      onAdded()
    }
  }

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/45 backdrop-blur-sm md:items-center md:p-4"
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
        className="flex max-h-[calc(100dvh-max(0.5rem,env(safe-area-inset-top)))] w-full max-w-[500px] flex-col overflow-hidden rounded-t-[26px] bg-white outline-none md:rounded-[26px]"
        style={{ fontFamily: FONT_STACK, color: INK }}
      >
        {/* Minimal Sheet Sub-Header */}
        <div
          className="flex h-12 flex-shrink-0 items-center justify-between border-b bg-white/95 px-5 backdrop-blur-xl"
          style={{ borderColor: LINE }}
        >
          <h2 className="m-0 truncate text-[17px] font-bold" style={{ color: INK }}>
            {item.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-11 w-11 -me-2 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: INK }}
          >
            <ChevronDown className="h-5 w-5" strokeWidth={1.7} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px]" style={{ background: SAND }}>
            {item.image ? (
              <Image src={item.image} alt={item.name} fill sizes="460px" quality={84} className="object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
                <ImageIcon className="h-10 w-10 opacity-40" />
              </div>
            )}
          </div>

          <div className="mt-5 flex items-baseline justify-between gap-3 text-start">
            <h3 className="m-0 text-[21px] font-bold leading-snug" style={{ color: INK }}>
              {item.name}
            </h3>
            <span aria-live="polite" className="flex-shrink-0 text-[20px] font-bold" style={{ color: INK }}>
              <PriceWithRiyalLogo value={unitPrice} />
            </span>
          </div>

          {item.description ? (
            <p className="m-0 mt-2 text-start text-[14px] leading-relaxed" style={{ color: MUTED }}>
              {item.description}
            </p>
          ) : null}

          {parsedOptions.length > 0 ? (
            <fieldset className="mt-5 grid gap-2.5 border-none p-0">
              <legend className="mb-2.5 p-0 text-[15px] font-bold" style={{ color: INK }}>
                اختر خيارك
              </legend>
              {parsedOptions.map(({ raw, parsed }) => {
                const selected = selectedOptions.includes(parsed.label)
                const addonPrice = !hasVariantPrices ? getTrayAddonPrice(parsed.label) : 0
                return (
                  <button
                    key={raw}
                    type="button"
                    onClick={() => toggleOption(parsed.label)}
                    aria-pressed={selected}
                    className="flex min-h-[58px] w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-start transition-all"
                    style={{
                      background: selected ? BLUSH : SURFACE,
                      border: selected ? `1.5px solid ${BERRY}` : `1px solid ${LINE}`,
                      color: INK,
                    }}
                  >
                    <span className="min-w-0 flex-1 text-[15px] font-semibold">
                      {addonPrice > 0 ? "مع الصينية" : parsed.label}
                    </span>
                    <span className="shrink-0 text-[14px] font-semibold" style={{ color: selected ? BERRY : INK }}>
                      {hasVariantPrices ? (
                        <PriceWithRiyalLogo value={parsed.price} />
                      ) : addonPrice > 0 ? (
                        <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums">
                          + <PriceWithRiyalLogo value={addonPrice} />
                        </span>
                      ) : selected ? (
                        "محدد ✓"
                      ) : null}
                    </span>
                  </button>
                )
              })}
            </fieldset>
          ) : null}

          {/* Single Crisp Hairline Divider (Screenshot 4) */}
          <div className="my-6 h-px" style={{ background: LINE }} />

          {/* Clean Delivery & Pickup Block with Inline ⊕ Triggers */}
          <div className="space-y-4 text-start text-[14px]">
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.6} style={{ color: INK }} />
              <div className="min-w-0 flex-1">
                <p className="m-0 font-bold" style={{ color: INK }}>التوصيل:</p>
                <p className="m-0 mt-0.5 font-normal" style={{ color: INK }}>متاح اليوم</p>
                <p className="m-0 font-normal" style={{ color: MUTED }}>الدمام، الخبر، الظهران</p>
                <button
                  type="button"
                  onClick={() => setShowDeliveryInfo((v) => !v)}
                  className="mt-1 inline-flex min-h-[32px] items-center gap-1 border-none bg-transparent p-0 text-[13.5px] font-medium"
                  style={{ color: BERRY }}
                >
                  <span>عرض مناطق ورسوم التوصيل</span>
                  <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
                {showDeliveryInfo ? (
                  <p className="m-0 mt-1.5 rounded-xl p-3 text-[12.5px] leading-relaxed" style={{ background: CANVAS, color: MUTED }}>
                    غرب الدمام ٣٠ ﷼ · شرق الدمام ٣٥ ﷼ · الظهران والراكة ٤٠ ﷼ · الخبر ٥٠ ﷼ · العزيزية ٦٠ ﷼. التوصيل مجاني لجميع باقات الكاترينج.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShoppingBag className="mt-0.5 h-5 w-5 flex-shrink-0" strokeWidth={1.6} style={{ color: INK }} />
              <div className="min-w-0 flex-1">
                <p className="m-0 font-bold" style={{ color: INK }}>الاستلام من المحل:</p>
                <button
                  type="button"
                  onClick={() => setShowPickupInfo((v) => !v)}
                  className="mt-0.5 inline-flex min-h-[32px] items-center gap-1 border-none bg-transparent p-0 text-[13.5px] font-medium"
                  style={{ color: BERRY }}
                >
                  <span>تفاصيل أوقات الاستلام</span>
                  <PlusCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
                {showPickupInfo ? (
                  <p className="m-0 mt-1.5 rounded-xl p-3 text-[12.5px] leading-relaxed" style={{ background: CANVAS, color: MUTED }}>
                    بدون رسوم توصيل · الفطور ٨–١١ صباحًا (الطلب قبل ١:٠٠ ص) · الغداء والعشاء ٣–١٠ مساءً.
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          {/* Quantity Row */}
          <div className="mt-6 flex items-center justify-between gap-3">
            <span className="text-[14.5px] font-semibold" style={{ color: MUTED }}>
              الكمية
            </span>
            <div className="flex h-11 items-center gap-1 rounded-xl px-1" style={{ background: SAND }}>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="زيادة"
                className="flex h-10 w-10 items-center justify-center rounded-lg border-none bg-white"
                style={{ color: INK }}
              >
                <Plus className="h-4 w-4" strokeWidth={2.2} />
              </button>
              <span className="min-w-7 text-center text-[15px] font-bold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="إنقاص"
                className="flex h-10 w-10 items-center justify-center rounded-lg border-none bg-white"
                style={{ color: INK }}
              >
                <Minus className="h-4 w-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* Stacked Dual Full-Width CTAs (Screenshot 4: #1A1718 Express + #C23862 Primary) */}
          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => commitItem(true)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[15.5px] font-semibold text-white transition-opacity active:opacity-90 disabled:opacity-45"
              style={{ background: INK }}
            >
              <span>{outOfStock ? "غير متوفر" : "اطلب الآن — إتمام سريع"}</span>
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => commitItem(false)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[15.5px] font-semibold text-white transition-opacity active:opacity-90 disabled:opacity-45"
              style={{ background: BERRY }}
            >
              {outOfStock ? (
                "غير متوفر"
              ) : (
                <>
                  <span>أضف إلى السلة</span>
                  <span aria-hidden="true">·</span>
                  <PriceWithRiyalLogo value={lineTotal} />
                </>
              )}
            </button>
          </div>

          {/* Calm Reassurance Note */}
          <div className="mt-6 text-start">
            <p className="m-0 text-[13.5px] font-bold" style={{ color: INK }}>
              هل تحتاج وقتًا للتفكير؟
            </p>
            <p className="mt-1 text-[13px] leading-relaxed" style={{ color: MUTED }}>
              تُحفظ اختياراتك تلقائيًا في السلة لتعود إليها وتعدلها في أي وقت قبل تأكيد الطلب.
            </p>
          </div>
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
      className="fixed inset-0 z-[210] flex items-end justify-center bg-black/45 backdrop-blur-sm md:items-center md:p-4"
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
        className="flex max-h-[88dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-[26px] bg-white md:rounded-[26px]"
        style={{ fontFamily: FONT_STACK, color: INK }}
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
            className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: INK }}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <ShoppingBag className="h-10 w-10 opacity-30" style={{ color: MUTED }} />
              <p className="m-0 text-[16px] font-bold" style={{ color: MUTED }}>
                السلة فارغة
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: LINE }}>
              {items.map((cartItem: CartItem) => (
                <div key={cartItem.cartKey} className="flex items-center gap-3.5 py-4">
                  <div
                    className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl"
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
                    {cartItem.selectedIngredients?.length ? (
                      <p className="m-0 mt-0.5 truncate text-[12px]" style={{ color: MUTED }}>
                        {cartItem.selectedIngredients.map((s) => (s.includes("||") ? s.split("||")[0] : s)).join("، ")}
                      </p>
                    ) : null}
                    <p className="m-0 mt-1 text-[14.5px] font-bold" style={{ color: INK }}>
                      <PriceWithRiyalLogo value={cartItem.price * cartItem.quantity} />
                    </p>
                  </div>

                  <div className="flex flex-shrink-0 items-center gap-1 rounded-xl p-1" style={{ background: SAND }}>
                    <button
                      type="button"
                      onClick={() => updateQuantity(cartItem.cartKey, cartItem.quantity + 1)}
                      aria-label="زيادة"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border-none bg-white"
                      style={{ color: INK }}
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.2} />
                    </button>
                    <span className="min-w-6 text-center text-[15px] font-bold tabular-nums">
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
                      className="flex h-9 w-9 items-center justify-center rounded-lg border-none bg-white"
                      style={{ color: cartItem.quantity <= 1 ? BERRY : INK }}
                    >
                      {cartItem.quantity <= 1 ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" strokeWidth={2.2} />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 ? (
          <div
            className="flex-shrink-0 border-t bg-white px-5 pt-4"
            style={{ borderColor: LINE, paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
          >
            <div className="mb-3.5 flex items-center justify-between">
              <span className="text-[16px] font-semibold" style={{ color: MUTED }}>الإجمالي</span>
              <span className="text-[21px] font-bold" style={{ color: INK }}>
                <PriceWithRiyalLogo value={totalPrice} />
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[16px] font-bold text-white"
              style={{ background: BERRY }}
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
  const { items: cartItems, totalItems, totalPrice } = useCart()

  const isCateringRoute = pathname === "/catering"
  const [activeCategory, setActiveCategory] = useState<string>(isCateringRoute ? CATERING_ID : BEST_ID)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const categoryStripRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const menuDialogRef = useDialogA11y(menuOpen, setMenuOpen)

  useEffect(() => {
    setActiveCategory(isCateringRoute ? CATERING_ID : BEST_ID)
  }, [isCateringRoute])

  useEffect(() => {
    restoreMenuPosition()
  }, [])

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
    window.setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 1600)
  }, [])

  const bestSellers = useMemo(
    () => getBestSellerCandidates(menuItems, bestSellerOrder),
    [menuItems, bestSellerOrder]
  )
  const bestSellerIds = useMemo(() => new Set(bestSellers.slice(0, 8).map((i) => i.id)), [bestSellers])

  const categories = useMemo<TapCategory[]>(() => {
    const dynamicCats: TapCategory[] = dbCategories
      .filter((cat: Category) => cat.isVisible !== false)
      .map((cat: Category) => ({
        id: cat.id,
        label: cat.label,
        dbCategories: cat.dbCategories?.length ? cat.dbCategories : [cat.id],
      }))
    return [
      { id: BEST_ID, label: "الأكثر طلبًا" },
      { id: CATERING_ID, label: "كاترينج المناسبات" },
      ...dynamicCats,
    ]
  }, [dbCategories])

  const categoryThumbnails = useMemo(() => {
    const map = new Map<string, string>()
    const bestImg = bestSellers.find((i) => i.image)?.image ?? menuItems.find((i) => i.image)?.image
    if (bestImg) map.set(BEST_ID, bestImg)
    const cateringImg = cateringPhotosConfig.photos.find((p): p is string => Boolean(p))
    if (cateringImg) map.set(CATERING_ID, cateringImg)
    for (const cat of categories) {
      if (cat.id === BEST_ID || cat.id === CATERING_ID) continue
      const match =
        menuItems.find((i) => i.image && i.inStock !== false && (cat.dbCategories || []).includes(i.category)) ??
        menuItems.find((i) => i.image && (cat.dbCategories || []).includes(i.category))
      if (match?.image) map.set(cat.id, match.image)
    }
    return map
  }, [bestSellers, menuItems, categories, cateringPhotosConfig.photos])

  useEffect(() => {
    const strip = categoryStripRef.current
    const pill = strip?.querySelector<HTMLButtonElement>(`[data-cat-id="${activeCategory}"]`)
    if (strip && pill) {
      const bounds = strip.getBoundingClientRect()
      const button = pill.getBoundingClientRect()
      strip.scrollBy({
        left: button.left + button.width / 2 - bounds.left - bounds.width / 2,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      })
    }
  }, [activeCategory])

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of cartItems) {
      map.set(entry.id, (map.get(entry.id) ?? 0) + entry.quantity)
    }
    return map
  }, [cartItems])

  const isSearching = searchQuery.trim().length > 0

  const displayedItems = useMemo(() => {
    const trimmed = searchQuery.trim()
    if (trimmed) return smartFilterMenuItems(menuItems, trimmed)
    if (activeCategory === BEST_ID) return bestSellers
    if (activeCategory === CATERING_ID) return []
    const cat = categories.find((c) => c.id === activeCategory)
    if (!cat?.dbCategories) return menuItems
    return menuItems.filter((item) => cat.dbCategories?.includes(item.category))
  }, [activeCategory, bestSellers, categories, menuItems, searchQuery])

  const isBestView = !isSearching && activeCategory === BEST_ID
  const heroItem = isBestView ? displayedItems[0] : undefined
  const gridItems = isBestView ? displayedItems.slice(1) : displayedItems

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

  const handleGoCheckout = useCallback(() => {
    setBagOpen(false)
    setMenuOpen(false)
    rememberMenuPosition()
    router.push("/checkout?design=easy")
  }, [router])

  const selectCategory = useCallback((id: string) => {
    setSearchQuery("")
    setActiveCategory(id)
    setMenuOpen(false)
  }, [])

  const scrollCategories = (dir: 1 | -1) => {
    categoryStripRef.current?.scrollBy({ left: dir * 220, behavior: "smooth" })
  }

  const showCateringView = !isSearching && activeCategory === CATERING_ID
  const activeCatLabel = categories.find((c) => c.id === activeCategory)?.label ?? "أمل سناك"
  const floatingTitle = isSearching ? "نتائج البحث" : activeCategory === BEST_ID ? "أمل سناك" : activeCatLabel

  return (
    <div
      dir="rtl"
      className="min-h-dvh pb-[calc(5.5rem+env(safe-area-inset-bottom))]"
      style={{ background: CANVAS, color: INK, fontFamily: FONT_STACK }}
    >
      {/* Seamless Borderless Warm Top Bar (Screenshot 1) */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl"
        style={{ background: "rgba(250,248,245,0.9)" }}
      >
        <div className="mx-auto flex h-12 max-w-4xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => selectCategory(BEST_ID)}
            className="border-none bg-transparent p-0 text-[18px] font-bold"
            style={{ color: INK }}
          >
            أمل سناك
          </button>

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                if (showCateringView) setActiveCategory(BEST_ID)
                window.setTimeout(() => {
                  searchInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
                  searchInputRef.current?.focus()
                }, 40)
              }}
              aria-label="التركيز على البحث"
              className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: INK }}
            >
              <Search className="h-[18px] w-[18px]" strokeWidth={1.65} />
            </button>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label="فتح السلة"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: INK }}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.65} />
              {totalItems > 0 ? (
                <span
                  className="absolute bottom-2 end-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full px-1 text-[10px] font-bold text-white tabular-nums"
                  style={{ background: INK }}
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
                <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: INK }} />
                <span className="h-[1.4px] w-[16px] rounded-full" style={{ background: INK }} />
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Floating Frosted Warm Glass Section Pill (Screenshot 3) */}
      <div className="sticky top-12 z-30 mx-auto max-w-4xl px-4 pb-2 pt-1">
        <div
          className="flex items-center justify-between gap-3 rounded-2xl px-4 py-2 backdrop-blur-xl"
          style={{
            background: "rgba(255,255,255,0.88)",
            border: `1px solid ${LINE}`,
            boxShadow: "0 4px 20px rgba(26,23,24,0.04)",
          }}
        >
          <span className="truncate text-[15.5px] font-bold" style={{ color: INK }}>
            {floatingTitle}
          </span>
          <button
            type="button"
            onClick={() => selectCategory(showCateringView ? BEST_ID : CATERING_ID)}
            className="flex h-8 flex-shrink-0 items-center justify-center rounded-full border-none px-3.5 text-[12.5px] font-semibold text-white transition-opacity active:opacity-85"
            style={{ background: BERRY }}
          >
            {showCateringView ? "القائمة اليومية" : "الباقات"}
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 pt-2.5">
        {/* Borderless Floating Visual Chapter Nav (restored from d3c3458) */}
        {!isSearching ? (
          <div className="relative -mx-4 py-3">
            <button
              type="button"
              onClick={() => scrollCategories(1)}
              aria-label="الأقسام السابقة"
              className="absolute start-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/90 shadow-sm sm:flex"
              style={{ color: MUTED }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCategories(-1)}
              aria-label="الأقسام التالية"
              className="absolute end-1 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border-none bg-white/90 shadow-sm sm:flex"
              style={{ color: MUTED }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div
              ref={categoryStripRef}
              data-category-strip
              className="flex gap-5 overflow-x-auto px-5 pb-1 motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {categories.map((cat) => {
                const isCatering = cat.id === CATERING_ID
                const active = activeCategory === cat.id
                const thumbSrc = categoryThumbnails.get(cat.id)
                return (
                  <button
                    key={cat.id}
                    data-cat-id={cat.id}
                    type="button"
                    aria-label={cat.label}
                    aria-pressed={active}
                    onClick={() => selectCategory(cat.id)}
                    className="flex w-[76px] flex-shrink-0 flex-col items-center gap-2 border-none bg-transparent p-0 text-center transition-transform active:scale-95"
                  >
                    <span
                      className="relative block h-16 w-16 overflow-hidden rounded-[14px] transition-transform"
                      style={{
                        background: SURFACE,
                        boxShadow: "0 2px 10px rgba(26,23,24,0.06)",
                        transform: active ? "scale(1.04)" : "none",
                      }}
                    >
                      {thumbSrc ? (
                        <Image src={thumbSrc} alt="" fill sizes="64px" className="object-cover" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center" style={{ color: MUTED }}>
                          <ImageIcon className="h-6 w-6 opacity-40" aria-hidden="true" />
                        </span>
                      )}
                    </span>
                    <span
                      className="line-clamp-2 w-full pb-1 text-[12px] leading-[1.3]"
                      style={{
                        color: active ? INK : MUTED,
                        fontWeight: active ? 700 : 500,
                        borderBottom: active ? `2px solid ${BERRY}` : "2px solid transparent",
                      }}
                    >
                      {cat.label}
                    </span>
                    {cat.id === BEST_ID ? (
                      <span aria-hidden="true" className="-mt-1 text-[10.5px] font-semibold" style={{ color: BERRY }}>
                        الأكثر
                      </span>
                    ) : isCatering ? (
                      <span aria-hidden="true" className="-mt-1 text-[10.5px] font-semibold" style={{ color: BERRY }}>
                        جديد
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {/* Whisper-Quiet Borderless Search Pill (16px font + E2E textbox role) */}
        {!showCateringView ? (
          <div className="mt-3">
            <div
              className="flex h-11 items-center gap-2.5 rounded-full bg-white/90 px-4 transition-shadow focus-within:bg-white focus-within:ring-2 focus-within:ring-[#C23862]/20"
              style={{ boxShadow: "0 1px 6px rgba(26,23,24,0.03)" }}
            >
              <Search className="h-4 w-4 flex-shrink-0" style={{ color: MUTED }} aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في أمل سناك..."
                aria-label="البحث في القائمة"
                className="h-full min-w-0 flex-1 border-none bg-transparent p-0 text-base font-normal outline-none placeholder:text-[#6B6566]"
                style={{ color: INK }}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="مسح البحث"
                  className="flex h-11 w-11 -me-2.5 items-center justify-center rounded-full border-none bg-transparent"
                  style={{ color: MUTED }}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Content: Catering Tiers or Borderless 2-Column Warm White Grid */}
        {showCateringView ? (
          <section className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {CATERING_TIERS.map((tier, tierIdx) => {
              const photo = cateringPhotosConfig.photos[tierIdx] ?? cateringPhotosConfig.photos[0]
              const guestsText = tier.guestLabel ? `${tier.guestLabel} ضيف` : `${tier.guestMin}–${tier.guestMax} ضيف`
              return (
                <article
                  key={tier.id}
                  className="flex flex-col overflow-hidden rounded-[20px] bg-white"
                  style={{ boxShadow: "0 2px 16px rgba(26,23,24,0.04)" }}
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
                  <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="m-0 text-[19px] font-bold">{tier.label}</h3>
                        <span className="text-[18px] font-bold" style={{ color: INK }}>
                          <PriceWithRiyalLogo value={tier.price.toLocaleString("ar-SA")} />
                        </span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: SAND, color: INK }}>
                          {guestsText}
                        </span>
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: SAND, color: INK }}>
                          {tier.mainDishCount} سخانات
                        </span>
                        <span className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={{ background: GREEN_SOFT, color: GREEN }}>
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
          <div className="mt-4 space-y-3.5">
            <div className="aspect-[4/3.5] animate-pulse rounded-[20px] bg-white/80" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-64 animate-pulse rounded-[20px] bg-white/80" />
              ))}
            </div>
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="mt-12 rounded-[20px] bg-white px-6 py-12 text-center">
            <p className="m-0 text-[16px] font-bold" style={{ color: MUTED }}>
              لا توجد نتائج
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="mt-3 h-11 rounded-[14px] border-none px-5 text-[14px] font-bold text-white"
                style={{ background: INK }}
              >
                عرض الكل
              </button>
            ) : null}
          </div>
        ) : (
          <div className="mt-3.5 space-y-3.5">
            {heroItem ? (
              <WarmCleanHeroCard
                item={heroItem}
                inCartQty={cartQtyById.get(heroItem.id) ?? 0}
                onOpen={handleOpenItem}
              />
            ) : null}

            <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {gridItems.slice(0, 4).map((item, idx) => (
                <WarmCleanGridCard
                  key={item.id}
                  item={item}
                  inCartQty={cartQtyById.get(item.id) ?? 0}
                  isBestSeller={bestSellerIds.has(item.id)}
                  onOpen={handleOpenItem}
                  priority={idx < 2}
                />
              ))}

              {!isSearching && gridItems.length >= 2 ? (
                <WarmEditorialSpotlight
                  photos={cateringPhotosConfig.photos}
                  onOpenCatering={() => selectCategory(CATERING_ID)}
                />
              ) : null}

              {gridItems.slice(4).map((item) => (
                <WarmCleanGridCard
                  key={item.id}
                  item={item}
                  inCartQty={cartQtyById.get(item.id) ?? 0}
                  isBestSeller={bestSellerIds.has(item.id)}
                  onOpen={handleOpenItem}
                />
              ))}
            </section>
          </div>
        )}
      </main>

      {/* Compact Floating Checkout Pill (Only When Cart Has Items) */}
      {totalItems > 0 ? (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4"
          style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
        >
          <div
            className="pointer-events-auto flex w-full max-w-[440px] items-center gap-2 rounded-full bg-white/95 p-1.5 shadow-[0_14px_34px_-10px_rgba(26,23,24,0.22)] backdrop-blur-xl"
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
              style={{ background: BERRY }}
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

      <WarmCleanProductSheet
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onAdded={() => showToast("تمت الإضافة إلى السلة ✓")}
        onExpressCheckout={handleGoCheckout}
      />

      <TapBagSheet
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        onCheckout={handleGoCheckout}
      />

      {/* Clean Menu Drawer */}
      {menuOpen ? (
        <div className="fixed inset-0 z-[220]" dir="rtl" style={{ fontFamily: FONT_STACK }}>
          <div onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/35 backdrop-blur-sm" />
          <div
            ref={menuDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="الأقسام"
            tabIndex={-1}
            onKeyDown={(e) => trapFocusOnTab(e, menuDialogRef.current)}
            className="absolute inset-y-0 start-0 flex w-[82%] max-w-[320px] flex-col bg-white outline-none"
          >
            <div
              className="flex items-center justify-between border-b px-5 pb-3.5 pt-[max(1.25rem,env(safe-area-inset-top))]"
              style={{ borderColor: LINE }}
            >
              <span className="text-[18px] font-bold" style={{ color: INK }}>
                الأقسام
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="إغلاق"
                className="flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent"
                style={{ color: INK }}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => selectCategory(cat.id)}
                    className="flex min-h-12 w-full items-center justify-between border-0 border-b bg-transparent text-start text-[16px]"
                    style={{
                      borderColor: LINE,
                      color: isActive ? BERRY : INK,
                      fontWeight: isActive ? 700 : 500,
                    }}
                  >
                    <span className="flex items-center gap-2">
                      {isActive ? <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" /> : null}
                      <span>{cat.label}</span>
                    </span>
                    <ChevronLeft className="h-4 w-4" style={{ color: MUTED }} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
            {totalItems > 0 ? (
              <div
                className="border-t px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5"
                style={{ borderColor: LINE }}
              >
                <button
                  type="button"
                  onClick={handleGoCheckout}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-[14px] border-none text-[15px] font-bold text-white"
                  style={{ background: BERRY }}
                >
                  <span>إتمام الطلب</span>
                  <span aria-hidden="true">·</span>
                  <PriceWithRiyalLogo value={totalPrice} />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

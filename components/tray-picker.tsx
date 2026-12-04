"use client"

import { useMemo, useRef, useState } from "react"
import Image from "next/image"
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react"
import { useCart, type MenuItem } from "@/components/cart-provider"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { trackStorefrontEvent } from "@/lib/storefront-events"
import type { PreviewDesignMode } from "@/lib/preview-design"
import {
  TRAY_ITEMS,
  TRAY_REQUIRED,
  parseVariantOption,
  getTraySizeChipLabel,
  getTraySizeOrder,
  getMenuStorageBase,
  normalizeMenuImageSrc,
  extractPieceCount,
} from "@/lib/tray-configurator"

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'
const ASOS_FONT = "var(--font-asos-sans), var(--font-tajawal), sans-serif"

// Apple tokens
const APPLE_GRAY = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BLUE = "#0071E3"
const APPLE_ORANGE = "#BF4800"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_BORDER_STRONG = "#86868B"
const APPLE_GREEN = "#1E6B45"
const APPLE_GREEN_TINT = "#ECF6F0"

// ASOS white light-mode tokens
const ASOS_INK = "#111111"
const ASOS_MUTED = "#66666E"
const ASOS_SURFACE = "#F5F5F7"
const ASOS_PILL = "#EFEFF2"
const ASOS_BORDER = "#E5E5E8"
const ASOS_BORDER_STRONG = "#D4D4D8"
const ASOS_GREEN = "#018849"

type TrayFilterGroup = "all" | "fried" | "sandwiches" | "pastries"

const FILTER_TABS: { id: TrayFilterGroup; label: string }[] = [
  { id: "all", label: "الكل" },
  { id: "fried", label: "مقالي ومقبلات" },
  { id: "sandwiches", label: "ساندوتشات" },
  { id: "pastries", label: "معجنات" },
]

// Classify each real TRAY_ITEMS entry into a clear scanning group (zero invented items)
function getTrayItemGroup(ar: string): Exclude<TrayFilterGroup, "all"> {
  if (
    ar.includes("ساندوتش") ||
    ar.includes("شاورما") ||
    ar.includes("برجر") ||
    ar.includes("تورتيلا")
  ) {
    return "sandwiches"
  }
  if (ar.includes("معجنات") || ar.includes("مطبق")) {
    return "pastries"
  }
  return "fried"
}

// 1-tap balanced crowd-pleaser preset (7 exact indices in TRAY_ITEMS):
// كبة (0), سبرنق رول (1), معجنات جبن (3), ميني ساندوتش حلومي (4), ميني شاورما (5), ورق عنب (6), مسخن (10)
const CHEF_MIX_INDICES = [0, 1, 3, 4, 5, 6, 10] as const

interface TrayPickerProps {
  item: MenuItem
  design?: PreviewDesignMode
  onBack: () => void
  onAdded?: () => void
}

function getPreviousIndex(current: number, total: number): number {
  return (current - 1 + total) % total
}

function getNextIndex(current: number, total: number): number {
  return (current + 1) % total
}

export function TrayPicker({ item, design = "apple", onBack, onAdded }: TrayPickerProps) {
  const isAsos = design === "asos"
  const { addItem } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [sizeIndex, setSizeIndex] = useState(0)
  const [picked, setPicked] = useState<Record<number, boolean>>({})
  const [activeFilter, setActiveFilter] = useState<TrayFilterGroup>("all")
  const [imgIndex, setImgIndex] = useState(0)
  const [addedFeedback, setAddedFeedback] = useState(false)
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null)
  const itemsSectionRef = useRef<HTMLDivElement | null>(null)

  const sizeOptions = useMemo(
    () =>
      (item.ingredients || [])
        .map((raw) => ({ raw, parsed: parseVariantOption(raw, item.price) }))
        .sort((a, b) => getTraySizeOrder(a.parsed.label) - getTraySizeOrder(b.parsed.label)),
    [item.ingredients, item.price]
  )

  const indexedItems = useMemo(
    () => TRAY_ITEMS.map((snack, index) => ({ ...snack, index, group: getTrayItemGroup(snack.ar) })),
    []
  )

  const visibleItems = useMemo(
    () => (activeFilter === "all" ? indexedItems : indexedItems.filter((entry) => entry.group === activeFilter)),
    [activeFilter, indexedItems]
  )

  const menuStorageBase = getMenuStorageBase(item.image || "")
  const allImages = Array.from(
    new Set(
      [item.image, ...(item.images || [])]
        .map((img) => normalizeMenuImageSrc(String(img || ""), menuStorageBase))
        .filter((img): img is string => Boolean(img))
    )
  )

  const safeSizeIndex = Math.min(sizeIndex, Math.max(0, sizeOptions.length - 1))
  const selectedSize = sizeOptions[safeSizeIndex]
  const piecesTotal = selectedSize ? extractPieceCount(selectedSize.parsed.label) : ""
  const piecesPerItem = piecesTotal ? Math.round(Number(piecesTotal) / TRAY_REQUIRED) : null

  const pickedEntries = useMemo(
    () => indexedItems.filter((entry) => Boolean(picked[entry.index])),
    [indexedItems, picked]
  )
  const pickedCount = pickedEntries.length
  const full = pickedCount >= TRAY_REQUIRED
  const remaining = Math.max(0, TRAY_REQUIRED - pickedCount)
  const outOfStock = item.inStock === false

  const totalUnitPrice = selectedSize?.parsed.price ?? item.price
  const grandTotal = totalUnitPrice * quantity

  function togglePick(index: number) {
    setNudgeMessage(null)
    setPicked((prev) => {
      const isOn = !!prev[index]
      if (isOn) {
        const next = { ...prev }
        delete next[index]
        return next
      }
      if (Object.values(prev).filter(Boolean).length >= TRAY_REQUIRED) {
        setNudgeMessage(`اكتملت الـ ${TRAY_REQUIRED} أصناف — أزل صنفًا من الأعلى لتبديله`)
        return prev
      }
      return { ...prev, [index]: true }
    })
  }

  function applyChefMix() {
    setNudgeMessage(null)
    const next: Record<number, boolean> = {}
    for (const idx of CHEF_MIX_INDICES) {
      if (idx < TRAY_ITEMS.length) next[idx] = true
    }
    setPicked(next)
  }

  function clearAllPicks() {
    setNudgeMessage(null)
    setPicked({})
  }

  function handlePrimaryAction() {
    if (outOfStock || addedFeedback) return
    if (!full) {
      setNudgeMessage(`اختر ${remaining} أصناف إضافية لإكمال الصينية`)
      itemsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }
    const pickedKeys = pickedEntries.map((snack) => `${snack.ar}||${snack.en}`)
    const selections = [selectedSize?.parsed.label ?? "", ...pickedKeys].filter(Boolean)
    addItem({ ...item, price: totalUnitPrice }, quantity, selections)
    trackStorefrontEvent("product_added_to_cart", {
      productId: item.id,
      category: item.category,
      quantity,
      selectionsCount: selections.length,
      totalPrice: grandTotal,
    })
    setAddedFeedback(true)
    window.setTimeout(() => onAdded?.(), 550)
  }

  const currentImage = allImages[imgIndex] || null

  // Shared visual tokens driven by active design (Apple vs ASOS White)
  const accent = isAsos ? ASOS_INK : APPLE_BLUE
  const ctaReadyBg = isAsos ? ASOS_GREEN : APPLE_BLUE
  const successColor = isAsos ? ASOS_GREEN : APPLE_GREEN
  const ink = isAsos ? ASOS_INK : APPLE_INK
  const muted = isAsos ? ASOS_MUTED : APPLE_MUTED
  const surface = isAsos ? ASOS_SURFACE : APPLE_GRAY
  const borderSoft = isAsos ? ASOS_BORDER : APPLE_BORDER_SOFT
  const borderStrong = isAsos ? ASOS_BORDER_STRONG : APPLE_BORDER_STRONG
  const cardRadius = isAsos ? "" : "rounded-[12px]"
  const pillRadius = isAsos ? "rounded-full" : "rounded-full"
  const ctaRadius = isAsos ? "" : "rounded-[10px]"

  return (
    <div
      dir="rtl"
      className="flex h-full min-h-0 flex-col bg-white"
      style={{ fontFamily: isAsos ? ASOS_FONT : APPLE_FONT, color: ink }}
    >
      {/* Top Bar — Clean sticky header with back button, product title, and live unit price */}
      <header
        className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl"
        style={{ borderColor: borderSoft, background: "rgba(255,255,255,0.94)" }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: accent }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <span
            className={cn("truncate text-[16px]", isAsos ? "font-extrabold" : "font-semibold")}
            style={{ color: ink }}
          >
            {item.name}
          </span>
        </div>

        <span
          className={cn("flex-shrink-0 text-[14px]", isAsos ? "font-extrabold" : "font-semibold")}
          style={{ color: ink }}
        >
          <PriceWithRiyalLogo value={totalUnitPrice} />
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* Compact Hero Gallery (leaves room above the fold so Step 1 is immediately clear!) */}
        <div className="bg-white">
          <div className="relative aspect-[16/10] w-full overflow-hidden" style={{ background: surface }}>
            {currentImage ? (
              <Image src={currentImage} alt={item.name} fill sizes="520px" quality={80} className="object-cover" priority />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[#D2D2D7]">
                <ShoppingBag className="h-10 w-10" />
              </div>
            )}

            {allImages.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getPreviousIndex(i, allImages.length))}
                  aria-label="الصورة السابقة"
                  className="absolute end-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/88 text-[#1D1D1F] shadow-sm backdrop-blur-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getNextIndex(i, allImages.length))}
                  aria-label="الصورة التالية"
                  className="absolute start-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/88 text-[#1D1D1F] shadow-sm backdrop-blur-sm"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            ) : null}
          </div>

          {allImages.length > 1 ? (
            <div className={cn("mt-1.5 grid grid-cols-3 gap-1", isAsos && "px-4 pt-1.5")}>
              {allImages.slice(0, 3).map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImgIndex(idx)}
                  aria-label={`صورة ${idx + 1}`}
                  className="relative aspect-[16/10] overflow-hidden border-none p-0"
                  style={{
                    background: surface,
                    outline: idx === imgIndex ? `2px solid ${accent}` : "none",
                    outlineOffset: -2,
                  }}
                >
                  <Image src={url} alt="" fill sizes="175px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Crystal-Clear Intro Explaining How the Tray Works in 1 Second */}
        <div className="px-5 pb-2 pt-5 text-start">
          {item.isFeatured ? (
            <span
              className="mb-1 block text-[12px] font-semibold"
              style={{ color: isAsos ? ASOS_MUTED : APPLE_ORANGE }}
            >
              الأكثر طلبًا
            </span>
          ) : null}
          <h1
            className={cn("m-0 text-[25px] leading-[1.18]", isAsos ? "font-extrabold" : "font-semibold")}
            style={{ color: ink }}
          >
            {item.name}
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: muted }}>
            اختر حجم الصينية ثم حدد {TRAY_REQUIRED} أصناف على ذوقك
            {piecesPerItem ? ` (${piecesPerItem} قطعة من كل صنف).` : "."}
          </p>
          {outOfStock ? (
            <p className="mt-2 text-xs font-semibold text-[#C93400]">نفذت الكمية حاليًا</p>
          ) : null}
        </div>

        {/* =============================================================== */}
        {/* STEP 1: CHOOSE SIZE (Crystal-clear pieces + per-flavor + price) */}
        {/* =============================================================== */}
        {sizeOptions.length > 0 ? (
          <section className="px-5 pt-5">
            <div className="mb-3 flex items-center gap-2 text-start">
              <span
                className={cn(
                  "flex h-6 w-6 flex-shrink-0 items-center justify-center text-[12px] font-bold text-white tabular-nums",
                  !isAsos && "rounded-full"
                )}
                style={{ background: accent }}
              >
                1
              </span>
              <h2 className={cn("m-0 text-[16px]", isAsos ? "font-extrabold" : "font-semibold")} style={{ color: ink }}>
                اختر الحجم{" "}
                <span className="font-normal" style={{ color: muted }}>
                  (القطع لكل صنف)
                </span>
              </h2>
            </div>

            <div className="grid gap-2.5">
              {sizeOptions.map((option, index) => {
                const on = index === safeSizeIndex
                const pieces = extractPieceCount(option.parsed.label)
                const perFlavor = pieces ? Math.round(Number(pieces) / TRAY_REQUIRED) : null
                return (
                  <button
                    key={option.raw}
                    type="button"
                    onClick={() => setSizeIndex(index)}
                    aria-pressed={on}
                    className={cn(
                      "flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3 text-start transition-all",
                      cardRadius
                    )}
                    style={{
                      background: on && isAsos ? ASOS_SURFACE : "#FFFFFF",
                      border: on ? `2px solid ${accent}` : `1px solid ${borderStrong}`,
                      color: ink,
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full"
                        style={
                          on
                            ? { background: accent, color: "#FFFFFF" }
                            : { border: `1.5px solid ${borderStrong}`, color: "transparent" }
                        }
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                      <div>
                        <span className={cn("block text-[15.5px]", isAsos ? "font-extrabold" : "font-semibold")} style={{ color: ink }}>
                          {getTraySizeChipLabel(option.parsed.label)}
                          {pieces ? (
                            <span className="ms-1.5 text-[13px] font-normal tabular-nums" style={{ color: muted }}>
                              · {pieces} قطعة
                            </span>
                          ) : null}
                        </span>
                        {perFlavor ? (
                          <span className="mt-0.5 block text-[12.5px] font-normal tabular-nums" style={{ color: muted }}>
                            {perFlavor} قطعة من كل صنف × {TRAY_REQUIRED} أصناف
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <span className={cn("shrink-0 text-[15.5px]", isAsos ? "font-extrabold" : "font-semibold")} style={{ color: ink }}>
                      <PriceWithRiyalLogo value={option.parsed.price} />
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ) : null}

        {/* =============================================================== */}
        {/* STEP 2: PICK 7 FLAVORS (Sticky Tray Bar + 1-Tap Mix + Filters)  */}
        {/* =============================================================== */}
        <section ref={itemsSectionRef} className="mt-7 border-t pt-5" style={{ borderColor: borderSoft }}>
          {/* Sticky Live Tray Progress & Quick-Remove Slots */}
          <div
            className="sticky top-0 z-20 border-b px-5 pb-3.5 pt-2 backdrop-blur-xl"
            style={{ background: "rgba(255,255,255,0.96)", borderColor: borderSoft }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-start">
                <span
                  className={cn(
                    "flex h-6 w-6 flex-shrink-0 items-center justify-center text-[12px] font-bold text-white tabular-nums",
                    !isAsos && "rounded-full"
                  )}
                  style={{ background: full ? successColor : accent }}
                >
                  {full ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : "2"}
                </span>
                <h2 className={cn("m-0 text-[16px]", isAsos ? "font-extrabold" : "font-semibold")} style={{ color: ink }}>
                  اختر {TRAY_REQUIRED} أصناف
                </h2>
              </div>

              <span
                role="status"
                aria-live="polite"
                className="text-[12.5px] font-semibold tabular-nums"
                style={{ color: full ? successColor : accent }}
              >
                {full ? `مكتملة (${TRAY_REQUIRED} من ${TRAY_REQUIRED}) ✓` : `اخترت ${pickedCount} من ${TRAY_REQUIRED}`}
              </span>
            </div>

            {/* 7-Segment Visual Step Progress Bar */}
            <div className="mt-2.5 grid grid-cols-7 gap-1" aria-hidden="true">
              {Array.from({ length: TRAY_REQUIRED }).map((_, i) => (
                <span
                  key={i}
                  className={cn("h-1.5 transition-colors", !isAsos && "rounded-full")}
                  style={{
                    background: i < pickedCount ? (full ? successColor : accent) : borderSoft,
                  }}
                />
              ))}
            </div>

            {/* Live Selected Chips (Always Visible — 1-Tap to Remove Any Pick) */}
            {pickedCount > 0 ? (
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {pickedEntries.map((entry) => (
                  <button
                    key={entry.en}
                    type="button"
                    onClick={() => togglePick(entry.index)}
                    aria-label={`إزالة ${entry.ar}`}
                    className={cn(
                      "inline-flex h-8 flex-shrink-0 items-center gap-1 border px-2.5 text-[11.5px] font-semibold",
                      pillRadius
                    )}
                    style={{
                      background: full ? APPLE_GREEN_TINT : surface,
                      borderColor: full ? "#CBE6D6" : borderSoft,
                      color: full ? successColor : ink,
                    }}
                  >
                    <span>{entry.ar}</span>
                    <X className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : null}

            {nudgeMessage ? (
              <p className="m-0 mt-2 text-start text-[12px] font-semibold" style={{ color: isAsos ? "#DC2626" : APPLE_ORANGE }}>
                {nudgeMessage}
              </p>
            ) : null}
          </div>

          {/* 1-Tap Chef Mix Preset + Clear All Helper Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-3.5">
            <button
              type="button"
              onClick={applyChefMix}
              className={cn(
                "inline-flex min-h-10 items-center gap-1.5 border px-3.5 text-[12.5px] font-semibold transition-colors active:scale-[0.98]",
                pillRadius
              )}
              style={{
                background: surface,
                borderColor: borderSoft,
                color: ink,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: accent }} aria-hidden="true" />
              <span>تشكيلة الأكثر طلبًا (تعبئة سريعة)</span>
            </button>

            {pickedCount > 0 ? (
              <button
                type="button"
                onClick={clearAllPicks}
                className="inline-flex min-h-10 items-center gap-1 border-none bg-transparent px-2 text-[12.5px] font-medium"
                style={{ color: muted }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>مسح الكل</span>
              </button>
            ) : null}
          </div>

          {/* Category Filter Chips (Breaks 20 items into effortless bite-size groups!) */}
          <div className="flex gap-2 overflow-x-auto px-5 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {FILTER_TABS.map((tab) => {
              const active = activeFilter === tab.id
              const tabCount =
                tab.id === "all"
                  ? indexedItems.length
                  : indexedItems.filter((e) => e.group === tab.id).length
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveFilter(tab.id)}
                  aria-pressed={active}
                  className={cn(
                    "flex h-10 flex-shrink-0 items-center gap-1.5 border-none px-3.5 text-[12.5px] transition-colors",
                    pillRadius,
                    isAsos ? "font-bold" : "font-medium"
                  )}
                  style={
                    active
                      ? { background: ink, color: "#FFFFFF" }
                      : { background: isAsos ? ASOS_PILL : APPLE_GRAY, color: ink }
                  }
                >
                  <span>{tab.label}</span>
                  <span className="text-[11px] opacity-70 tabular-nums">({tabCount})</span>
                </button>
              )
            })}
          </div>

          {/* Spacious 2-Column Flavor Cards (Zero cramped 3-col text truncation!) */}
          <div className="grid grid-cols-2 gap-2.5 px-5 pb-6 pt-3.5">
            {visibleItems.map((snack) => {
              const isOn = !!picked[snack.index]
              const locked = full && !isOn
              return (
                <button
                  key={snack.en}
                  type="button"
                  onClick={() => togglePick(snack.index)}
                  aria-pressed={isOn}
                  className={cn(
                    "flex min-h-[54px] items-center justify-between gap-2 px-3.5 py-2.5 text-start transition-all",
                    cardRadius,
                    locked && "opacity-40"
                  )}
                  style={{
                    background: isOn && isAsos ? ASOS_SURFACE : "#FFFFFF",
                    border: isOn ? `2px solid ${accent}` : `1px solid ${borderStrong}`,
                    color: ink,
                  }}
                >
                  <span className={cn("min-w-0 flex-1 text-[13.5px] leading-snug", isOn ? "font-semibold" : "font-medium")}>
                    {snack.ar}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-5 w-5 flex-shrink-0 items-center justify-center transition-colors",
                      !isAsos && "rounded-full"
                    )}
                    style={
                      isOn
                        ? { background: accent, color: "#FFFFFF" }
                        : { border: `1.5px solid ${borderStrong}`, color: "transparent" }
                    }
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Quiet Delivery & Pickup Reassurance */}
        <div className="space-y-2.5 px-5 py-5 text-start text-[13px]" style={{ background: surface }}>
          <div className="flex items-center gap-2.5">
            <Truck className="h-4 w-4 flex-shrink-0" strokeWidth={1.6} style={{ color: ink }} />
            <span style={{ color: muted }}>
              <strong className="font-semibold" style={{ color: ink }}>التوصيل:</strong> الدمام، الخبر، الظهران حسب الموعد المختار
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 flex-shrink-0" strokeWidth={1.6} style={{ color: ink }} />
            <span style={{ color: muted }}>
              <strong className="font-semibold" style={{ color: ink }}>الاستلام من المحل:</strong> بدون رسوم توصيل
            </span>
          </div>
        </div>
      </div>

      {/* Sticky Action Bar — Total + Qty + Smart Guided CTA */}
      <div
        className="flex-shrink-0 border-t bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        style={{ borderColor: borderSoft }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <div className="text-start">
            <span className="block text-[11.5px]" style={{ color: muted }}>
              {selectedSize ? `${getTraySizeChipLabel(selectedSize.parsed.label)}${piecesTotal ? ` · ${piecesTotal} قطعة` : ""}` : ""}
            </span>
            <span className={cn("block text-[21px]", isAsos ? "font-extrabold" : "font-semibold")} style={{ color: ink }}>
              <PriceWithRiyalLogo value={grandTotal} />
            </span>
          </div>

          <div
            className={cn("flex h-11 items-center bg-white px-1", !isAsos && "rounded-[10px]")}
            style={{ border: `1px solid ${borderStrong}` }}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="زيادة الكمية"
              style={{ color: ink }}
            >
              <Plus className="h-4 w-4" />
            </button>
            <span className="min-w-5 text-center text-[15px] font-semibold tabular-nums" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="تقليل الكمية"
              style={{ color: ink }}
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={outOfStock || addedFeedback}
          className={cn(
            "flex h-[50px] w-full items-center justify-center gap-2 border-none text-[15.5px] transition-all disabled:cursor-not-allowed",
            ctaRadius,
            isAsos ? "font-extrabold" : "font-normal"
          )}
          style={{
            background: outOfStock
              ? surface
              : addedFeedback
                ? successColor
                : full
                  ? ctaReadyBg
                  : surface,
            color: outOfStock || !full ? ink : "#FFFFFF",
            border: !outOfStock && !full ? `1px solid ${borderStrong}` : "none",
          }}
        >
          {addedFeedback ? (
            "تمت الإضافة إلى السلة ✓"
          ) : outOfStock ? (
            "نفذت الكمية"
          ) : !full ? (
            `اختر ${remaining} ${remaining === 1 ? "صنف" : "أصناف"} للمتابعة`
          ) : (
            <>
              أضف إلى السلة · <PriceWithRiyalLogo value={grandTotal} />
            </>
          )}
        </button>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShoppingBag,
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
const EASY_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'

type TrayStyleId = "apple" | "berry" | "easy"

// Perfected Apple Human Interface Tokens
const APPLE_WHITE = "#FFFFFF"
const APPLE_GRAY = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BLUE = "#0071E3"
const APPLE_BORDER = "#D2D2D7"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_GREEN = "#1E6B45"

// Signature Warm Berry Tokens (Locked 60-30-10 Amal Palette)
const BERRY_CANVAS = "#FAF8F5"
const BERRY_SAND = "#F2EDE4"
const BERRY_INK = "#1A1718"
const BERRY_MUTED = "#6B6566"
const BERRY_ACCENT = "#C23862"
const BERRY_BLUSH = "#FDF1F4"
const BERRY_BLUSH_BORDER = "#E8B5C4"
const BERRY_BORDER = "#E5DFD6"
const BERRY_GREEN = "#2E6F52"
const BERRY_GREEN_SOFT = "#EEF6F2"

// Senior-Friendly AAA High-Contrast Warm Paper Tokens
const EASY_CANVAS = "#FFFDF9"
const EASY_SURFACE = "#F4EFE6"
const EASY_INK = "#111111"
const EASY_MUTED = "#4A4543"
const EASY_BORDER = "#CFC6B8"
const EASY_BERRY = "#A82B52"
const EASY_BLUSH = "#FDF1F4"
const EASY_GREEN = "#19613D"
const EASY_GREEN_SOFT = "#EAF6EF"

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
  const { addItem } = useCart()
  const [styleId, setStyleId] = useState<TrayStyleId>(() => (design === "easy" ? "easy" : "apple"))
  const [quantity, setQuantity] = useState(1)
  const [sizeIndex, setSizeIndex] = useState(0)
  const [picked, setPicked] = useState<Record<number, boolean>>({})
  const [imgIndex, setImgIndex] = useState(0)
  const [addedFeedback, setAddedFeedback] = useState(false)
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null)

  useEffect(() => {
    setStyleId((current) => {
      if (design === "easy") return "easy"
      return current === "easy" ? "apple" : current
    })
  }, [design])

  const isApple = styleId === "apple"
  const isEasy = styleId === "easy"

  const sizeOptions = useMemo(
    () =>
      (item.ingredients || [])
        .map((raw) => ({ raw, parsed: parseVariantOption(raw, item.price) }))
        .sort((a, b) => getTraySizeOrder(a.parsed.label) - getTraySizeOrder(b.parsed.label)),
    [item.ingredients, item.price]
  )

  const indexedItems = useMemo(
    () => TRAY_ITEMS.map((snack, index) => ({ ...snack, index })),
    []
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

  const pickedEntries = useMemo(
    () => indexedItems.filter((entry) => Boolean(picked[entry.index])),
    [indexedItems, picked]
  )
  const pickedCount = pickedEntries.length
  const full = pickedCount >= TRAY_REQUIRED
  const remaining = Math.max(0, TRAY_REQUIRED - pickedCount)
  const outOfStock = item.inStock === false
  const progressPercent = Math.min(100, Math.round((pickedCount / TRAY_REQUIRED) * 100))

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

  function clearAllPicks() {
    setNudgeMessage(null)
    setPicked({})
  }

  function handleAddToCart() {
    if (outOfStock || !full || addedFeedback) return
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

  // Clean 3-option style switcher bar (Apple Minimal vs Warm Berry vs Easy Senior)
  const styleSwitcher = (
    <div
      className="flex flex-shrink-0 items-center justify-center gap-2 border-b px-3 py-2"
      style={{
        background: isEasy ? EASY_SURFACE : isApple ? APPLE_GRAY : BERRY_SAND,
        borderColor: isEasy ? EASY_BORDER : isApple ? APPLE_BORDER_SOFT : BERRY_BORDER,
      }}
      role="group"
      aria-label="نمط نافذة الصينية"
    >
      <div
        className="inline-flex rounded-full p-0.5"
        style={{ background: isApple ? "rgba(0,0,0,0.06)" : "rgba(26,23,24,0.08)" }}
      >
        <button
          type="button"
          onClick={() => setStyleId("apple")}
          aria-pressed={styleId === "apple"}
          className="flex h-8 items-center gap-1.5 rounded-full border-none px-3 text-[12px] font-semibold transition-all"
          style={
            styleId === "apple"
              ? { background: APPLE_WHITE, color: APPLE_INK, boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
              : { background: "transparent", color: isEasy ? EASY_MUTED : BERRY_MUTED }
          }
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: APPLE_BLUE }} />
          <span>أبل مينيمال</span>
        </button>
        <button
          type="button"
          onClick={() => setStyleId("berry")}
          aria-pressed={styleId === "berry"}
          className="flex h-8 items-center gap-1.5 rounded-full border-none px-3 text-[12px] font-semibold transition-all"
          style={
            styleId === "berry"
              ? { background: APPLE_WHITE, color: BERRY_ACCENT, boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
              : { background: "transparent", color: isEasy ? EASY_MUTED : APPLE_MUTED }
          }
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: BERRY_ACCENT }} />
          <span>توتي دافئ</span>
        </button>
        <button
          type="button"
          onClick={() => setStyleId("easy")}
          aria-pressed={styleId === "easy"}
          className="flex h-8 items-center gap-1.5 rounded-full border-none px-3 text-[12px] font-semibold transition-all"
          style={
            styleId === "easy"
              ? { background: APPLE_WHITE, color: EASY_GREEN, boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
              : { background: "transparent", color: isApple ? APPLE_MUTED : BERRY_MUTED }
          }
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: EASY_GREEN }} />
          <span>سهل ومريح</span>
        </button>
      </div>
    </div>
  )

  // Ultra-minimal single-row floating Add-to-Bag bar — ONLY appears once 7/7 items are chosen!
  // Zero fixed bottom wall while browsing & picking flavors.
  const floatingReadyBar = full && !outOfStock ? (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4"
      style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
    >
      <div
        className={cn(
          "pointer-events-auto flex w-full max-w-[460px] items-center gap-2 p-1.5 backdrop-blur-2xl motion-safe:animate-slide-up",
          isEasy ? "rounded-[20px] p-2" : "rounded-full"
        )}
        style={{
          background: isEasy ? "#FFFFFF" : isApple ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.96)",
          border: isEasy ? `2px solid ${EASY_GREEN}` : `1px solid ${isApple ? APPLE_BORDER_SOFT : BERRY_BORDER}`,
          boxShadow: "0 12px 32px -8px rgba(0,0,0,0.24)",
        }}
      >
        <div
          className={cn(
            "flex flex-shrink-0 items-center px-0.5",
            isEasy ? "h-12 rounded-[14px]" : "h-11 rounded-full"
          )}
          style={{ background: isEasy ? EASY_SURFACE : isApple ? APPLE_GRAY : BERRY_SAND }}
        >
          <button
            type="button"
            onClick={() => setQuantity((q) => q + 1)}
            className={cn(
              "flex items-center justify-center border-none bg-transparent",
              isEasy ? "h-12 w-11 rounded-[12px]" : "h-11 w-9 rounded-full"
            )}
            aria-label="زيادة الكمية"
            style={{ color: isEasy ? EASY_INK : isApple ? APPLE_INK : BERRY_ACCENT }}
          >
            <Plus className={isEasy ? "h-5 w-5" : "h-4 w-4"} strokeWidth={2.2} />
          </button>
          <span
            className={cn(
              "min-w-6 text-center tabular-nums",
              isEasy ? "text-[17px] font-extrabold" : "text-[14px] font-semibold"
            )}
            style={{ color: isEasy ? EASY_INK : isApple ? APPLE_INK : BERRY_INK }}
            aria-live="polite"
          >
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className={cn(
              "flex items-center justify-center border-none bg-transparent",
              isEasy ? "h-12 w-11 rounded-[12px]" : "h-11 w-9 rounded-full"
            )}
            aria-label="تقليل الكمية"
            style={{ color: isEasy ? EASY_INK : isApple ? APPLE_INK : BERRY_ACCENT }}
          >
            <Minus className={isEasy ? "h-5 w-5" : "h-4 w-4"} strokeWidth={2.2} />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={addedFeedback}
          className={cn(
            "flex min-w-0 flex-1 items-center justify-center gap-2 border-none px-4 text-white transition-colors",
            isEasy
              ? "h-12 rounded-[14px] text-[16px] font-extrabold"
              : isApple
                ? "h-11 rounded-full text-[14.5px] font-medium"
                : "h-11 rounded-full text-[14.5px] font-bold"
          )}
          style={{
            background: addedFeedback
              ? isEasy
                ? EASY_GREEN
                : isApple
                  ? APPLE_GREEN
                  : BERRY_GREEN
              : isEasy
                ? EASY_GREEN
                : isApple
                  ? APPLE_BLUE
                  : BERRY_ACCENT,
          }}
        >
          {addedFeedback ? (
            "تمت الإضافة ✓"
          ) : (
            <>
              <span>أضف إلى السلة</span>
              <span aria-hidden="true">·</span>
              <PriceWithRiyalLogo value={grandTotal} />
            </>
          )}
        </button>
      </div>
    </div>
  ) : null

  // =========================================================================
  // STYLE 3: EASY SENIOR-FRIENDLY (AAA Contrast, Large Step Cards, Clear Text)
  // =========================================================================
  if (isEasy) {
    return (
      <div
        dir="rtl"
        className="relative flex h-full min-h-0 flex-col"
        style={{ background: EASY_CANVAS, color: EASY_INK, fontFamily: EASY_FONT }}
      >
        <header
          className="flex min-h-[60px] flex-shrink-0 items-center justify-between gap-3 border-b px-4 py-2"
          style={{ background: "#FFFFFF", borderColor: EASY_BORDER }}
        >
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-11 flex-shrink-0 items-center gap-1 rounded-[12px] px-3 text-[15px] font-bold"
            style={{ background: EASY_SURFACE, border: `1.5px solid ${EASY_BORDER}`, color: EASY_INK }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            <span>رجوع</span>
          </button>

          <h1 className="m-0 min-w-0 flex-1 truncate text-center text-[18px] font-extrabold" style={{ color: EASY_INK }}>
            {item.name}
          </h1>

          <span
            className="flex-shrink-0 rounded-[12px] px-3 py-1.5 text-[15px] font-extrabold"
            style={{ background: EASY_BLUSH, border: `1.5px solid ${EASY_BERRY}`, color: EASY_BERRY }}
          >
            <PriceWithRiyalLogo value={totalUnitPrice} />
          </span>
        </header>

        {styleSwitcher}

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          {/* Warm Framed Photo */}
          <div className="px-4 pt-4">
            <div
              className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px]"
              style={{ background: EASY_SURFACE, border: `1.5px solid ${EASY_BORDER}` }}
            >
              {currentImage ? (
                <Image src={currentImage} alt={item.name} fill sizes="520px" quality={84} className="object-cover" priority />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center" style={{ color: EASY_MUTED }}>
                  <ShoppingBag className="h-12 w-12" />
                </div>
              )}

              {allImages.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => getPreviousIndex(i, allImages.length))}
                    aria-label="الصورة السابقة"
                    className="absolute end-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#111111] shadow-md"
                    style={{ border: `1.5px solid ${EASY_BORDER}` }}
                  >
                    <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => getNextIndex(i, allImages.length))}
                    aria-label="الصورة التالية"
                    className="absolute start-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#111111] shadow-md"
                    style={{ border: `1.5px solid ${EASY_BORDER}` }}
                  >
                    <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {outOfStock ? (
            <p className="m-0 px-4 pt-4 text-start text-[16px] font-extrabold" style={{ color: EASY_BERRY }}>
              هذا الصنف غير متوفر حاليًا
            </p>
          ) : null}

          {/* Step 1 — Large Full-Width Size Cards (Effortless to read & tap) */}
          {sizeOptions.length > 0 ? (
            <section className="px-4 pt-5">
              <div className="mb-3 flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold text-white"
                  style={{ background: EASY_BERRY }}
                >
                  1
                </span>
                <h2 className="m-0 text-[20px] font-extrabold" style={{ color: EASY_INK }}>
                  اختر حجم الصينية
                </h2>
              </div>

              <div className="flex flex-col gap-3">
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
                      className="flex min-h-[76px] w-full items-center justify-between gap-3 rounded-[18px] px-4 py-3.5 text-start transition-all"
                      style={{
                        background: on ? EASY_BLUSH : "#FFFFFF",
                        border: on ? `2.5px solid ${EASY_BERRY}` : `1.5px solid ${EASY_BORDER}`,
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          aria-hidden="true"
                          className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
                          style={
                            on
                              ? { background: EASY_BERRY, color: "#FFFFFF" }
                              : { background: "#FFFFFF", border: `2px solid ${EASY_BORDER}`, color: "transparent" }
                          }
                        >
                          <Check className="h-4 w-4" strokeWidth={3} />
                        </span>
                        <div className="min-w-0">
                          <span className="block text-[18px] font-extrabold leading-snug" style={{ color: on ? EASY_BERRY : EASY_INK }}>
                            {getTraySizeChipLabel(option.parsed.label)}
                            {pieces ? ` — ${pieces} قطعة` : ""}
                          </span>
                          {perFlavor ? (
                            <span className="mt-0.5 block text-[14.5px] font-medium tabular-nums" style={{ color: EASY_MUTED }}>
                              {perFlavor} قطعة من كل صنف تختاره
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <span
                        className="flex-shrink-0 rounded-[12px] px-3 py-1.5 text-[17px] font-extrabold"
                        style={{
                          background: on ? EASY_BERRY : EASY_SURFACE,
                          color: on ? "#FFFFFF" : EASY_INK,
                        }}
                      >
                        <PriceWithRiyalLogo value={option.parsed.price} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ) : null}

          {/* Step 2 — Sticky Clear Progress + Large Spacious Flavor Buttons */}
          <section className="mt-6">
            <div
              className="sticky top-0 z-20 border-y-[1.5px] px-4 py-3.5"
              style={{ background: EASY_CANVAS, borderColor: EASY_BORDER }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-[15px] font-extrabold text-white"
                    style={{ background: full ? EASY_GREEN : EASY_BERRY }}
                  >
                    2
                  </span>
                  <h2 className="m-0 text-[19px] font-extrabold" style={{ color: EASY_INK }}>
                    اضغط على {TRAY_REQUIRED} أصناف
                  </h2>
                </div>

                {pickedCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearAllPicks}
                    className="min-h-10 rounded-[10px] px-3 text-[13.5px] font-bold"
                    style={{ background: "#FFFFFF", border: `1.5px solid ${EASY_BORDER}`, color: EASY_MUTED }}
                  >
                    مسح الكل
                  </button>
                ) : null}
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2">
                <span
                  role="status"
                  aria-live="polite"
                  className="text-[15.5px] font-extrabold tabular-nums"
                  style={{ color: full ? EASY_GREEN : EASY_BERRY }}
                >
                  {full
                    ? `ممتاز! اكتملت الصينية (${TRAY_REQUIRED} من ${TRAY_REQUIRED}) ✓`
                    : `اخترت ${pickedCount} من ${TRAY_REQUIRED} — باقي ${remaining}`}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-7 gap-1.5" aria-hidden="true">
                {Array.from({ length: TRAY_REQUIRED }).map((_, i) => (
                  <span
                    key={i}
                    className="h-2.5 rounded-full transition-colors"
                    style={{
                      background: i < pickedCount ? (full ? EASY_GREEN : EASY_BERRY) : EASY_BORDER,
                    }}
                  />
                ))}
              </div>

              {pickedCount > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {pickedEntries.map((entry) => (
                    <button
                      key={entry.en}
                      type="button"
                      onClick={() => togglePick(entry.index)}
                      aria-label={`إزالة ${entry.ar}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-[14px] font-bold"
                      style={{
                        background: full ? EASY_GREEN_SOFT : EASY_BLUSH,
                        border: `1.5px solid ${full ? EASY_GREEN : EASY_BERRY}`,
                        color: full ? EASY_GREEN : EASY_BERRY,
                      }}
                    >
                      <span>{entry.ar}</span>
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}

              {nudgeMessage ? (
                <p
                  className="m-0 mt-2.5 rounded-[12px] px-3 py-2 text-start text-[14.5px] font-bold"
                  style={{ background: EASY_BLUSH, color: EASY_BERRY }}
                >
                  {nudgeMessage}
                </p>
              ) : null}
            </div>

            <div
              className={cn(
                "grid grid-cols-1 gap-3 px-4 pt-4 min-[380px]:grid-cols-2",
                full ? "pb-[calc(6.5rem+env(safe-area-inset-bottom))]" : "pb-[max(2rem,env(safe-area-inset-bottom))]"
              )}
            >
              {indexedItems.map((snack) => {
                const isOn = !!picked[snack.index]
                const locked = full && !isOn
                return (
                  <button
                    key={snack.en}
                    type="button"
                    onClick={() => togglePick(snack.index)}
                    aria-pressed={isOn}
                    className={cn(
                      "flex min-h-[64px] items-center justify-between gap-2.5 rounded-[16px] px-4 py-3 text-start transition-all",
                      locked && "opacity-45"
                    )}
                    style={{
                      background: isOn ? EASY_BLUSH : "#FFFFFF",
                      border: isOn ? `2.5px solid ${EASY_BERRY}` : `1.5px solid ${EASY_BORDER}`,
                      color: isOn ? EASY_BERRY : EASY_INK,
                    }}
                  >
                    <span className="min-w-0 flex-1 text-[16px] font-bold leading-snug">
                      {snack.ar}
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-[10px]"
                      style={
                        isOn
                          ? { background: EASY_BERRY, color: "#FFFFFF" }
                          : { background: "#FFFFFF", border: `2px solid ${EASY_BORDER}`, color: "transparent" }
                      }
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                    </span>
                  </button>
                )
              })}
            </div>

            {!full && !outOfStock ? (
              <p
                className="m-0 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] text-center text-[15.5px] font-bold"
                style={{ color: EASY_MUTED }}
              >
                اختر {remaining} {remaining === 1 ? "صنف إضافي" : "أصناف إضافية"} لتظهر إضافة الصينية للسلة
              </p>
            ) : null}
          </section>
        </div>

        {floatingReadyBar}
      </div>
    )
  }

  // =========================================================================
  // STYLE 1: PERFECTED APPLE DESIGN PRINCIPLE (Minimal, 3-Col Sizes, Full-Screen Scroll)
  // =========================================================================
  if (isApple) {
    return (
      <div
        dir="rtl"
        className="relative flex h-full min-h-0 flex-col bg-white"
        style={{ fontFamily: APPLE_FONT, color: APPLE_INK }}
      >
        <header
          className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b px-5 backdrop-blur-2xl"
          style={{ background: "rgba(255,255,255,0.88)", borderColor: APPLE_BORDER_SOFT }}
        >
          <div className="flex min-w-0 items-center gap-1">
            <button
              type="button"
              onClick={onBack}
              aria-label="رجوع"
              className="-ms-2.5 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent"
              style={{ color: APPLE_BLUE }}
            >
              <ChevronRight className="h-5 w-5" strokeWidth={1.7} />
            </button>
            <h1 className="m-0 truncate text-[17px] font-semibold" style={{ color: APPLE_INK }}>
              {item.name}
            </h1>
          </div>

          <span className="flex-shrink-0 text-[15px] font-normal" style={{ color: APPLE_INK }}>
            <PriceWithRiyalLogo value={totalUnitPrice} />
          </span>
        </header>

        {styleSwitcher}

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          {/* Pure Uncluttered Food Hero */}
          <div className="bg-white">
            <div className="relative aspect-[16/10] w-full overflow-hidden" style={{ background: APPLE_GRAY }}>
              {currentImage ? (
                <Image src={currentImage} alt={item.name} fill sizes="520px" quality={84} className="object-cover" priority />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center" style={{ color: APPLE_BORDER }}>
                  <ShoppingBag className="h-10 w-10" />
                </div>
              )}

              {allImages.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => getPreviousIndex(i, allImages.length))}
                    aria-label="الصورة السابقة"
                    className="absolute end-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1D1D1F] backdrop-blur-md"
                  >
                    <ChevronLeft className="h-4 w-4" strokeWidth={1.7} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIndex((i) => getNextIndex(i, allImages.length))}
                    aria-label="الصورة التالية"
                    className="absolute start-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1D1D1F] backdrop-blur-md"
                  >
                    <ChevronRight className="h-4 w-4" strokeWidth={1.7} />
                  </button>
                </>
              ) : null}
            </div>

            {allImages.length > 1 ? (
              <div className="flex items-center justify-center gap-1.5 pt-2.5">
                {allImages.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setImgIndex(idx)}
                    aria-label={`صورة ${idx + 1}`}
                    className="h-1.5 rounded-full border-none p-0 transition-all"
                    style={{
                      width: idx === imgIndex ? 16 : 6,
                      background: idx === imgIndex ? APPLE_INK : APPLE_BORDER,
                    }}
                  />
                ))}
              </div>
            ) : null}
          </div>

          {outOfStock ? (
            <p className="m-0 px-5 pt-4 text-start text-[13px] font-medium text-[#BF4800]">
              نفذت الكمية حاليًا
            </p>
          ) : null}

          {/* Section 1 — Compact 3-Column Apple Size Cards (Same clean 3-col layout as Warm Berry!) */}
          {sizeOptions.length > 0 ? (
            <section className="px-4 pt-5">
              <div className="mb-3 flex items-baseline justify-between px-1">
                <h2 className="m-0 text-[17px] font-semibold" style={{ color: APPLE_INK }}>
                  الحجم.
                </h2>
                {piecesTotal ? (
                  <span className="text-[12.5px] font-normal tabular-nums" style={{ color: APPLE_MUTED }}>
                    {Math.round(Number(piecesTotal) / TRAY_REQUIRED)} قطعة من كل صنف
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {sizeOptions.map((option, index) => {
                  const on = index === safeSizeIndex
                  const pieces = extractPieceCount(option.parsed.label)
                  return (
                    <button
                      key={option.raw}
                      type="button"
                      onClick={() => setSizeIndex(index)}
                      aria-pressed={on}
                      className="relative flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-[14px] bg-white px-2 py-3 text-center transition-all"
                      style={{
                        border: on ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER}`,
                      }}
                    >
                      {on ? (
                        <span
                          aria-hidden="true"
                          className="absolute end-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-white"
                          style={{ background: APPLE_BLUE }}
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      ) : null}
                      <span className="text-[15px] font-semibold" style={{ color: APPLE_INK }}>
                        {getTraySizeChipLabel(option.parsed.label)}
                      </span>
                      <span className="text-[11.5px] font-normal tabular-nums" style={{ color: APPLE_MUTED }}>
                        {pieces ? `${pieces} قطعة` : option.parsed.label}
                      </span>
                      <span
                        className="mt-0.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium"
                        style={{
                          background: on ? APPLE_BLUE : APPLE_GRAY,
                          color: on ? "#FFFFFF" : APPLE_INK,
                        }}
                      >
                        <PriceWithRiyalLogo value={option.parsed.price} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ) : null}

          {/* Section 2 — Sticky Minimal Apple Selection Header + Calm 2-Col Tiles */}
          <section className="mt-6 border-t" style={{ borderColor: APPLE_BORDER_SOFT }}>
            <div
              className="sticky top-0 z-20 border-b px-5 pb-3 pt-3.5 backdrop-blur-2xl"
              style={{ background: "rgba(255,255,255,0.92)", borderColor: APPLE_BORDER_SOFT }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="m-0 text-[17px] font-semibold leading-snug" style={{ color: APPLE_INK }}>
                  الأصناف.{" "}
                  <span
                    role="status"
                    aria-live="polite"
                    className="tabular-nums"
                    style={{ color: full ? APPLE_GREEN : APPLE_MUTED }}
                  >
                    {full ? "مكتملة ✓" : `اختر ${TRAY_REQUIRED} (${pickedCount}/${TRAY_REQUIRED})`}
                  </span>
                </h2>

                {pickedCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearAllPicks}
                    className="flex-shrink-0 border-none bg-transparent p-0 text-[13px] font-normal"
                    style={{ color: APPLE_BLUE }}
                  >
                    مسح
                  </button>
                ) : null}
              </div>

              <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full" style={{ background: APPLE_BORDER_SOFT }} aria-hidden="true">
                <div
                  className="h-full rounded-full transition-all duration-300 ease-out"
                  style={{
                    width: `${progressPercent}%`,
                    background: full ? APPLE_GREEN : APPLE_BLUE,
                  }}
                />
              </div>

              {pickedCount > 0 ? (
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {pickedEntries.map((entry) => (
                    <button
                      key={entry.en}
                      type="button"
                      onClick={() => togglePick(entry.index)}
                      aria-label={`إزالة ${entry.ar}`}
                      className="inline-flex h-8 flex-shrink-0 items-center gap-1 rounded-full border-none px-3 text-[12px] font-normal transition-opacity active:opacity-70"
                      style={{ background: APPLE_GRAY, color: APPLE_INK }}
                    >
                      <span>{entry.ar}</span>
                      <X className="h-3 w-3" style={{ color: APPLE_MUTED }} aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}

              {nudgeMessage ? (
                <p className="m-0 mt-2 text-start text-[12.5px] font-normal" style={{ color: APPLE_BLUE }}>
                  {nudgeMessage}
                </p>
              ) : null}
            </div>

            <div className={cn("grid grid-cols-2 gap-2.5 px-4 pt-4", full ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))]" : "pb-[max(2rem,env(safe-area-inset-bottom))]")}>
              {indexedItems.map((snack) => {
                const isOn = !!picked[snack.index]
                const locked = full && !isOn
                return (
                  <button
                    key={snack.en}
                    type="button"
                    onClick={() => togglePick(snack.index)}
                    aria-pressed={isOn}
                    className={cn(
                      "flex min-h-[52px] items-center justify-between gap-2 rounded-[12px] bg-white px-3.5 py-2.5 text-start transition-all",
                      locked && "opacity-35"
                    )}
                    style={{
                      border: isOn ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER}`,
                      color: APPLE_INK,
                    }}
                  >
                    <span className={cn("min-w-0 flex-1 text-[14px] leading-snug", isOn ? "font-semibold" : "font-normal")}>
                      {snack.ar}
                    </span>
                    {isOn ? (
                      <Check className="h-4 w-4 flex-shrink-0" strokeWidth={2.2} style={{ color: APPLE_BLUE }} aria-hidden="true" />
                    ) : null}
                  </button>
                )
              })}
            </div>

            {!full && !outOfStock ? (
              <p className="m-0 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center text-[13px] font-normal" style={{ color: APPLE_MUTED }}>
                اختر {remaining} {remaining === 1 ? "صنف إضافي" : "أصناف إضافية"} لتظهر إضافة الطلب للسلة
              </p>
            ) : null}
          </section>
        </div>

        {floatingReadyBar}
      </div>
    )
  }

  // =========================================================================
  // STYLE 2: WARM BERRY (Signature Amal 60-30-10 Palette + Same Minimal Floating CTA)
  // =========================================================================
  return (
    <div
      dir="rtl"
      className="relative flex h-full min-h-0 flex-col"
      style={{
        background: BERRY_CANVAS,
        color: BERRY_INK,
        fontFamily: design === "asos" ? ASOS_FONT : APPLE_FONT,
      }}
    >
      <header
        className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl"
        style={{ background: "rgba(250,248,245,0.95)", borderColor: BERRY_BORDER }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: BERRY_ACCENT }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </button>
          <h1 className="m-0 truncate text-[16px] font-bold" style={{ color: BERRY_INK }}>
            {item.name}
          </h1>
        </div>

        <span
          className="flex-shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold"
          style={{ background: BERRY_BLUSH, color: BERRY_ACCENT }}
        >
          <PriceWithRiyalLogo value={totalUnitPrice} />
        </span>
      </header>

      {styleSwitcher}

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* Inset Rounded Warm Photo Frame */}
        <div className="px-4 pt-4">
          <div
            className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] shadow-[0_14px_30px_-18px_rgba(26,23,24,0.35)]"
            style={{ background: BERRY_SAND }}
          >
            {currentImage ? (
              <Image src={currentImage} alt={item.name} fill sizes="520px" quality={82} className="object-cover" priority />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center" style={{ color: BERRY_MUTED }}>
                <ShoppingBag className="h-10 w-10" />
              </div>
            )}

            {allImages.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getPreviousIndex(i, allImages.length))}
                  aria-label="الصورة السابقة"
                  className="absolute end-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1A1718] shadow-sm backdrop-blur-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getNextIndex(i, allImages.length))}
                  aria-label="الصورة التالية"
                  className="absolute start-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#1A1718] shadow-sm backdrop-blur-sm"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            ) : null}
          </div>

          {allImages.length > 1 ? (
            <div className="mt-2 flex items-center justify-center gap-1.5">
              {allImages.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImgIndex(idx)}
                  aria-label={`صورة ${idx + 1}`}
                  className="h-2 rounded-full border-none p-0 transition-all"
                  style={{
                    width: idx === imgIndex ? 20 : 6,
                    background: idx === imgIndex ? BERRY_ACCENT : BERRY_BORDER,
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>

        {outOfStock ? (
          <p className="m-0 px-5 pt-4 text-start text-xs font-bold" style={{ color: BERRY_ACCENT }}>
            نفذت الكمية حاليًا
          </p>
        ) : null}

        {/* Compact 3-Column Warm Berry Size Cards */}
        {sizeOptions.length > 0 ? (
          <section className="px-4 pt-5">
            <div className="mb-3 flex items-baseline justify-between px-1">
              <h2 className="m-0 text-[16px] font-bold" style={{ color: BERRY_INK }}>
                اختر الحجم
              </h2>
              {piecesTotal ? (
                <span className="text-[12px] font-semibold tabular-nums" style={{ color: BERRY_ACCENT }}>
                  {Math.round(Number(piecesTotal) / TRAY_REQUIRED)} قطعة من كل صنف
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {sizeOptions.map((option, index) => {
                const on = index === safeSizeIndex
                const pieces = extractPieceCount(option.parsed.label)
                return (
                  <button
                    key={option.raw}
                    type="button"
                    onClick={() => setSizeIndex(index)}
                    aria-pressed={on}
                    className="relative flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-[16px] px-2 py-3 text-center transition-all"
                    style={{
                      background: on ? BERRY_BLUSH : APPLE_WHITE,
                      border: on ? `2px solid ${BERRY_ACCENT}` : `1px solid ${BERRY_BORDER}`,
                      boxShadow: on ? "0 8px 20px -12px rgba(194,56,98,0.38)" : "0 2px 6px rgba(0,0,0,0.03)",
                    }}
                  >
                    {on ? (
                      <span
                        aria-hidden="true"
                        className="absolute end-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-white"
                        style={{ background: BERRY_ACCENT }}
                      >
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    ) : null}
                    <span className="text-[15px] font-bold" style={{ color: on ? BERRY_ACCENT : BERRY_INK }}>
                      {getTraySizeChipLabel(option.parsed.label)}
                    </span>
                    <span className="text-[11.5px] font-medium tabular-nums" style={{ color: BERRY_MUTED }}>
                      {pieces ? `${pieces} قطعة` : option.parsed.label}
                    </span>
                    <span
                      className="mt-0.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-bold"
                      style={{
                        background: on ? BERRY_ACCENT : BERRY_SAND,
                        color: on ? "#FFFFFF" : BERRY_INK,
                      }}
                    >
                      <PriceWithRiyalLogo value={option.parsed.price} />
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ) : null}

        {/* Sticky Warm Berry 7-Item Picker */}
        <section className="mt-6">
          <div
            className="sticky top-0 z-20 border-y px-4 pb-3 pt-3 backdrop-blur-xl"
            style={{ background: BERRY_CANVAS, borderColor: BERRY_BORDER }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-[16px] font-bold" style={{ color: BERRY_INK }}>
                اختر {TRAY_REQUIRED} أصناف
              </h2>

              <div className="flex items-center gap-3">
                {pickedCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearAllPicks}
                    className="border-none bg-transparent p-0 text-[12px] font-semibold"
                    style={{ color: BERRY_MUTED }}
                  >
                    مسح
                  </button>
                ) : null}
                <span
                  role="status"
                  aria-live="polite"
                  className="rounded-full px-2.5 py-0.5 text-[12px] font-bold tabular-nums"
                  style={{
                    background: full ? BERRY_GREEN_SOFT : BERRY_BLUSH,
                    color: full ? BERRY_GREEN : BERRY_ACCENT,
                  }}
                >
                  {full ? `مكتملة (${TRAY_REQUIRED}/${TRAY_REQUIRED}) ✓` : `${pickedCount} من ${TRAY_REQUIRED}`}
                </span>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-7 gap-1.5" aria-hidden="true">
              {Array.from({ length: TRAY_REQUIRED }).map((_, i) => (
                <span
                  key={i}
                  className="h-1.5 rounded-full transition-colors duration-200"
                  style={{
                    background: i < pickedCount ? (full ? BERRY_GREEN : BERRY_ACCENT) : BERRY_BORDER,
                  }}
                />
              ))}
            </div>

            {pickedCount > 0 ? (
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {pickedEntries.map((entry) => (
                  <button
                    key={entry.en}
                    type="button"
                    onClick={() => togglePick(entry.index)}
                    aria-label={`إزالة ${entry.ar}`}
                    className="inline-flex h-8 flex-shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-bold"
                    style={{
                      background: full ? BERRY_GREEN_SOFT : BERRY_BLUSH,
                      borderColor: full ? "transparent" : BERRY_BLUSH_BORDER,
                      color: full ? BERRY_GREEN : BERRY_ACCENT,
                    }}
                  >
                    <span>{entry.ar}</span>
                    <X className="h-3 w-3 opacity-75" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : null}

            {nudgeMessage ? (
              <p className="m-0 mt-2 text-start text-[12px] font-bold" style={{ color: BERRY_ACCENT }}>
                {nudgeMessage}
              </p>
            ) : null}
          </div>

          <div className={cn("grid grid-cols-2 gap-2.5 px-4 pt-4", full ? "pb-[calc(5.5rem+env(safe-area-inset-bottom))]" : "pb-[max(2rem,env(safe-area-inset-bottom))]")}>
            {indexedItems.map((snack) => {
              const isOn = !!picked[snack.index]
              const locked = full && !isOn
              return (
                <button
                  key={snack.en}
                  type="button"
                  onClick={() => togglePick(snack.index)}
                  aria-pressed={isOn}
                  className={cn(
                    "flex min-h-[54px] items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-start transition-all",
                    locked && "opacity-40"
                  )}
                  style={{
                    background: isOn ? BERRY_BLUSH : APPLE_WHITE,
                    border: isOn ? `1.5px solid ${BERRY_ACCENT}` : `1px solid ${BERRY_BORDER}`,
                    color: isOn ? BERRY_ACCENT : BERRY_INK,
                  }}
                >
                  <span className={cn("min-w-0 flex-1 text-[13.5px] leading-snug", isOn ? "font-bold" : "font-medium")}>
                    {snack.ar}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full transition-colors"
                    style={
                      isOn
                        ? { background: BERRY_ACCENT, color: "#FFFFFF" }
                        : { border: `1.5px solid ${BERRY_BORDER}`, color: "transparent" }
                    }
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                </button>
              )
            })}
          </div>

          {!full && !outOfStock ? (
            <p className="m-0 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center text-[13px] font-medium" style={{ color: BERRY_MUTED }}>
              اختر {remaining} {remaining === 1 ? "صنف إضافي" : "أصناف إضافية"} لتظهر إضافة الطلب للسلة
            </p>
          ) : null}
        </section>
      </div>

      {floatingReadyBar}
    </div>
  )
}

"use client"

import { useMemo, useRef, useState } from "react"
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
const ASOS_BORDER = "#E5E5E8"
const ASOS_BORDER_STRONG = "#D4D4D8"
const ASOS_GREEN = "#018849"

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

  const accent = isAsos ? ASOS_INK : APPLE_BLUE
  const ctaReadyBg = isAsos ? ASOS_GREEN : APPLE_BLUE
  const successColor = isAsos ? ASOS_GREEN : APPLE_GREEN
  const ink = isAsos ? ASOS_INK : APPLE_INK
  const muted = isAsos ? ASOS_MUTED : APPLE_MUTED
  const surface = isAsos ? ASOS_SURFACE : APPLE_GRAY
  const borderSoft = isAsos ? ASOS_BORDER : APPLE_BORDER_SOFT
  const borderStrong = isAsos ? ASOS_BORDER_STRONG : APPLE_BORDER_STRONG
  const cardRadius = isAsos ? "" : "rounded-[12px]"
  const ctaRadius = isAsos ? "" : "rounded-[10px]"

  return (
    <div
      dir="rtl"
      className="flex h-full min-h-0 flex-col bg-white"
      style={{ fontFamily: isAsos ? ASOS_FONT : APPLE_FONT, color: ink }}
    >
      {/* Top Bar */}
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
          <h1
            className={cn("m-0 truncate text-[16px]", isAsos ? "font-extrabold" : "font-semibold")}
            style={{ color: ink }}
          >
            {item.name}
          </h1>
        </div>

        <span
          className={cn("flex-shrink-0 text-[14px]", isAsos ? "font-extrabold" : "font-semibold")}
          style={{ color: ink }}
        >
          <PriceWithRiyalLogo value={totalUnitPrice} />
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* Clean Hero Photo Gallery */}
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

        {outOfStock ? (
          <p className="m-0 px-5 pt-4 text-start text-xs font-semibold text-[#C93400]">نفذت الكمية حاليًا</p>
        ) : null}

        {/* Size Selection — Directly below photo, clean and uncluttered */}
        {sizeOptions.length > 0 ? (
          <section className="px-5 pt-5">
            <h2
              className={cn("mb-3 m-0 text-start text-[16px]", isAsos ? "font-extrabold" : "font-semibold")}
              style={{ color: ink }}
            >
              اختر الحجم
            </h2>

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
                      "flex min-h-[66px] w-full items-center justify-between gap-3 px-4 py-3 text-start transition-all",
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

        {/* 7-Item Selection — Clean Sticky Progress + Spacious 2-Col List */}
        <section ref={itemsSectionRef} className="mt-6 border-t pt-4" style={{ borderColor: borderSoft }}>
          <div
            className="sticky top-0 z-20 border-b px-5 pb-3.5 pt-2 backdrop-blur-xl"
            style={{ background: "rgba(255,255,255,0.96)", borderColor: borderSoft }}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className={cn("m-0 text-[16px]", isAsos ? "font-extrabold" : "font-semibold")} style={{ color: ink }}>
                اختر {TRAY_REQUIRED} أصناف
              </h2>

              <div className="flex items-center gap-3">
                {pickedCount > 0 ? (
                  <button
                    type="button"
                    onClick={clearAllPicks}
                    className="border-none bg-transparent p-0 text-[12px] font-medium"
                    style={{ color: muted }}
                  >
                    مسح
                  </button>
                ) : null}
                <span
                  role="status"
                  aria-live="polite"
                  className="text-[12.5px] font-semibold tabular-nums"
                  style={{ color: full ? successColor : accent }}
                >
                  {full ? `مكتملة (${TRAY_REQUIRED}/${TRAY_REQUIRED}) ✓` : `${pickedCount} من ${TRAY_REQUIRED}`}
                </span>
              </div>
            </div>

            {/* 7-Segment Visual Progress Bar */}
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

            {/* Live Selected Chips (1-tap remove) */}
            {pickedCount > 0 ? (
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {pickedEntries.map((entry) => (
                  <button
                    key={entry.en}
                    type="button"
                    onClick={() => togglePick(entry.index)}
                    aria-label={`إزالة ${entry.ar}`}
                    className="inline-flex h-8 flex-shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-semibold"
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

          <div className="grid grid-cols-2 gap-2.5 px-5 pb-6 pt-4">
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
      </div>

      {/* Sticky Bottom Action Bar */}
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

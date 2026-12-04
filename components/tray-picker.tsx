"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import { Check, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, ShoppingBag, Truck } from "lucide-react"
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
const APPLE_BORDER = "#D2D2D7"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_BORDER_STRONG = "#86868B"
const APPLE_GREEN = "#1E6B45"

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
  const [pickedOpen, setPickedOpen] = useState(false)
  const [imgIndex, setImgIndex] = useState(0)
  const [addedFeedback, setAddedFeedback] = useState(false)

  const sizeOptions = useMemo(
    () =>
      (item.ingredients || [])
        .map((raw) => ({ raw, parsed: parseVariantOption(raw, item.price) }))
        .sort((a, b) => getTraySizeOrder(a.parsed.label) - getTraySizeOrder(b.parsed.label)),
    [item.ingredients, item.price]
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

  const pickedCount = Object.values(picked).filter(Boolean).length
  const full = pickedCount >= TRAY_REQUIRED
  const remaining = Math.max(0, TRAY_REQUIRED - pickedCount)
  const addDisabled = pickedCount !== TRAY_REQUIRED || item.inStock === false

  const pickedLabels = TRAY_ITEMS.filter((_, i) => picked[i]).map((snack) => snack.ar)
  const totalUnitPrice = selectedSize?.parsed.price ?? item.price
  const grandTotal = totalUnitPrice * quantity

  function togglePick(index: number) {
    setPicked((prev) => {
      const isOn = !!prev[index]
      if (isOn) {
        const next = { ...prev }
        delete next[index]
        return next
      }
      if (Object.values(prev).filter(Boolean).length >= TRAY_REQUIRED) return prev
      return { ...prev, [index]: true }
    })
  }

  function handleAddToCart() {
    if (addDisabled || addedFeedback) return
    const pickedKeys = TRAY_ITEMS.filter((_, i) => picked[i]).map((snack) => `${snack.ar}||${snack.en}`)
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

  // =========================================================================
  // DESIGN 2: PURE WHITE ASOS CONFIGURATOR
  // =========================================================================
  if (isAsos) {
    return (
      <div
        dir="rtl"
        className="flex h-full min-h-0 flex-col bg-white"
        style={{ fontFamily: ASOS_FONT, color: ASOS_INK }}
      >
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
          {/* Full-Bleed ASOS Hero Gallery + Pagination Dots + Floating Status Pill */}
          <div className="relative aspect-[4/3.4] w-full" style={{ background: ASOS_SURFACE }}>
            {currentImage ? (
              <Image src={currentImage} alt={item.name} fill sizes="520px" quality={80} className="object-cover" priority />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[#A1A1AA]">
                <ShoppingBag className="h-10 w-10" />
              </div>
            )}

            <button
              type="button"
              onClick={onBack}
              aria-label="رجوع"
              className="absolute start-3.5 top-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white/92 text-[#111111] shadow-sm backdrop-blur-md"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {allImages.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getPreviousIndex(i, allImages.length))}
                  aria-label="الصورة السابقة"
                  className="absolute end-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111111] shadow-sm backdrop-blur-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getNextIndex(i, allImages.length))}
                  aria-label="الصورة التالية"
                  className="absolute start-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#111111] shadow-sm backdrop-blur-sm"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="absolute inset-x-0 bottom-3.5 flex items-center justify-center gap-2">
                  {allImages.map((img, i) => (
                    <span
                      key={img || i}
                      className="h-2 w-2 rounded-full transition-opacity"
                      style={{ background: ASOS_INK, opacity: i === imgIndex ? 1 : 0.25 }}
                    />
                  ))}
                </div>
              </>
            ) : null}

            {item.isFeatured || item.inStock === false ? (
              <span
                className="absolute bottom-3 end-3 rounded-full px-3 py-1 text-[11px] font-extrabold text-white backdrop-blur-md"
                style={{ background: "rgba(17,17,17,0.82)" }}
              >
                {item.inStock === false ? "نفذت الكمية" : "الأكثر طلبًا · ✦"}
              </span>
            ) : null}
          </div>

          {/* Framed Square Swatches */}
          {allImages.length > 1 ? (
            <div className="flex gap-2 px-4 pt-3">
              {allImages.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImgIndex(idx)}
                  aria-label={`صورة ${idx + 1}`}
                  className="relative h-14 w-14 overflow-hidden p-0"
                  style={{ border: idx === imgIndex ? `2px solid ${ASOS_INK}` : `1px solid ${ASOS_BORDER}` }}
                >
                  <Image src={url} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}

          {/* Title & Price */}
          <div className="border-b px-4 pb-4 pt-4 text-start" style={{ borderColor: ASOS_BORDER }}>
            <p className="m-0 text-[22px] font-extrabold" style={{ color: ASOS_INK }}>
              <PriceWithRiyalLogo value={totalUnitPrice} />
            </p>
            <h1 className="mt-1 text-[21px] font-extrabold leading-snug" style={{ color: ASOS_INK }}>
              {item.name}
            </h1>
            {item.description ? (
              <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: ASOS_MUTED }}>
                {item.description}
              </p>
            ) : null}
          </div>

          {/* Size Selector (Sharp ASOS Grid) */}
          {sizeOptions.length > 0 ? (
            <div className="border-b px-4 py-5" style={{ borderColor: ASOS_BORDER }}>
              <span className="block text-start text-[12.5px] font-extrabold" style={{ color: ASOS_INK }}>
                حدد الحجم
              </span>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {sizeOptions.map((option, index) => {
                  const on = index === safeSizeIndex
                  const pieces = extractPieceCount(option.parsed.label)
                  return (
                    <button
                      key={option.raw}
                      type="button"
                      onClick={() => setSizeIndex(index)}
                      aria-pressed={on}
                      className="flex min-h-[76px] flex-col items-center justify-center gap-0.5 px-2 py-2.5 text-center transition-colors"
                      style={{
                        background: on ? ASOS_SURFACE : "#FFFFFF",
                        border: on ? `2px solid ${ASOS_INK}` : `1px solid ${ASOS_BORDER_STRONG}`,
                        color: ASOS_INK,
                      }}
                    >
                      <span className="text-[13.5px] font-extrabold">{getTraySizeChipLabel(option.parsed.label)}</span>
                      <span className="text-[11px] font-medium" style={{ color: ASOS_MUTED }}>
                        {pieces ? `${pieces} قطعة` : option.parsed.label}
                      </span>
                      <PriceWithRiyalLogo value={option.parsed.price} className="mt-0.5 text-[12.5px] font-extrabold" />
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {/* 7-Item Picker */}
          <div className="px-4 py-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="m-0 text-[15px] font-extrabold" style={{ color: ASOS_INK }}>
                اختر الأصناف
              </h2>
              <span className="text-[12px] font-extrabold tabular-nums" style={{ color: full ? ASOS_GREEN : ASOS_INK }}>
                {full ? `تم اختيار ${TRAY_REQUIRED} من ${TRAY_REQUIRED}` : `باقي ${remaining} من ${TRAY_REQUIRED}`}
              </span>
            </div>
            <div className="mt-2.5 h-1 overflow-hidden" style={{ background: ASOS_BORDER }}>
              <div
                className="h-full transition-all duration-200"
                style={{ width: `${(pickedCount / TRAY_REQUIRED) * 100}%`, background: full ? ASOS_GREEN : ASOS_INK }}
              />
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2">
              {TRAY_ITEMS.map((snack, index) => {
                const isOn = !!picked[index]
                const locked = full && !isOn
                return (
                  <button
                    key={snack.en}
                    type="button"
                    onClick={() => togglePick(index)}
                    disabled={locked}
                    aria-pressed={isOn}
                    className={cn(
                      "relative flex min-h-[54px] items-center px-2.5 py-2 text-start transition-colors",
                      locked && "opacity-35"
                    )}
                    style={{
                      background: isOn ? ASOS_SURFACE : "#FFFFFF",
                      border: isOn ? `2px solid ${ASOS_INK}` : `1px solid ${ASOS_BORDER_STRONG}`,
                    }}
                  >
                    {isOn ? (
                      <span className="absolute end-1.5 top-1.5 flex h-4 w-4 items-center justify-center bg-[#111111] text-[9px] font-black text-white">
                        ✓
                      </span>
                    ) : null}
                    <span className="line-clamp-2 w-full pe-3 text-[11.5px] font-bold leading-snug" style={{ color: ASOS_INK }}>
                      {snack.ar}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Selection Disclosure & Piece Counts */}
          <div className="space-y-2.5 px-4 pb-6">
            <div className="border" style={{ borderColor: ASOS_BORDER, background: ASOS_SURFACE }}>
              <button
                type="button"
                onClick={() => setPickedOpen((v) => !v)}
                className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-start"
              >
                <span className="text-[13px] font-extrabold" style={{ color: ASOS_INK }}>
                  الأصناف المختارة ({pickedCount})
                </span>
                <ChevronDown
                  className="h-4 w-4 transition-transform"
                  style={{ color: ASOS_MUTED, transform: pickedOpen ? "rotate(180deg)" : "none" }}
                />
              </button>
              {pickedOpen ? (
                <p className="m-0 border-t px-4 py-3 text-start text-[12.5px] leading-relaxed" style={{ borderColor: ASOS_BORDER, color: ASOS_MUTED }}>
                  {pickedLabels.length > 0 ? pickedLabels.join("، ") : "لم تختر أي صنف بعد."}
                </p>
              ) : null}
            </div>

            {piecesTotal ? (
              <div className="grid grid-cols-2 gap-2">
                <div className="border p-3.5 text-start" style={{ borderColor: ASOS_BORDER, background: ASOS_SURFACE }}>
                  <span className="block text-[11px] font-bold" style={{ color: ASOS_MUTED }}>إجمالي القطع</span>
                  <span className="mt-1 block text-[13.5px] font-extrabold tabular-nums" style={{ color: ASOS_INK }}>{piecesTotal} قطعة</span>
                </div>
                <div className="border p-3.5 text-start" style={{ borderColor: ASOS_BORDER, background: ASOS_SURFACE }}>
                  <span className="block text-[11px] font-bold" style={{ color: ASOS_MUTED }}>لكل صنف</span>
                  <span className="mt-1 block text-[13.5px] font-extrabold tabular-nums" style={{ color: ASOS_INK }}>{piecesPerItem ?? "-"} قطعة</span>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Sticky White ASOS Footer with Emerald CTA */}
        <div
          className="flex-shrink-0 border-t bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
          style={{ borderColor: ASOS_BORDER }}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-[50px] items-center border" style={{ borderColor: ASOS_BORDER_STRONG }}>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
                aria-label="زيادة الكمية"
                style={{ color: ASOS_INK }}
              >
                <Plus className="h-4 w-4" />
              </button>
              <span className="min-w-5 text-center text-[14.5px] font-extrabold tabular-nums" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
                aria-label="تقليل الكمية"
                style={{ color: ASOS_INK }}
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={addDisabled || addedFeedback}
              className="flex h-[50px] flex-1 items-center justify-center gap-2 border-none px-4 text-[14.5px] font-extrabold text-white transition-opacity disabled:cursor-not-allowed"
              style={{
                background: item.inStock === false || addDisabled ? "#D4D4D8" : ASOS_GREEN,
                color: item.inStock === false || addDisabled ? "#52525B" : "#FFFFFF",
              }}
            >
              {addedFeedback ? (
                "تمت الإضافة ✓"
              ) : item.inStock === false ? (
                "نفذت الكمية"
              ) : !full ? (
                `اختر ${remaining} أصناف`
              ) : (
                <>
                  أضف إلى السلة · <PriceWithRiyalLogo value={grandTotal} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // DESIGN 1: PURE APPLE.COM CONFIGURATOR (Matches AirPods 5 & iPhone Buy Page)
  // =========================================================================
  return (
    <div
      dir="rtl"
      className="flex h-full min-h-0 flex-col bg-white"
      style={{ fontFamily: APPLE_FONT, color: APPLE_INK }}
    >
      {/* Sticky Apple 48px Translucent Product Title Sub-Header */}
      <header
        className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl"
        style={{ borderColor: APPLE_BORDER, background: "rgba(255,255,255,0.92)" }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: APPLE_BLUE }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={1.8} />
          </button>
          <span className="truncate text-[17px] font-semibold" style={{ color: APPLE_INK }}>
            {item.name}
          </span>
        </div>

        <span className="flex-shrink-0 text-[14px] font-semibold" style={{ color: APPLE_INK }}>
          <PriceWithRiyalLogo value={totalUnitPrice} />
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* Studio Hero Photo + Exact Apple 3-Tile Horizontal Gallery Strip */}
        <div className="bg-white pb-2 pt-3">
          <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden" style={{ background: APPLE_GRAY }}>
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
                  className="absolute end-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1D1D1F] shadow-sm backdrop-blur-sm"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImgIndex((i) => getNextIndex(i, allImages.length))}
                  aria-label="الصورة التالية"
                  className="absolute start-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#1D1D1F] shadow-sm backdrop-blur-sm"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            ) : null}
          </div>

          {allImages.length > 1 ? (
            <div className="mt-1.5 grid grid-cols-3 gap-1">
              {allImages.slice(0, 3).map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImgIndex(idx)}
                  aria-label={`صورة ${idx + 1}`}
                  className="relative aspect-[4/3] overflow-hidden border-none p-0"
                  style={{
                    background: APPLE_GRAY,
                    outline: idx === imgIndex ? `2px solid ${APPLE_BLUE}` : "none",
                    outlineOffset: -2,
                  }}
                >
                  <Image src={url} alt="" fill sizes="175px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Apple Clean Product Title & Eyebrow */}
        <div className="px-5 pt-5 text-start">
          {item.isFeatured ? (
            <span className="mb-1 block text-[12px] font-semibold" style={{ color: APPLE_ORANGE }}>
              الأكثر طلبًا
            </span>
          ) : null}
          <h1 className="m-0 text-[28px] font-semibold leading-[1.16]" style={{ color: APPLE_INK }}>
            {item.name}
          </h1>
          {item.description ? (
            <p className="mt-2 text-[14.5px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
              {item.description}
            </p>
          ) : null}
          {item.inStock === false ? (
            <p className="mt-2 text-xs font-semibold text-[#C93400]">نفذت الكمية حاليًا</p>
          ) : null}
        </div>

        {/* Apple "Choose your model" Stacked Pure White Option Cards */}
        {sizeOptions.length > 0 ? (
          <div className="px-5 pt-6">
            <h2 className="m-0 text-start text-[17px] font-semibold" style={{ color: APPLE_INK }}>
              الحجم.{" "}
              <span style={{ color: APPLE_MUTED }}>اختر ما يناسب ضيوفك.</span>
            </h2>
            <div className="mt-3.5 grid gap-2.5">
              {sizeOptions.map((option, index) => {
                const on = index === safeSizeIndex
                const pieces = extractPieceCount(option.parsed.label)
                return (
                  <button
                    key={option.raw}
                    type="button"
                    onClick={() => setSizeIndex(index)}
                    aria-pressed={on}
                    className="flex min-h-[70px] w-full items-center justify-between gap-3 rounded-[12px] bg-white px-4 py-3.5 text-start transition-all"
                    style={{
                      border: on ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
                      color: APPLE_INK,
                    }}
                  >
                    <div>
                      <span className="block text-[16px] font-semibold" style={{ color: APPLE_INK }}>
                        {getTraySizeChipLabel(option.parsed.label)}
                      </span>
                      <span className="mt-0.5 block text-[12.5px] font-normal" style={{ color: APPLE_MUTED }}>
                        {pieces ? `${pieces} قطعة (${Math.round(Number(pieces) / TRAY_REQUIRED)} من كل صنف)` : option.parsed.label}
                      </span>
                    </div>
                    <span className="shrink-0 text-[15px] font-medium" style={{ color: APPLE_INK }}>
                      <PriceWithRiyalLogo value={option.parsed.price} />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ) : null}

        {/* Apple 7-Item Picker */}
        <div className="px-5 pt-7">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="m-0 text-[17px] font-semibold" style={{ color: APPLE_INK }}>
              الأصناف.{" "}
              <span style={{ color: APPLE_MUTED }}>اختر {TRAY_REQUIRED} أصناف.</span>
            </h2>
            <span className="text-[12.5px] font-semibold tabular-nums" style={{ color: full ? APPLE_GREEN : APPLE_BLUE }}>
              {full ? `مكتمل (${TRAY_REQUIRED}/${TRAY_REQUIRED})` : `باقي ${remaining} من ${TRAY_REQUIRED}`}
            </span>
          </div>

          <div className="mt-2.5 h-1 overflow-hidden rounded-full" style={{ background: APPLE_BORDER_SOFT }}>
            <div
              className="h-full rounded-full transition-all duration-200"
              style={{
                width: `${(pickedCount / TRAY_REQUIRED) * 100}%`,
                background: full ? APPLE_GREEN : APPLE_BLUE,
              }}
            />
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2.5">
            {TRAY_ITEMS.map((snack, index) => {
              const isOn = !!picked[index]
              const locked = full && !isOn
              return (
                <button
                  key={snack.en}
                  type="button"
                  onClick={() => togglePick(index)}
                  disabled={locked}
                  aria-pressed={isOn}
                  className={cn(
                    "relative flex min-h-[58px] items-center rounded-[12px] bg-white px-2.5 py-2 text-start transition-all",
                    locked && "opacity-35"
                  )}
                  style={{
                    border: isOn ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER}`,
                  }}
                >
                  {isOn ? (
                    <span
                      className="absolute end-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full text-white"
                      style={{ background: APPLE_BLUE }}
                    >
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  ) : null}
                  <span className="line-clamp-2 w-full pe-3 text-[12px] font-medium leading-snug" style={{ color: APPLE_INK }}>
                    {snack.ar}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Apple #F5F5F7 Summary, Specs & Delivery Reassurance Section */}
        <div className="mt-7 space-y-3 px-5 py-6" style={{ background: APPLE_GRAY }}>
          <div className="overflow-hidden rounded-[14px] bg-white" style={{ border: `1px solid ${APPLE_BORDER_SOFT}` }}>
            <button
              type="button"
              onClick={() => setPickedOpen((v) => !v)}
              className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-start"
            >
              <span className="text-[14px] font-semibold" style={{ color: APPLE_INK }}>
                الأصناف المختارة ({pickedCount})
              </span>
              <ChevronDown
                className="h-4 w-4 transition-transform"
                style={{ color: APPLE_MUTED, transform: pickedOpen ? "rotate(180deg)" : "none" }}
              />
            </button>
            {pickedOpen ? (
              <p className="m-0 border-t px-4 py-3 text-start text-[13px] font-normal leading-relaxed" style={{ borderColor: APPLE_BORDER_SOFT, color: APPLE_MUTED }}>
                {pickedLabels.length > 0 ? pickedLabels.join("، ") : "لم تختر أي صنف بعد."}
              </p>
            ) : null}
          </div>

          {piecesTotal ? (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[14px] bg-white p-3.5 text-start" style={{ border: `1px solid ${APPLE_BORDER_SOFT}` }}>
                <span className="block text-[11.5px] font-normal" style={{ color: APPLE_MUTED }}>إجمالي القطع</span>
                <span className="mt-1 block text-[14.5px] font-semibold tabular-nums" style={{ color: APPLE_INK }}>
                  {piecesTotal} قطعة
                </span>
              </div>
              <div className="rounded-[14px] bg-white p-3.5 text-start" style={{ border: `1px solid ${APPLE_BORDER_SOFT}` }}>
                <span className="block text-[11.5px] font-normal" style={{ color: APPLE_MUTED }}>لكل صنف</span>
                <span className="mt-1 block text-[14.5px] font-semibold tabular-nums" style={{ color: APPLE_INK }}>
                  {piecesPerItem ?? "-"} قطعة
                </span>
              </div>
            </div>
          ) : null}

          <div className="space-y-3 pt-2 text-start text-[13.5px]">
            <div className="flex items-start gap-2.5">
              <Truck className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
              <span style={{ color: APPLE_MUTED }}>
                <strong className="font-semibold text-[#1D1D1F]">التوصيل:</strong> الدمام، الخبر، الظهران حسب الموعد المختار
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShoppingBag className="mt-0.5 h-4 w-4 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
              <span style={{ color: APPLE_MUTED }}>
                <strong className="font-semibold text-[#1D1D1F]">الاستلام من المحل:</strong> بدون رسوم توصيل
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Apple Buy-Box Action Bar */}
      <div
        className="flex-shrink-0 border-t bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        style={{ borderColor: APPLE_BORDER }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <div className="text-start">
            <span className="block text-[11.5px] font-normal" style={{ color: APPLE_MUTED }}>
              {selectedSize ? getTraySizeChipLabel(selectedSize.parsed.label) : ""}
            </span>
            <span className="block text-[22px] font-semibold" style={{ color: APPLE_INK }}>
              <PriceWithRiyalLogo value={grandTotal} />
            </span>
          </div>

          <div className="flex h-11 items-center rounded-[10px] bg-white px-1" style={{ border: `1px solid ${APPLE_BORDER}` }}>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="زيادة الكمية"
              style={{ color: APPLE_INK }}
            >
              <Plus className="h-4 w-4" />
            </button>
            <span className="min-w-5 text-center text-[15px] font-semibold tabular-nums" style={{ color: APPLE_INK }} aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="تقليل الكمية"
              style={{ color: APPLE_INK }}
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={addDisabled || addedFeedback}
          className="flex h-[48px] w-full items-center justify-center rounded-[10px] border-none text-[15.5px] font-normal transition-opacity disabled:cursor-not-allowed"
          style={{
            background: item.inStock === false || addDisabled ? APPLE_GRAY : addedFeedback ? APPLE_GREEN : APPLE_BLUE,
            color: item.inStock === false || addDisabled ? APPLE_MUTED : "#FFFFFF",
          }}
        >
          {addedFeedback
            ? "تمت الإضافة ✓"
            : item.inStock === false
              ? "نفذت الكمية"
              : !full
                ? `اختر ${remaining} أصناف للمتابعة`
                : "أضف إلى السلة"}
        </button>
      </div>
    </div>
  )
}

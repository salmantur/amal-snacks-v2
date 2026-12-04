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

type TrayStyleId = "apple" | "berry"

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
  const [styleId, setStyleId] = useState<TrayStyleId>("apple")
  const [quantity, setQuantity] = useState(1)
  const [sizeIndex, setSizeIndex] = useState(0)
  const [picked, setPicked] = useState<Record<number, boolean>>({})
  const [imgIndex, setImgIndex] = useState(0)
  const [addedFeedback, setAddedFeedback] = useState(false)
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null)
  const itemsSectionRef = useRef<HTMLDivElement | null>(null)

  const isApple = styleId === "apple"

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

  // Clean 2-option style switcher bar (Apple Minimal vs Warm Berry)
  const styleSwitcher = (
    <div
      className="flex flex-shrink-0 items-center justify-center gap-2 border-b px-4 py-2"
      style={{
        background: isApple ? APPLE_GRAY : BERRY_SAND,
        borderColor: isApple ? APPLE_BORDER_SOFT : BERRY_BORDER,
      }}
      role="group"
      aria-label="نمط نافذة الصينية"
    >
      <div
        className="inline-flex rounded-full p-0.5"
        style={{ background: isApple ? "rgba(0,0,0,0.06)" : "rgba(26,23,24,0.07)" }}
      >
        <button
          type="button"
          onClick={() => setStyleId("apple")}
          aria-pressed={isApple}
          className="flex h-8 items-center gap-1.5 rounded-full border-none px-3.5 text-[12px] font-semibold transition-all"
          style={
            isApple
              ? { background: APPLE_WHITE, color: APPLE_INK, boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
              : { background: "transparent", color: BERRY_MUTED }
          }
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: APPLE_BLUE }} />
          <span>أبل مينيمال</span>
        </button>
        <button
          type="button"
          onClick={() => setStyleId("berry")}
          aria-pressed={!isApple}
          className="flex h-8 items-center gap-1.5 rounded-full border-none px-3.5 text-[12px] font-semibold transition-all"
          style={
            !isApple
              ? { background: APPLE_WHITE, color: BERRY_ACCENT, boxShadow: "0 1px 4px rgba(0,0,0,0.1)" }
              : { background: "transparent", color: APPLE_MUTED }
          }
        >
          <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: BERRY_ACCENT }} />
          <span>توتي دافئ</span>
        </button>
      </div>
    </div>
  )

  // =========================================================================
  // STYLE 1: PERFECTED APPLE DESIGN PRINCIPLE (Minimal, Calm, Effortless)
  // =========================================================================
  if (isApple) {
    return (
      <div
        dir="rtl"
        className="flex h-full min-h-0 flex-col bg-white"
        style={{ fontFamily: APPLE_FONT, color: APPLE_INK }}
      >
        {/* 48px Translucent Apple Sticky Sub-Header — Deference & Clarity */}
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
          {/* Pure Uncluttered Food Hero — Zero overlays competing with the photo */}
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
              <div className="flex items-center justify-center gap-1.5 pt-3">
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
            <p className="m-0 px-5 pt-5 text-start text-[13px] font-medium text-[#BF4800]">
              نفذت الكمية حاليًا
            </p>
          ) : null}

          {/* Section 1 — Apple "Choose your model" Pure White Stacked Cards */}
          {sizeOptions.length > 0 ? (
            <section className="px-5 pt-7">
              <h2 className="m-0 text-start text-[19px] font-semibold leading-snug" style={{ color: APPLE_INK }}>
                الحجم.{" "}
                <span style={{ color: APPLE_MUTED }}>اختر ما يناسب ضيوفك.</span>
              </h2>

              <div className="mt-4 grid gap-2.5">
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
                      className="flex min-h-[68px] w-full items-center justify-between gap-4 rounded-[12px] bg-white px-4 py-3.5 text-start transition-colors"
                      style={{
                        border: on ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER}`,
                        color: APPLE_INK,
                      }}
                    >
                      <div className="min-w-0">
                        <span className="block text-[16px] font-semibold" style={{ color: APPLE_INK }}>
                          {getTraySizeChipLabel(option.parsed.label)}
                        </span>
                        {pieces ? (
                          <span className="mt-0.5 block text-[13px] font-normal tabular-nums" style={{ color: APPLE_MUTED }}>
                            {pieces} قطعة · {perFlavor} من كل صنف
                          </span>
                        ) : null}
                      </div>

                      <span className="shrink-0 text-[15px] font-normal" style={{ color: APPLE_INK }}>
                        <PriceWithRiyalLogo value={option.parsed.price} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          ) : null}

          {/* Section 2 — Minimal Sticky Selection Bar + Calm 2-Col Apple Tiles */}
          <section ref={itemsSectionRef} className="mt-8 border-t" style={{ borderColor: APPLE_BORDER_SOFT }}>
            <div
              className="sticky top-0 z-20 border-b px-5 pb-3.5 pt-4 backdrop-blur-2xl"
              style={{ background: "rgba(255,255,255,0.92)", borderColor: APPLE_BORDER_SOFT }}
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="m-0 text-[19px] font-semibold leading-snug" style={{ color: APPLE_INK }}>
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

              {/* Whisper-thin continuous Apple progress rail */}
              <div className="mt-3 h-[3px] w-full overflow-hidden rounded-full" style={{ background: APPLE_BORDER_SOFT }} aria-hidden="true">
                <div
                  className="h-full rounded-full transition-all duration-300 ease-out"
                  style={{
                    width: `${progressPercent}%`,
                    background: full ? APPLE_GREEN : APPLE_BLUE,
                  }}
                />
              </div>

              {/* Minimal Removable Selection Pills */}
              {pickedCount > 0 ? (
                <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

            {/* Pure White 2-Column Minimal Option Tiles */}
            <div className="grid grid-cols-2 gap-2.5 px-5 pb-8 pt-4">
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
          </section>
        </div>

        {/* Calm Minimal Apple Buy-Box Footer */}
        <div
          className="flex-shrink-0 border-t bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
          style={{ borderColor: APPLE_BORDER_SOFT }}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="text-start">
              <span className="block text-[12px] font-normal" style={{ color: APPLE_MUTED }}>
                {selectedSize ? `${getTraySizeChipLabel(selectedSize.parsed.label)}${piecesTotal ? ` · ${piecesTotal} قطعة` : ""}` : ""}
              </span>
              <span className="block text-[22px] font-semibold" style={{ color: APPLE_INK }}>
                <PriceWithRiyalLogo value={grandTotal} />
              </span>
            </div>

            <div className="flex h-11 items-center rounded-[10px] px-1" style={{ background: APPLE_GRAY }}>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
                aria-label="زيادة الكمية"
                style={{ color: APPLE_INK }}
              >
                <Plus className="h-4 w-4" strokeWidth={1.7} />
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
                <Minus className="h-4 w-4" strokeWidth={1.7} />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePrimaryAction}
            disabled={outOfStock || addedFeedback}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15.5px] font-normal transition-colors disabled:cursor-not-allowed"
            style={{
              background: outOfStock
                ? APPLE_GRAY
                : addedFeedback
                  ? APPLE_GREEN
                  : full
                    ? APPLE_BLUE
                    : APPLE_GRAY,
              color: outOfStock
                ? APPLE_MUTED
                : addedFeedback || full
                  ? "#FFFFFF"
                  : APPLE_INK,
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

  // =========================================================================
  // STYLE 2: WARM BERRY (Signature Amal 60-30-10 Hospitality Palette)
  // =========================================================================
  return (
    <div
      dir="rtl"
      className="flex h-full min-h-0 flex-col"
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
                    className="relative flex min-h-[96px] flex-col items-center justify-center gap-1 rounded-[16px] px-2 py-3 text-center transition-all"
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
        <section ref={itemsSectionRef} className="mt-6">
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

          <div className="grid grid-cols-2 gap-2.5 px-4 pb-6 pt-4">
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
        </section>
      </div>

      {/* Warm Berry Sticky Bottom Bar */}
      <div
        className="flex-shrink-0 border-t bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        style={{ borderColor: BERRY_BORDER, boxShadow: "0 -10px 26px -18px rgba(26,23,24,0.2)" }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <div className="text-start">
            <span className="block text-[11.5px] font-medium" style={{ color: BERRY_MUTED }}>
              {selectedSize ? `${getTraySizeChipLabel(selectedSize.parsed.label)}${piecesTotal ? ` · ${piecesTotal} قطعة` : ""}` : ""}
            </span>
            <span className="block text-[21px] font-extrabold" style={{ color: BERRY_INK }}>
              <PriceWithRiyalLogo value={grandTotal} />
            </span>
          </div>

          <div
            className="flex h-11 items-center rounded-[12px] px-1"
            style={{ background: BERRY_SAND, border: `1px solid ${BERRY_BORDER}` }}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="زيادة الكمية"
              style={{ color: BERRY_ACCENT }}
            >
              <Plus className="h-4 w-4" />
            </button>
            <span className="min-w-5 text-center text-[15px] font-bold tabular-nums" style={{ color: BERRY_INK }} aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="تقليل الكمية"
              style={{ color: BERRY_ACCENT }}
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handlePrimaryAction}
          disabled={outOfStock || addedFeedback}
          className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border-none text-[15.5px] font-bold transition-all disabled:cursor-not-allowed"
          style={{
            background: outOfStock
              ? BERRY_SAND
              : addedFeedback
                ? BERRY_GREEN
                : full
                  ? BERRY_ACCENT
                  : BERRY_SAND,
            color: outOfStock || !full ? BERRY_INK : "#FFFFFF",
            border: !outOfStock && !full ? `1.5px solid ${BERRY_BORDER}` : "none",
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

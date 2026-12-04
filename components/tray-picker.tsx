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

type TrayThemeId = "berry" | "terracotta" | "olive" | "royal"

interface TrayThemeSpec {
  id: TrayThemeId
  label: string
  swatch: string
  canvas: string
  surface: string
  card: string
  ink: string
  muted: string
  accent: string
  accentSoft: string
  accentBorder: string
  secondary: string
  success: string
  successSoft: string
  border: string
  headerBg: string
  headerInk: string
  headerMuted: string
  ctaBg: string
  ctaText: string
  layout: "cards-3col" | "segmented-pills" | "editorial-overlay" | "boutique-dark-top"
}

const TRAY_THEMES: TrayThemeSpec[] = [
  {
    id: "berry",
    label: "توتي دافئ",
    swatch: "#C23862",
    canvas: "#FAF8F5",
    surface: "#F2EDE4",
    card: "#FFFFFF",
    ink: "#1A1718",
    muted: "#6B6566",
    accent: "#C23862",
    accentSoft: "#FDF1F4",
    accentBorder: "#E8B5C4",
    secondary: "#C23862",
    success: "#2E6F52",
    successSoft: "#EEF6F2",
    border: "#E5DFD6",
    headerBg: "rgba(250,248,245,0.95)",
    headerInk: "#1A1718",
    headerMuted: "#6B6566",
    ctaBg: "#C23862",
    ctaText: "#FFFFFF",
    layout: "cards-3col",
  },
  {
    id: "terracotta",
    label: "فخار وزعفران",
    swatch: "#B84B2B",
    canvas: "#FBF7F0",
    surface: "#F3E9DA",
    card: "#FFFFFF",
    ink: "#231A16",
    muted: "#6F625B",
    accent: "#B84B2B",
    accentSoft: "#FDF2EC",
    accentBorder: "#E8C1B2",
    secondary: "#C47D1A",
    success: "#2E6B4E",
    successSoft: "#ECF6F0",
    border: "#E6DAC7",
    headerBg: "rgba(251,247,240,0.95)",
    headerInk: "#231A16",
    headerMuted: "#6F625B",
    ctaBg: "#B84B2B",
    ctaText: "#FFFFFF",
    layout: "segmented-pills",
  },
  {
    id: "olive",
    label: "زيتون وفستق",
    swatch: "#1F5E43",
    canvas: "#F7F8F4",
    surface: "#EBF0E8",
    card: "#FFFFFF",
    ink: "#18201B",
    muted: "#5C6860",
    accent: "#1F5E43",
    accentSoft: "#EAF4EE",
    accentBorder: "#B4D6C2",
    secondary: "#A6771E",
    success: "#1F5E43",
    successSoft: "#EAF4EE",
    border: "#DCE3D8",
    headerBg: "rgba(247,248,244,0.95)",
    headerInk: "#18201B",
    headerMuted: "#5C6860",
    ctaBg: "#1F5E43",
    ctaText: "#FFFFFF",
    layout: "editorial-overlay",
  },
  {
    id: "royal",
    label: "ضيافة ملكية",
    swatch: "#9E294C",
    canvas: "#FAF7F2",
    surface: "#F1EAE0",
    card: "#FFFFFF",
    ink: "#1E1718",
    muted: "#6D6465",
    accent: "#9E294C",
    accentSoft: "#FCF0F3",
    accentBorder: "#E4B8C4",
    secondary: "#B88940",
    success: "#2B6A4E",
    successSoft: "#ECF6F0",
    border: "#E4DCD1",
    headerBg: "#1E1718",
    headerInk: "#FFFFFF",
    headerMuted: "rgba(255,255,255,0.72)",
    ctaBg: "#9E294C",
    ctaText: "#FFFFFF",
    layout: "boutique-dark-top",
  },
]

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
  const [themeId, setThemeId] = useState<TrayThemeId>("berry")
  const [quantity, setQuantity] = useState(1)
  const [sizeIndex, setSizeIndex] = useState(0)
  const [picked, setPicked] = useState<Record<number, boolean>>({})
  const [imgIndex, setImgIndex] = useState(0)
  const [addedFeedback, setAddedFeedback] = useState(false)
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null)
  const itemsSectionRef = useRef<HTMLDivElement | null>(null)

  const theme = TRAY_THEMES.find((t) => t.id === themeId) ?? TRAY_THEMES[0]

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
  const isDarkTop = theme.layout === "boutique-dark-top"
  const isOverlayHero = theme.layout === "editorial-overlay"
  const isSegmented = theme.layout === "segmented-pills"
  const isCards3Col = theme.layout === "cards-3col"

  return (
    <div
      dir="rtl"
      className="flex h-full min-h-0 flex-col transition-colors duration-200"
      style={{
        background: theme.canvas,
        color: theme.ink,
        fontFamily: isAsos ? ASOS_FONT : APPLE_FONT,
      }}
    >
      {/* Top Header */}
      <header
        className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl transition-colors"
        style={{
          background: theme.headerBg,
          borderColor: isDarkTop ? "rgba(255,255,255,0.12)" : theme.border,
          color: theme.headerInk,
        }}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: isDarkTop ? "#FFFFFF" : theme.accent }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </button>
          <h1 className="m-0 truncate text-[16px] font-bold" style={{ color: theme.headerInk }}>
            {item.name}
          </h1>
        </div>

        <span
          className="flex-shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold"
          style={{
            background: isDarkTop ? "rgba(255,255,255,0.12)" : theme.accentSoft,
            color: isDarkTop ? "#F5D9A6" : theme.accent,
          }}
        >
          <PriceWithRiyalLogo value={totalUnitPrice} />
        </span>
      </header>

      {/* Food-Color Design Variation Switcher (4 distinct palettes + layouts to compare live!) */}
      <div
        className="flex flex-shrink-0 items-center gap-1.5 overflow-x-auto border-b px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          background: isDarkTop ? "#261E20" : theme.surface,
          borderColor: isDarkTop ? "rgba(255,255,255,0.08)" : theme.border,
        }}
        role="group"
        aria-label="ألوان وتصاميم نافذة الصينية"
      >
        {TRAY_THEMES.map((t) => {
          const active = t.id === theme.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              aria-pressed={active}
              className="flex h-8 flex-shrink-0 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-bold transition-all"
              style={
                active
                  ? {
                      background: t.swatch,
                      borderColor: t.swatch,
                      color: "#FFFFFF",
                    }
                  : {
                      background: isDarkTop ? "rgba(255,255,255,0.08)" : "#FFFFFF",
                      borderColor: isDarkTop ? "rgba(255,255,255,0.14)" : theme.border,
                      color: isDarkTop ? "rgba(255,255,255,0.85)" : theme.ink,
                    }
              }
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  background: active ? "#FFFFFF" : t.swatch,
                }}
              />
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
        {/* =============================================================== */}
        {/* HERO PHOTO — Distinct treatment per food-color design           */}
        {/* =============================================================== */}
        <div
          className={cn(
            isCards3Col && "px-4 pt-4",
            isDarkTop && "bg-[#1E1718] px-4 pb-6 pt-3"
          )}
        >
          <div
            className={cn(
              "relative aspect-[16/10] w-full overflow-hidden",
              isCards3Col && "rounded-[20px] shadow-[0_14px_30px_-18px_rgba(26,23,24,0.35)]",
              isSegmented && "rounded-b-[28px]",
              isDarkTop && "rounded-[18px] ring-1 ring-white/15"
            )}
            style={{ background: theme.surface }}
          >
            {currentImage ? (
              <Image src={currentImage} alt={item.name} fill sizes="520px" quality={82} className="object-cover" priority />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center" style={{ color: theme.muted }}>
                <ShoppingBag className="h-10 w-10" />
              </div>
            )}

            {/* Variation 3 (Olive Editorial Overlay): Warm gradient + live piece & price badge */}
            {isOverlayHero ? (
              <div
                className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 px-4 pb-3.5 pt-10"
                style={{ background: "linear-gradient(180deg, rgba(24,32,27,0) 0%, rgba(24,32,27,0.78) 100%)" }}
              >
                <div className="text-start text-white">
                  <span className="block text-[12px] font-medium text-white/85">
                    {selectedSize ? getTraySizeChipLabel(selectedSize.parsed.label) : ""}
                    {piecesTotal ? ` · ${piecesTotal} قطعة` : ""}
                  </span>
                  <span className="block text-[18px] font-bold">
                    <PriceWithRiyalLogo value={totalUnitPrice} />
                  </span>
                </div>
                <span
                  className="rounded-full px-3 py-1 text-[11.5px] font-bold text-white"
                  style={{ background: theme.secondary }}
                >
                  {TRAY_REQUIRED} أصناف من اختيارك
                </span>
              </div>
            ) : null}

            {/* Variation 2 (Terracotta): Floating warm glass price pill */}
            {isSegmented ? (
              <span
                className="absolute bottom-3 start-3 rounded-full px-3.5 py-1.5 text-[13px] font-extrabold backdrop-blur-md"
                style={{ background: "rgba(255,255,255,0.92)", color: theme.accent, boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }}
              >
                <PriceWithRiyalLogo value={totalUnitPrice} />
              </span>
            ) : null}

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
            <div className={cn("mt-2 flex items-center justify-center gap-1.5", isSegmented && "mt-3")}>
              {allImages.map((url, idx) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setImgIndex(idx)}
                  aria-label={`صورة ${idx + 1}`}
                  className="h-2 rounded-full border-none p-0 transition-all"
                  style={{
                    width: idx === imgIndex ? 20 : 6,
                    background:
                      idx === imgIndex
                        ? isDarkTop
                          ? "#E6C17A"
                          : theme.accent
                        : isDarkTop
                          ? "rgba(255,255,255,0.3)"
                          : theme.border,
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>

        {/* Main Body Sheet (curves upward cleanly in Royal Dark-Top mode) */}
        <div
          className={cn(isDarkTop && "-mt-3 rounded-t-[24px] pt-1")}
          style={{ background: theme.canvas }}
        >
          {outOfStock ? (
            <p className="m-0 px-5 pt-4 text-start text-xs font-bold" style={{ color: theme.accent }}>
              نفذت الكمية حاليًا
            </p>
          ) : null}

          {/* =============================================================== */}
          {/* SIZE SELECTOR — 4 Distinct Layouts Matching Each Food Theme     */}
          {/* =============================================================== */}
          {sizeOptions.length > 0 ? (
            <section className="px-4 pt-5">
              <div className="mb-3 flex items-baseline justify-between px-1">
                <h2 className="m-0 text-[16px] font-bold" style={{ color: theme.ink }}>
                  اختر الحجم
                </h2>
                {piecesTotal ? (
                  <span className="text-[12px] font-semibold tabular-nums" style={{ color: theme.secondary }}>
                    {Math.round(Number(piecesTotal) / TRAY_REQUIRED)} قطعة من كل صنف
                  </span>
                ) : null}
              </div>

              {/* Layout A & D: Compact 3-Column Elevated Cards (shows sizes + flavors immediately!) */}
              {isCards3Col || isDarkTop ? (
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
                          background: on ? theme.accentSoft : theme.card,
                          border: on ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                          boxShadow: on ? "0 8px 20px -12px rgba(158,41,76,0.38)" : "0 2px 6px rgba(0,0,0,0.03)",
                        }}
                      >
                        {on ? (
                          <span
                            aria-hidden="true"
                            className="absolute end-2 top-2 flex h-4 w-4 items-center justify-center rounded-full text-white"
                            style={{ background: theme.accent }}
                          >
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        ) : null}
                        <span className="text-[15px] font-bold" style={{ color: on ? theme.accent : theme.ink }}>
                          {getTraySizeChipLabel(option.parsed.label)}
                        </span>
                        <span className="text-[11.5px] font-medium tabular-nums" style={{ color: theme.muted }}>
                          {pieces ? `${pieces} قطعة` : option.parsed.label}
                        </span>
                        <span
                          className="mt-0.5 rounded-full px-2.5 py-0.5 text-[12.5px] font-bold"
                          style={{
                            background: on ? theme.accent : theme.surface,
                            color: on ? "#FFFFFF" : theme.ink,
                          }}
                        >
                          <PriceWithRiyalLogo value={option.parsed.price} />
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : isSegmented ? (
                /* Layout B (Terracotta): Warm Tactile Segmented Pill Track */
                <div
                  className="grid grid-cols-3 gap-1.5 rounded-[18px] p-1.5"
                  style={{ background: theme.surface }}
                >
                  {sizeOptions.map((option, index) => {
                    const on = index === safeSizeIndex
                    const pieces = extractPieceCount(option.parsed.label)
                    return (
                      <button
                        key={option.raw}
                        type="button"
                        onClick={() => setSizeIndex(index)}
                        aria-pressed={on}
                        className="flex min-h-[76px] flex-col items-center justify-center gap-0.5 rounded-[14px] border-none px-2 py-2 text-center transition-all"
                        style={
                          on
                            ? {
                                background: theme.card,
                                color: theme.accent,
                                boxShadow: "0 4px 14px rgba(35,26,22,0.1)",
                              }
                            : {
                                background: "transparent",
                                color: theme.ink,
                              }
                        }
                      >
                        <span className="text-[15px] font-extrabold">{getTraySizeChipLabel(option.parsed.label)}</span>
                        <span className="text-[11px] font-medium tabular-nums" style={{ color: theme.muted }}>
                          {pieces ? `${pieces} قطعة` : option.parsed.label}
                        </span>
                        <span className="text-[13px] font-bold" style={{ color: on ? theme.accent : theme.ink }}>
                          <PriceWithRiyalLogo value={option.parsed.price} />
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                /* Layout C (Olive & Pistachio): Crisp Horizontal Stacked Cards with Gold Per-Flavor Pill */
                <div className="grid gap-2">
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
                        className="flex min-h-[62px] w-full items-center justify-between gap-3 rounded-[14px] px-4 py-2.5 text-start transition-all"
                        style={{
                          background: on ? theme.accentSoft : theme.card,
                          border: on ? `2px solid ${theme.accent}` : `1px solid ${theme.border}`,
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full"
                            style={
                              on
                                ? { background: theme.accent, color: "#FFFFFF" }
                                : { border: `1.5px solid ${theme.border}`, color: "transparent" }
                            }
                          >
                            <Check className="h-3 w-3" strokeWidth={3} />
                          </span>
                          <div>
                            <span className="text-[15px] font-bold" style={{ color: theme.ink }}>
                              {getTraySizeChipLabel(option.parsed.label)}
                            </span>
                            {pieces ? (
                              <span className="ms-2 text-[12px] font-medium tabular-nums" style={{ color: theme.muted }}>
                                {pieces} قطعة ({perFlavor} لكل صنف)
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <span className="text-[15px] font-bold" style={{ color: on ? theme.accent : theme.ink }}>
                          <PriceWithRiyalLogo value={option.parsed.price} />
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>
          ) : null}

          {/* =============================================================== */}
          {/* 7-ITEM PICKER — Sticky Warm Progress Bar + Clean 2-Col Cards    */}
          {/* =============================================================== */}
          <section ref={itemsSectionRef} className="mt-6">
            <div
              className="sticky top-0 z-20 border-y px-4 pb-3 pt-3 backdrop-blur-xl"
              style={{
                background: theme.canvas,
                borderColor: theme.border,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-[16px] font-bold" style={{ color: theme.ink }}>
                  اختر {TRAY_REQUIRED} أصناف
                </h2>

                <div className="flex items-center gap-3">
                  {pickedCount > 0 ? (
                    <button
                      type="button"
                      onClick={clearAllPicks}
                      className="border-none bg-transparent p-0 text-[12px] font-semibold"
                      style={{ color: theme.muted }}
                    >
                      مسح
                    </button>
                  ) : null}
                  <span
                    role="status"
                    aria-live="polite"
                    className="rounded-full px-2.5 py-0.5 text-[12px] font-bold tabular-nums"
                    style={{
                      background: full ? theme.successSoft : theme.accentSoft,
                      color: full ? theme.success : theme.accent,
                    }}
                  >
                    {full ? `مكتملة (${TRAY_REQUIRED}/${TRAY_REQUIRED}) ✓` : `${pickedCount} من ${TRAY_REQUIRED}`}
                  </span>
                </div>
              </div>

              {/* 7-Segment Warm Color Progress Bar */}
              <div className="mt-2.5 grid grid-cols-7 gap-1.5" aria-hidden="true">
                {Array.from({ length: TRAY_REQUIRED }).map((_, i) => (
                  <span
                    key={i}
                    className="h-1.5 rounded-full transition-colors duration-200"
                    style={{
                      background:
                        i < pickedCount
                          ? full
                            ? theme.success
                            : theme.accent
                          : theme.border,
                    }}
                  />
                ))}
              </div>

              {/* Live Removable Selected Chips */}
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
                        background: full ? theme.successSoft : theme.accentSoft,
                        borderColor: full ? "transparent" : theme.accentBorder,
                        color: full ? theme.success : theme.accent,
                      }}
                    >
                      <span>{entry.ar}</span>
                      <X className="h-3 w-3 opacity-75" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ) : null}

              {nudgeMessage ? (
                <p className="m-0 mt-2 text-start text-[12px] font-bold" style={{ color: theme.accent }}>
                  {nudgeMessage}
                </p>
              ) : null}
            </div>

            {/* Clean 2-Column Flavor Cards with Appetizing Selected Tint */}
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
                      "flex min-h-[54px] items-center justify-between gap-2 px-3.5 py-2.5 text-start transition-all",
                      isSegmented ? "rounded-full" : "rounded-[14px]",
                      locked && "opacity-40"
                    )}
                    style={{
                      background: isOn ? theme.accentSoft : theme.card,
                      border: isOn ? `1.5px solid ${theme.accent}` : `1px solid ${theme.border}`,
                      color: isOn ? theme.accent : theme.ink,
                      boxShadow: isOn ? "0 6px 14px -10px rgba(0,0,0,0.22)" : "0 1px 3px rgba(0,0,0,0.02)",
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
                          ? { background: theme.accent, color: "#FFFFFF" }
                          : { border: `1.5px solid ${theme.border}`, color: "transparent" }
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
      </div>

      {/* Warm Sticky Bottom Bar */}
      <div
        className="flex-shrink-0 border-t px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        style={{
          background: theme.card,
          borderColor: theme.border,
          boxShadow: "0 -10px 26px -18px rgba(26,23,24,0.22)",
        }}
      >
        <div className="mb-2.5 flex items-center justify-between gap-3">
          <div className="text-start">
            <span className="block text-[11.5px] font-medium" style={{ color: theme.muted }}>
              {selectedSize ? `${getTraySizeChipLabel(selectedSize.parsed.label)}${piecesTotal ? ` · ${piecesTotal} قطعة` : ""}` : ""}
            </span>
            <span className="block text-[21px] font-extrabold" style={{ color: theme.ink }}>
              <PriceWithRiyalLogo value={grandTotal} />
            </span>
          </div>

          <div
            className="flex h-11 items-center rounded-[12px] px-1"
            style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="زيادة الكمية"
              style={{ color: theme.accent }}
            >
              <Plus className="h-4 w-4" />
            </button>
            <span className="min-w-5 text-center text-[15px] font-bold tabular-nums" style={{ color: theme.ink }} aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="flex h-11 w-10 items-center justify-center border-none bg-transparent"
              aria-label="تقليل الكمية"
              style={{ color: theme.accent }}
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
              ? theme.surface
              : addedFeedback
                ? theme.success
                : full
                  ? theme.ctaBg
                  : theme.surface,
            color: outOfStock || !full ? theme.ink : theme.ctaText,
            border: !outOfStock && !full ? `1.5px solid ${theme.border}` : "none",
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

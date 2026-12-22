"use client"

import Image from "next/image"
import { ChevronLeft, ImageIcon, Plus } from "lucide-react"
import { memo } from "react"
import type { MenuItem } from "@/components/cart-provider"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { cn } from "@/lib/utils"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"
import { isAppleVariationId, type AppleVariationId } from "@/lib/preview-design"

export { isAppleVariationId, type AppleVariationId }

function normalizeArabicDisplay(text: string): string {
  return text
    .replaceAll("محشى", "محشي")
    .replace(/(^|[\s\d(])قطعه(?=$|[\s).,،؛:])/g, "$1قطعة")
    .replaceAll("اطلب الان", "اطلب الآن")
}

function splitTrayExclusion(raw: string): { body: string; exclusion: string | null } {
  const normalized = normalizeArabicDisplay(raw)
  const match = normalized.match(/\s*\(?\s*(السعر لا يشمل الصينية)\s*\)?\s*/)
  if (!match) return { body: normalized, exclusion: null }
  const body = normalized
    .replace(match[0], " ")
    .replace(/\s{2,}/g, " ")
    .trim()
  return { body, exclusion: match[1] }
}

export interface AppleVariationTheme {
  id: AppleVariationId
  label: string
  subtitle: string
  isDark: boolean
  canvas: string
  headerBg: string
  surface: string
  surfaceAlt: string
  ink: string
  muted: string
  accent: string
  eyebrow: string
  border: string
  headingFont?: string
}

export const APPLE_VARIATIONS: AppleVariationTheme[] = [
  {
    id: "hero",
    label: "Hero",
    subtitle: "واجهة Apple الرئيسية",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.88)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#C23862",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "hero-bar",
    label: "Hero 2",
    subtitle: "واجهة Hero مع شريط سلة علوي ملوّن",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(250,248,247,0.95)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#C23862",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
    headingFont: "var(--app-font-heading, var(--font-thmanyah-serif-text), var(--font-tajawal), serif)",
  },
  {
    id: "hero-full",
    label: "Hero Full",
    subtitle: "صورة كاملة بحافة الشاشة",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.88)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#C23862",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "hero-full-bar",
    label: "Hero Full 2",
    subtitle: "صورة كاملة مع الشريط العلوي البسيط",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.88)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#C23862",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "story",
    label: "Full Story",
    subtitle: "عرض عمودي ضخم يملأ الشاشة لكل صنف",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.88)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#C23862",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "atelier",
    label: "Atelier",
    subtitle: "عرض افتتاحي فاخر ببطاقات كبيرة بلا إطارات",
    isDark: false,
    canvas: "#F8F7F5",
    headerBg: "rgba(248,247,245,0.96)",
    surface: "#FFFFFF",
    surfaceAlt: "#F2EFEA",
    ink: "#19181D",
    muted: "#6E6B69",
    accent: "#C23862",
    eyebrow: "#C23862",
    border: "#E6E2DC",
  },
]

const OPTION_DOT_SWATCHES = ["#C23862", "#C5A880", "#7D8C75", "#5B6C82", "#6E6E73"]

export function getAppleVariationTheme(id: AppleVariationId): AppleVariationTheme {
  return APPLE_VARIATIONS.find((v) => v.id === id) ?? APPLE_VARIATIONS[0]
}

function VariationPhoto({
  src,
  alt,
  bg,
  className,
  sizes = "320px",
}: {
  src?: string
  alt: string
  bg: string
  className?: string
  sizes?: string
}) {
  if (!src) {
    return (
      <div className={cn("flex items-center justify-center rounded-[inherit]", className)} style={{ background: bg }}>
        <ImageIcon className="h-6 w-6 opacity-35" aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className={cn("relative overflow-hidden rounded-[inherit]", className)} style={{ background: bg }}>
      <Image src={src} alt={alt} fill sizes={sizes} className="object-cover" />
    </div>
  )
}

/**
 * Product Card styled distinctly per preview variation:
 * - hero: Clean full-bleed top-photo Apple card (no inner photo padding or color dots)
 * - hero-full: Tall full-bleed photography card with crisp bottom gradient overlay
 * - hero-split: Frameless boutique gallery tile (photo directly on white canvas + clean typography)
 * - hero-reel: Wide horizontal quick-order row card (photo + title + description + price + add button)
 * - bento: Structured Bento card with wide photo, floating price badge, and full-width bottom action strip
 */
export const ThemedAppleGridCard = memo(function ThemedAppleGridCard({
  item,
  inCartQty,
  isBestSeller,
  theme,
  onOpen,
  compact = false,
}: {
  item: MenuItem
  inCartQty: number
  isBestSeller: boolean
  theme: AppleVariationTheme
  onOpen: (item: MenuItem) => void
  compact?: boolean
}) {
  const isOutOfStock = item.inStock === false
  const optionCount = item.ingredients?.length ?? 0
  const isTray = isTraySizeVariantItem(item)
  const hasOptions = isTray || optionCount > 0 || item.category === "trays" || item.category === "eid"

  /* 1. Hero & Hero 2: Big Full-Bleed Edge-to-Edge Apple TV+ Poster Card (Zero Frame) */
  if (!compact && (theme.id === "hero" || theme.id === "hero-bar")) {
    return (
      <article
        onClick={() => onOpen(item)}
        className={cn(
          "relative aspect-[4/4.6] w-full cursor-pointer overflow-hidden bg-[#1D1D1F] transition-opacity active:opacity-95",
          isOutOfStock && "opacity-55"
        )}
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 440px" }}
      >
        <VariationPhoto
          src={item.image}
          alt={item.name}
          bg={theme.surfaceAlt}
          className="absolute inset-0"
          sizes="(min-width: 1024px) 491px, (min-width: 640px) calc(50vw - 21px), 100vw"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.8) 100%)",
          }}
        />

        {inCartQty > 0 ? (
          <span className="absolute end-4 top-4 flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-[12px] font-bold tabular-nums text-[#1D1D1F] shadow-md">
            {inCartQty}
          </span>
        ) : null}

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 pb-6 pt-14 text-start text-white">
          <div className="min-w-0 flex-1">
            <span className="block text-[11.5px] font-semibold text-white/80">
              {isBestSeller ? "الأكثر طلبًا" : hasOptions ? "خيارات متعددة" : "مختارات أمل سناكس"}
            </span>
            <h3 className="m-0 mt-1 line-clamp-2 text-[24px] font-semibold leading-[1.2] text-white sm:text-[26px]">
              {item.name}
            </h3>
            {item.description ? (
              <p className="m-0 mt-1.5 line-clamp-1 text-[13.5px] text-white/80">
                {item.description}
              </p>
            ) : null}
            <p className="m-0 mt-2 text-[16px] font-semibold text-white">
              <PriceWithRiyalLogo value={item.price} />
            </p>
          </div>

          {!isOutOfStock ? (
            <span className="inline-flex h-10 flex-shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-4 text-[13px] font-semibold text-[#1D1D1F]">
              <span>{isTray ? "صمّم" : "اطلب"}</span>
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          ) : null}
        </div>

        {isOutOfStock ? (
          <span className="absolute inset-x-0 top-1/2 z-20 -translate-y-1/2 bg-black/80 py-1.5 text-center text-[12px] font-medium text-white">
            نفذت الكمية
          </span>
        ) : null}
      </article>
    )
  }

  /* 2. Hero Full: Apple.com Centered Display Title Melting Into Frameless Photo */
  if (!compact && (theme.id === "hero-full" || theme.id === "hero-full-bar")) {
    return (
      <article
        onClick={() => onOpen(item)}
        className={cn(
          "cursor-pointer overflow-hidden bg-[#F5F5F7] pt-9 text-center",
          isOutOfStock && "opacity-55"
        )}
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 480px" }}
      >
        <div className="mx-auto max-w-xl px-5">
          {isBestSeller || hasOptions ? (
            <span className="block text-[12px] font-semibold" style={{ color: theme.eyebrow }}>
              {isBestSeller ? "الأكثر طلبًا" : "خيارات متعددة"}
            </span>
          ) : null}
          <h3 className="m-0 mt-1 text-[28px] font-semibold leading-[1.16] tracking-tight text-[#1D1D1F] sm:text-[36px]">
            {item.name}
          </h3>

          <div className="mt-4 flex items-center justify-center gap-3.5">
            <span className="text-[17px] font-semibold text-[#1D1D1F]">
              <PriceWithRiyalLogo value={item.price} />
            </span>
            {!isOutOfStock ? (
              <span
                className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-medium text-white"
                style={{ background: theme.accent }}
              >
                <span>
                  {isTray
                    ? "صمّم الصينية"
                    : inCartQty > 0
                      ? `في السلة (${inCartQty}) · أضف`
                      : "أضف للسلة"}
                </span>
              </span>
            ) : (
              <span className="text-[13px] font-medium text-[#6E6E73]">نفذت الكمية</span>
            )}
          </div>
        </div>

        <div className="relative mx-auto mt-6 aspect-[4/3.5] w-full max-w-4xl overflow-hidden sm:aspect-[16/9]">
          <VariationPhoto
            src={item.image}
            alt={item.name}
            bg={theme.surfaceAlt}
            className="absolute inset-0"
            sizes="(min-width: 1024px) 896px, 100vw"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16"
            style={{
              background: "linear-gradient(to bottom, #F5F5F7 0%, rgba(245,245,247,0) 100%)",
            }}
          />
        </div>
      </article>
    )
  }

  /* 4. Full Story: Immersive 72dvh Vertical Keynote Card */
  if (!compact && theme.id === "story") {
    return (
      <article
        onClick={() => onOpen(item)}
        className={cn(
          "relative h-[72dvh] min-h-[470px] max-h-[680px] w-full cursor-pointer overflow-hidden bg-[#1D1D1F]",
          isOutOfStock && "opacity-55"
        )}
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 540px" }}
      >
        <VariationPhoto
          src={item.image}
          alt={item.name}
          bg={theme.surfaceAlt}
          className="absolute inset-0"
          sizes="(min-width: 1024px) 896px, 100vw"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0.04) 36%, rgba(0,0,0,0.82) 100%)",
          }}
        />

        <div className="absolute inset-x-0 top-5 flex items-center justify-between px-5 text-white/90">
          <span dir="ltr" className="text-[11px] font-semibold uppercase tracking-[0.2em]">
            AMAL SNACKS
          </span>
          {inCartQty > 0 ? (
            <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-[12px] font-bold tabular-nums text-[#1D1D1F]">
              {inCartQty}
            </span>
          ) : null}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-9 text-center text-white">
          <h3 className="m-0 max-w-[20ch] text-[30px] font-semibold leading-[1.14] tracking-tight text-white sm:text-[40px]">
            {item.name}
          </h3>
          {item.description ? (
            <p className="m-0 mt-2 max-w-[34ch] line-clamp-2 text-[14.5px] leading-relaxed text-white/85">
              {item.description}
            </p>
          ) : null}
          <p className="m-0 mt-3 text-[19px] font-semibold text-white">
            <PriceWithRiyalLogo value={item.price} />
          </p>

          {!isOutOfStock ? (
            <div className="mt-4 flex items-center justify-center">
              <span className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-6 text-[14px] font-semibold text-[#1D1D1F]">
                <span>
                  {isTray
                    ? "صمّم الصينية"
                    : inCartQty > 0
                      ? `في السلة (${inCartQty}) · أضف`
                      : "اطلب الآن"}
                </span>
              </span>
            </div>
          ) : (
            <span className="mt-4 text-[13px] font-medium text-white/80">نفذت الكمية</span>
          )}
        </div>
      </article>
    )
  }

  /* 5. Atelier: Warm Luxury Big Full-Bleed Frameless Editorial Card (60-30-10) */
  if (!compact && theme.id === "atelier") {
    return (
      <article
        onClick={() => onOpen(item)}
        className={cn(
          "flex cursor-pointer flex-col px-4 text-center transition-opacity active:opacity-95",
          isOutOfStock && "opacity-55"
        )}
        style={{ contentVisibility: "auto", containIntrinsicSize: "auto 560px" }}
      >
        <div
          className="relative aspect-[4/3.6] w-full overflow-hidden rounded-[28px] bg-[#F2EFEA]"
          style={{ boxShadow: "0 14px 32px rgba(25,24,29,0.10)" }}
        >
          <VariationPhoto
            src={item.image}
            alt={item.name}
            bg={theme.surfaceAlt}
            className="absolute inset-0"
            sizes="(min-width: 640px) 48vw, 100vw"
          />
          <span
            className="absolute end-4 top-4 inline-flex h-10 items-center rounded-full bg-white/95 px-4 text-[18px] font-extrabold tabular-nums"
            style={{ color: theme.ink, boxShadow: "0 2px 10px rgba(0,0,0,0.08)" }}
          >
            <PriceWithRiyalLogo value={item.price} />
          </span>
          {inCartQty > 0 ? (
            <span
              className="absolute start-4 top-4 flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-[12px] font-bold tabular-nums text-white"
              style={{ background: theme.accent }}
            >
              {inCartQty}
            </span>
          ) : null}
          {isOutOfStock ? (
            <span className="absolute inset-x-0 bottom-0 bg-[#19181D]/80 py-1.5 text-center text-[12px] font-medium text-white">
              نفذت الكمية
            </span>
          ) : null}
        </div>

        <h3 className="m-0 mt-5 text-[22px] font-bold leading-snug" style={{ color: theme.ink }}>
          {normalizeArabicDisplay(item.name)}
        </h3>
        {item.description ? (() => {
          const { body, exclusion } = splitTrayExclusion(item.description)
          return (
            <>
              {body ? (
                <p className="m-0 mt-2 line-clamp-4 px-1 text-[15px] leading-[1.9]" style={{ color: theme.muted }}>
                  {body}
                </p>
              ) : null}
              {exclusion ? (
                <p className="m-0 mt-2 px-1 text-[14px] font-medium leading-relaxed" style={{ color: theme.ink }}>
                  {exclusion}
                </p>
              ) : null}
            </>
          )
        })() : null}

        {!isOutOfStock ? (
          <span
            className="mx-auto mt-5 inline-flex min-h-[52px] items-center justify-center rounded-full px-9 text-[16px] font-bold text-white"
            style={{ background: theme.accent }}
          >
            {isTray ? "صمّم الصينية" : hasOptions ? "اختر الخيارات" : "أضف للسلة"}
          </span>
        ) : null}
      </article>
    )
  }

  /* Compact 2-Column Cards tailored per Design (used for non-featured categories) */
  if (compact) {
    /* Compact · Hero 2: Sharp 10px border card + Thmanyah Serif title + #C23862 pill */
    if (theme.id === "hero-bar") {
      return (
        <article
          onClick={() => onOpen(item)}
          className={cn(
            "flex cursor-pointer flex-col overflow-hidden rounded-[10px] border bg-white transition-transform duration-200 active:scale-[0.985]",
            isOutOfStock && "opacity-55"
          )}
          style={{
            borderColor: inCartQty > 0 ? theme.accent : theme.border,
            contentVisibility: "auto",
            containIntrinsicSize: "auto 260px",
          }}
        >
          <div className="relative aspect-[4/3.5] w-full overflow-hidden">
            <VariationPhoto
              src={item.image}
              alt={item.name}
              bg={theme.surfaceAlt}
              className="absolute inset-0"
              sizes="(min-width: 1024px) 240px, 46vw"
            />
            {inCartQty > 0 ? (
              <span
                className="absolute end-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold text-white tabular-nums"
                style={{ background: theme.accent }}
              >
                {inCartQty}
              </span>
            ) : null}
            {isOutOfStock ? (
              <span className="absolute inset-x-0 bottom-0 bg-black/80 py-1 text-center text-[11px] font-medium text-white">
                نفذت الكمية
              </span>
            ) : null}
          </div>
          <div className="flex flex-1 flex-col p-3 text-start">
            <h3
              className="m-0 line-clamp-2 text-[14px] font-bold leading-[1.35]"
              style={{ color: theme.ink, fontFamily: theme.headingFont }}
            >
              {item.name}
            </h3>
            <div className="mt-auto flex items-center justify-between gap-2 pt-2.5">
              <p className="m-0 text-[13.5px] font-bold" style={{ color: theme.ink }}>
                <PriceWithRiyalLogo value={item.price} />
              </p>
              {!isOutOfStock ? (
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-[8px] text-white"
                  style={{ background: theme.accent }}
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
                </span>
              ) : null}
            </div>
          </div>
        </article>
      )
    }

    /* Compact · Hero Full & Hero Full 2: Frameless Seamless Centered Tile */
    if (theme.id === "hero-full" || theme.id === "hero-full-bar") {
      return (
        <article
          onClick={() => onOpen(item)}
          className={cn(
            "flex cursor-pointer flex-col text-center transition-opacity active:opacity-90",
            isOutOfStock && "opacity-55"
          )}
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 250px" }}
        >
          <div className="relative aspect-[4/3.5] w-full overflow-hidden rounded-[18px] bg-[#E8E8ED]">
            <VariationPhoto
              src={item.image}
              alt={item.name}
              bg={theme.surfaceAlt}
              className="absolute inset-0"
              sizes="(min-width: 1024px) 240px, 46vw"
            />
            {inCartQty > 0 ? (
              <span
                className="absolute end-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold text-white tabular-nums"
                style={{ background: theme.accent }}
              >
                {inCartQty}
              </span>
            ) : null}
            {isOutOfStock ? (
              <span className="absolute inset-x-0 bottom-0 bg-black/80 py-1 text-center text-[11px] font-medium text-white">
                نفذت الكمية
              </span>
            ) : null}
          </div>
          <h3 className="m-0 mt-2.5 line-clamp-2 text-[14.5px] font-semibold leading-snug text-[#1D1D1F]">
            {item.name}
          </h3>
          <div className="mt-1.5 flex items-center justify-center gap-2">
            <span className="text-[13.5px] font-semibold text-[#6E6E73]">
              <PriceWithRiyalLogo value={item.price} />
            </span>
            {!isOutOfStock ? (
              <span
                className="inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold text-white"
                style={{ background: theme.accent }}
              >
                {isTray ? "صمّم" : "أضف"}
              </span>
            ) : null}
          </div>
        </article>
      )
    }

    /* Compact · Full Story: Dark Overlay Poster Tile */
    if (theme.id === "story") {
      return (
        <article
          onClick={() => onOpen(item)}
          className={cn(
            "relative aspect-[3/3.8] w-full cursor-pointer overflow-hidden rounded-[20px] bg-[#1D1D1F] transition-opacity active:opacity-95",
            isOutOfStock && "opacity-55"
          )}
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 260px" }}
        >
          <VariationPhoto
            src={item.image}
            alt={item.name}
            bg={theme.surfaceAlt}
            className="absolute inset-0"
            sizes="(min-width: 1024px) 240px, 46vw"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: "linear-gradient(180deg, rgba(0,0,0,0) 35%, rgba(0,0,0,0.82) 100%)",
            }}
          />
          {inCartQty > 0 ? (
            <span className="absolute end-2.5 top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[10.5px] font-bold text-[#1D1D1F] tabular-nums">
              {inCartQty}
            </span>
          ) : null}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 text-start text-white">
            <div className="min-w-0 flex-1">
              <h3 className="m-0 line-clamp-2 text-[14px] font-semibold leading-snug text-white">
                {item.name}
              </h3>
              <p className="m-0 mt-1 text-[13px] font-semibold text-white/90">
                <PriceWithRiyalLogo value={item.price} />
              </p>
            </div>
            {!isOutOfStock ? (
              <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-white text-[#1D1D1F]">
                <Plus className="h-3.5 w-3.5" strokeWidth={2.3} />
              </span>
            ) : null}
          </div>
          {isOutOfStock ? (
            <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-black/80 py-1 text-center text-[11px] font-medium text-white">
              نفذت الكمية
            </span>
          ) : null}
        </article>
      )
    }

    /* Compact · Atelier: 2-Col Touching Square Cells with 1px Hairline Divider (like Apple) */
    if (theme.id === "atelier") {
      return (
        <article
          onClick={() => onOpen(item)}
          className={cn(
            "flex aspect-square w-full cursor-pointer flex-col justify-between p-3 text-center transition-opacity active:opacity-90",
            isOutOfStock && "opacity-55"
          )}
          style={{
            background: theme.canvas,
            contentVisibility: "auto",
            containIntrinsicSize: "auto 200px",
          }}
        >
          <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-[12px] bg-[#F2EFEA]">
            <VariationPhoto
              src={item.image}
              alt={item.name}
              bg={theme.surfaceAlt}
              className="absolute inset-0"
              sizes="48vw"
            />
            <span
              className="absolute end-1.5 top-1.5 inline-flex h-6 items-center rounded-full bg-white/95 px-2 text-[11px] font-extrabold tabular-nums shadow-sm"
              style={{ color: theme.ink }}
            >
              <PriceWithRiyalLogo value={item.price} />
            </span>
            {inCartQty > 0 ? (
              <span
                className="absolute start-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white tabular-nums"
                style={{ background: theme.accent }}
              >
                {inCartQty}
              </span>
            ) : null}
            {isOutOfStock ? (
              <span className="absolute inset-x-0 bottom-0 bg-[#19181D]/80 py-0.5 text-center text-[10.5px] font-medium text-white">
                نفذت الكمية
              </span>
            ) : null}
          </div>
          <h3 className="m-0 mt-2 line-clamp-1 text-[13px] font-bold leading-snug" style={{ color: theme.ink }}>
            {item.name}
          </h3>
          {!isOutOfStock ? (
            <span
              className="mx-auto mt-1.5 inline-flex h-7 items-center justify-center rounded-full px-3.5 text-[11px] font-bold text-white"
              style={{ background: theme.accent }}
            >
              {isTray ? "صمّم" : hasOptions ? "اختر" : "أضف للسلة"}
            </span>
          ) : null}
        </article>
      )
    }
  }

  /* 6. Hero (Default & Compact Hero): Clean Edge-to-Edge Top-Photo Apple Card */
  return (
    <article
      onClick={() => onOpen(item)}
      className={cn(
        "flex cursor-pointer flex-col overflow-hidden rounded-[22px] bg-white transition-transform duration-200 active:scale-[0.985]",
        isOutOfStock && "opacity-55"
      )}
      style={{
        border: inCartQty > 0 ? `1.5px solid ${theme.accent}` : "1px solid transparent",
        boxShadow: "0 2px 14px rgba(0,0,0,0.035)",
        contentVisibility: "auto",
        containIntrinsicSize: "auto 270px",
      }}
    >
      <div className="relative aspect-[4/3.6] w-full overflow-hidden">
        <VariationPhoto
          src={item.image}
          alt={item.name}
          bg={theme.surfaceAlt}
          className="absolute inset-0"
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 46vw"
        />
        {inCartQty > 0 ? (
          <span
            className="absolute end-2.5 top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold text-white tabular-nums"
            style={{ background: theme.ink }}
          >
            {inCartQty}
          </span>
        ) : null}
        {isOutOfStock ? (
          <span className="absolute inset-x-0 bottom-0 bg-black/80 py-1 text-center text-[11px] font-medium text-white">
            نفذت الكمية
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-3.5 text-start">
        {hasOptions ? (
          <span className="mb-0.5 text-[11px] font-medium" style={{ color: theme.eyebrow }}>
            خيارات متعددة
          </span>
        ) : isBestSeller ? (
          <span className="mb-0.5 text-[11px] font-medium" style={{ color: theme.eyebrow }}>
            الأكثر طلبًا
          </span>
        ) : null}

        <h3
          className="m-0 line-clamp-2 text-[14.5px] font-semibold leading-[1.36]"
          style={{ color: theme.ink }}
        >
          {item.name}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="m-0 text-[13.5px] font-semibold" style={{ color: theme.ink }}>
            <PriceWithRiyalLogo value={item.price} />
          </p>
          {!isOutOfStock ? (
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-full"
              style={{ background: theme.surfaceAlt, color: theme.ink }}
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
})

/**
 * Mid-Grid Full-Width Editorial Spotlight Card themed for any Apple Variation
 */
export function ThemedEditorialSpotlight({
  photos,
  theme,
  onOpenCatering,
}: {
  photos: (string | null)[]
  theme: AppleVariationTheme
  onOpenCatering: () => void
}) {
  const realPhotos = photos.filter((p): p is string => Boolean(p)).slice(0, 3)

  return (
    <article
      onClick={onOpenCatering}
      className="col-span-full cursor-pointer overflow-hidden rounded-[24px] px-5 pb-5 pt-6 text-start transition-transform duration-200 active:scale-[0.992]"
      style={{
        background: theme.surface,
        border: theme.isDark ? `1px solid ${theme.border}` : "none",
        boxShadow: theme.isDark ? "none" : "0 2px 16px rgba(0,0,0,0.035)",
      }}
    >
      <p className="m-0 text-[12px] font-semibold" style={{ color: theme.muted }}>
        كاترينج المناسبات
      </p>
      <h2
        className="m-0 mt-1.5 text-[24px] font-semibold leading-[1.2] sm:text-[28px]"
        style={{ color: theme.ink, fontFamily: theme.headingFont }}
      >
        سفرة تبيّض الوجه.
        <br />
        جاهزة من أول دقيقة.
      </h2>
      <span
        className="mt-2.5 inline-flex items-center gap-0.5 text-[13.5px] font-normal"
        style={{ color: theme.accent }}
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
              className="relative aspect-[4/4.6] overflow-hidden rounded-[16px]"
              style={{ background: theme.surfaceAlt }}
            >
              <Image
                src={url}
                alt={`ضيافة مناسبات أمل سناك ${idx + 1}`}
                fill
                sizes="(min-width: 768px) 280px, 32vw"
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
 * Variation 1: Apple.com Flagship Launch Hero
 * Full-bleed bilingual headline ("AMAL SNACKS") + calm subtitle
 * + full-bleed frameless real menu photo with zero card frame and zero price.
 */
export function AppleFlagshipHeroStage({
  heroItem,
  theme,
  onOpenItem,
}: {
  heroItem?: MenuItem
  theme: AppleVariationTheme
  onOpenItem: (item: MenuItem) => void
}) {
  return (
    <div className="mb-2">
      <section
        className="overflow-hidden pt-8 text-center sm:pt-11"
        style={{ background: theme.canvas }}
      >
        <div className="mx-auto max-w-3xl px-5">
          {theme.id !== "hero" ? (
            <h1
              dir="ltr"
              className="m-0 text-[20px] font-semibold uppercase tracking-[0.2em] sm:text-[26px]"
              style={{ color: theme.ink }}
            >
              AMAL SNACKS
            </h1>
          ) : null}
          <p
            className={cn(
              "mx-auto max-w-[26ch] text-[18px] font-normal leading-[1.45] sm:text-[22px]",
              theme.id === "hero" ? "font-medium" : "mt-2.5"
            )}
            style={{ color: theme.ink }}
          >
            ضيافة يومية وبوفيهات فاخرة تُحضّر طازجة كل يوم.
          </p>
          {heroItem && heroItem.inStock !== false ? (
            <button
              type="button"
              onClick={() => onOpenItem(heroItem)}
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 rounded-[14px] border-none px-6 text-[15px] font-bold text-white transition-transform active:scale-95"
              style={{ background: theme.accent }}
            >
              <span>اطلب الآن</span>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {heroItem?.image ? (
          <button
            type="button"
            onClick={() => onOpenItem(heroItem)}
            aria-label={heroItem.name}
            className="relative mt-6 block aspect-[4/3.1] w-full overflow-hidden border-none bg-transparent p-0 sm:mx-auto sm:mt-8 sm:aspect-[16/9] sm:max-w-5xl"
          >
            <Image
              src={heroItem.image}
              alt={heroItem.name}
              fill
              preload
              sizes="(min-width: 1024px) 1024px, 100vw"
              className="object-cover object-center transition-transform duration-500 active:scale-[1.015]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-14"
              style={{
                background: `linear-gradient(to bottom, ${theme.canvas} 0%, rgba(245,245,247,0) 100%)`,
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
              style={{
                background: `linear-gradient(to top, ${theme.canvas} 0%, rgba(245,245,247,0) 100%)`,
              }}
            />
          </button>
        ) : null}
      </section>
    </div>
  )
}

/**
 * Variation 2: Hero Full — Full-Bleed Cinematic Editorial Photo with Floating Typography
 * Real menu photo fills the stage edge-to-edge, no card frame, no price.
 */
export function AppleHeroFullBleedStage({
  heroItem,
  theme,
  onOpenItem,
  onOpenCatering,
}: {
  heroItem?: MenuItem
  theme: AppleVariationTheme
  onOpenItem: (item: MenuItem) => void
  onOpenCatering: () => void
}) {
  return (
    <section className="relative w-full overflow-hidden" style={{ background: theme.canvas }}>
      <div className="relative h-[58dvh] min-h-[390px] max-h-[560px] w-full">
        {heroItem?.image ? (
          <Image
            src={heroItem.image}
            alt={heroItem.name}
            fill
            preload
            sizes="100vw"
            className="object-cover object-center"
          />
        ) : null}

        {/* Editorial scrim for readable typography, then smooth fade into page canvas at bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              theme.id === "hero-full-bar"
                ? "linear-gradient(180deg, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.14) 26%, rgba(0,0,0,0.08) 44%, rgba(0,0,0,0.55) 72%, rgba(0,0,0,0.28) 88%, rgba(245,245,247,0) 100%)"
                : "linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.08) 38%, rgba(0,0,0,0.55) 72%, rgba(0,0,0,0.28) 88%, rgba(245,245,247,0) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
          style={{
            background: `linear-gradient(to top, ${theme.canvas} 0%, rgba(245,245,247,0.72) 42%, rgba(245,245,247,0) 100%)`,
          }}
        />

        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-3xl flex-col items-center px-5 pb-12 text-center text-white sm:pb-14">
          <h1
            dir="ltr"
            className="m-0 text-[20px] font-semibold uppercase tracking-[0.24em] text-white/95 sm:text-[26px]"
          >
            AMAL SNACKS
          </h1>
          <p className="m-0 mt-2 max-w-[26ch] text-[18px] font-normal leading-[1.4] text-white sm:text-[22px]">
            ضيافة يومية وبوفيهات فاخرة تُحضّر طازجة كل يوم.
          </p>

          <div className="mt-4 flex items-center justify-center gap-2.5">
            {heroItem ? (
              <button
                type="button"
                onClick={() => onOpenItem(heroItem)}
                className="inline-flex min-h-10 items-center gap-1 rounded-full border-none bg-white px-5 text-[13px] font-semibold text-[#1D1D1F] transition-transform active:scale-95"
              >
                <span>الأكثر طلبًا</span>
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onOpenCatering}
              className="inline-flex min-h-10 items-center gap-1 rounded-full border border-white/40 bg-white/15 px-5 text-[13px] font-medium text-white backdrop-blur-md transition-transform active:scale-95"
            >
              <span>كاترينج المناسبات</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

/**
 * Variation 6: Atelier — Quiet Luxury Warm Editorial Hero (frontend-ui-ux 60-30-10)
 * Frameless full-bleed real menu photo melting gently into #FAF8F5 canvas, zero frame & zero price.
 */
export function AppleAtelierHeroStage({
  heroItem,
  theme,
  onOpenItem,
}: {
  heroItem?: MenuItem
  theme: AppleVariationTheme
  onOpenItem: (item: MenuItem) => void
}) {
  return (
    <section className="overflow-hidden pt-10 text-center sm:pt-14" style={{ background: theme.canvas }}>
      <div className="mx-auto max-w-2xl px-6">
        <h1
          dir="ltr"
          className="m-0 text-[11px] font-semibold uppercase tracking-[0.24em]"
          style={{ color: theme.muted }}
        >
          AMAL SNACKS
        </h1>
        <p
          className="mx-auto m-0 mt-3 max-w-[26ch] text-[20px] font-medium leading-relaxed sm:text-[26px]"
          style={{ color: theme.ink }}
        >
          ضيافة يومية وبوفيهات فاخرة تُحضّر طازجة كل يوم.
        </p>
      </div>

      {heroItem?.image ? (
        <button
          type="button"
          onClick={() => onOpenItem(heroItem)}
          aria-label={heroItem.name}
          className="relative mt-8 block aspect-[4/3.1] w-full overflow-hidden border-none bg-transparent p-0 sm:mx-auto sm:aspect-[16/9] sm:max-w-5xl"
        >
          <Image
            src={heroItem.image}
            alt={heroItem.name}
            fill
            preload
            sizes="(min-width: 1024px) 1024px, 100vw"
            className="object-cover object-center transition-transform duration-500 active:scale-[1.015]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16"
            style={{
              background: `linear-gradient(to bottom, ${theme.canvas} 0%, rgba(248,247,245,0) 100%)`,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
            style={{
              background: `linear-gradient(to top, ${theme.canvas} 0%, rgba(248,247,245,0) 100%)`,
            }}
          />
        </button>
      ) : null}
    </section>
  )
}

"use client"

import Image from "next/image"
import { ChevronLeft, ChevronRight, ImageIcon, Sparkles, Truck } from "lucide-react"
import { memo, useRef } from "react"
import type { MenuItem } from "@/components/cart-provider"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { cn } from "@/lib/utils"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"

export type AppleVariationId = "store" | "hero" | "warm" | "pro" | "editorial" | "bento"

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
    id: "store",
    label: "١ · Store",
    subtitle: "شبكة Apple النظيفة",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.88)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#0071E3",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "hero",
    label: "٢ · Hero",
    subtitle: "واجهة Apple الرئيسية",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(255,255,255,0.92)",
    surface: "#FFFFFF",
    surfaceAlt: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#0071E3",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "warm",
    label: "٣ · Warm",
    subtitle: "Apple × هوية أمل الدافئة",
    isDark: false,
    canvas: "#FAF8F5",
    headerBg: "rgba(250,248,245,0.9)",
    surface: "#FFFFFF",
    surfaceAlt: "#F2EDE4",
    ink: "#1A1718",
    muted: "#6B6566",
    accent: "#C23862",
    eyebrow: "#C23862",
    border: "#E5DFD6",
    headingFont: "var(--font-thmanyah-serif-text), var(--font-tajawal), serif",
  },
  {
    id: "pro",
    label: "٤ · Pro Dark",
    subtitle: "تصميم Apple Pro الداكن",
    isDark: true,
    canvas: "#000000",
    headerBg: "rgba(0,0,0,0.82)",
    surface: "#161617",
    surfaceAlt: "#1D1D1F",
    ink: "#F5F5F7",
    muted: "#A1A1A6",
    accent: "#2997FF",
    eyebrow: "#F56300",
    border: "rgba(255,255,255,0.12)",
  },
  {
    id: "editorial",
    label: "٥ · Store Swipe",
    subtitle: "بطاقات عرض أفقية",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.88)",
    surface: "#FFFFFF",
    surfaceAlt: "#EFEFF2",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#0071E3",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
  {
    id: "bento",
    label: "٦ · Bento",
    subtitle: "شبكة Apple Bento",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.9)",
    surface: "#FFFFFF",
    surfaceAlt: "#EFEFF2",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    accent: "#0071E3",
    eyebrow: "#BF4800",
    border: "#E8E8ED",
  },
]

const OPTION_DOT_SWATCHES = ["#C23862", "#C5A880", "#7D8C75", "#5B6C82", "#6E6E73"]

export function isAppleVariationId(val: string | null): val is AppleVariationId {
  return val === "store" || val === "hero" || val === "warm" || val === "pro" || val === "editorial" || val === "bento"
}

export function getAppleVariationTheme(id: AppleVariationId): AppleVariationTheme {
  return APPLE_VARIATIONS.find((v) => v.id === id) ?? APPLE_VARIATIONS[0]
}

export function AppleVariationBar({
  activeId,
  onChange,
  theme,
}: {
  activeId: AppleVariationId
  onChange: (next: AppleVariationId) => void
  theme: AppleVariationTheme
}) {
  return (
    <div
      className="mx-auto max-w-5xl px-4 pt-2"
      aria-label="تنويعات تصميم Apple"
    >
      <div
        className="flex items-center gap-1.5 overflow-x-auto rounded-full p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{
          background: theme.isDark ? "rgba(255,255,255,0.09)" : theme.id === "warm" ? "#EFE9DF" : "#E8E8ED",
        }}
      >
        {APPLE_VARIATIONS.map((v) => {
          const active = v.id === activeId
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => onChange(v.id)}
              aria-pressed={active}
              className="flex min-h-9 flex-shrink-0 items-center justify-center whitespace-nowrap rounded-full border-none px-3.5 text-[12px] transition-all active:scale-[0.97]"
              style={{
                background: active ? (theme.isDark ? "#FFFFFF" : theme.ink) : "transparent",
                color: active ? (theme.isDark ? "#111111" : "#FFFFFF") : theme.ink,
                fontWeight: active ? 600 : 400,
              }}
            >
              {v.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function VariationPhoto({
  src,
  alt,
  bg,
  className,
  sizes = "320px",
  priority = false,
}: {
  src?: string
  alt: string
  bg: string
  className?: string
  sizes?: string
  priority?: boolean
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
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
    </div>
  )
}

/**
 * Shared Ultra-Clean 2-Column Borderless Grid Card adapted dynamically to each Apple Variation Theme
 */
export const ThemedAppleGridCard = memo(function ThemedAppleGridCard({
  item,
  inCartQty,
  isBestSeller,
  theme,
  onOpen,
  priority = false,
}: {
  item: MenuItem
  inCartQty: number
  isBestSeller: boolean
  theme: AppleVariationTheme
  onOpen: (item: MenuItem) => void
  priority?: boolean
}) {
  const isOutOfStock = item.inStock === false
  const optionCount = item.ingredients?.length ?? 0
  const isTray = isTraySizeVariantItem(item)
  const hasOptions = isTray || optionCount > 0 || item.category === "trays" || item.category === "eid"
  const dotCount = isTray ? 3 : Math.min(optionCount, 5)

  return (
    <article
      onClick={() => onOpen(item)}
      className={cn(
        "flex cursor-pointer flex-col overflow-hidden rounded-[22px] p-3.5 transition-transform duration-200 active:scale-[0.985]",
        isOutOfStock && "opacity-55"
      )}
      style={{
        background: theme.surface,
        border: inCartQty > 0 ? `1.5px solid ${theme.accent}` : theme.isDark ? `1px solid ${theme.border}` : "1px solid transparent",
        boxShadow: theme.isDark ? "none" : "0 2px 14px rgba(0,0,0,0.03)",
      }}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-[16px]">
        <VariationPhoto
          src={item.image}
          alt={item.name}
          bg={theme.surfaceAlt}
          priority={priority}
          className="absolute inset-0"
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 30vw, 44vw"
        />
        {inCartQty > 0 ? (
          <span
            className="absolute end-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold text-white tabular-nums"
            style={{ background: theme.isDark ? theme.accent : theme.ink }}
          >
            {inCartQty}
          </span>
        ) : null}
        {isOutOfStock ? (
          <span className="absolute inset-x-0 bottom-0 bg-black/75 py-1 text-center text-[11px] font-medium text-white backdrop-blur-sm">
            نفذت الكمية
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
                background: OPTION_DOT_SWATCHES[idx % OPTION_DOT_SWATCHES.length],
                boxShadow: "inset 0 1px 1px rgba(0,0,0,0.14)",
              }}
            />
          ))}
          {optionCount > 5 ? (
            <span className="text-[10px] font-medium" style={{ color: theme.muted }}>
              +
            </span>
          ) : null}
        </div>
      ) : (
        <div className="mt-2.5" />
      )}

      <div className="mt-2 flex flex-1 flex-col text-start">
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
          className="m-0 line-clamp-2 text-[14.5px] font-semibold leading-[1.38]"
          style={{ color: theme.ink }}
        >
          {item.name}
        </h3>

        <p className="m-0 mt-auto pt-3 text-[13.5px] font-normal" style={{ color: theme.ink }}>
          <PriceWithRiyalLogo value={item.price} />
        </p>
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
      className="col-span-2 cursor-pointer overflow-hidden rounded-[24px] px-5 pb-5 pt-6 text-start transition-transform duration-200 active:scale-[0.992] sm:col-span-3 lg:col-span-4"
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
 * Variation 2: Apple.com Flagship Launch Hero (inspired by user's iPhone homepage screenshot!)
 * Full-bleed centered hero title + calm 2-line subtitle + centered dual pills + centered hero dish
 * + crisp 12px white gap + 3-column edge-to-edge real food mosaic peeking below.
 */
export function AppleFlagshipHeroStage({
  heroItem,
  mosaicItems,
  theme,
  onBrowseMenu,
  onOpenCatering,
  onOpenItem,
}: {
  heroItem?: MenuItem
  mosaicItems: MenuItem[]
  theme: AppleVariationTheme
  onBrowseMenu: () => void
  onOpenCatering: () => void
  onOpenItem: (item: MenuItem) => void
}) {
  const mosaic = mosaicItems.filter((i) => Boolean(i.image)).slice(0, 3)

  return (
    <div className="mb-2">
      <section
        className="px-5 pb-8 pt-9 text-center"
        style={{ background: theme.canvas }}
      >
        <div className="mx-auto max-w-3xl">
          <h1
            className="m-0 text-[38px] font-semibold leading-[1.08] tracking-tight sm:text-[52px]"
            style={{ color: theme.ink }}
          >
            أمل سناك
          </h1>
          <p
            className="mx-auto mt-3 max-w-[26ch] text-[18px] font-normal leading-[1.42] sm:text-[22px]"
            style={{ color: theme.ink }}
          >
            ضيافة يومية وبوفيهات فاخرة تُحضّر طازجة كل يوم.
          </p>

          {/* Centered Dual Apple Pills ("Learn more" + "Shop") */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onBrowseMenu}
              className="flex min-h-11 items-center justify-center rounded-full border-none px-6 text-[15px] font-normal text-white transition-opacity active:opacity-85"
              style={{ background: theme.accent }}
            >
              تصفح القائمة
            </button>
            <button
              type="button"
              onClick={onOpenCatering}
              className="flex min-h-11 items-center justify-center rounded-full bg-transparent px-6 text-[15px] font-normal transition-colors active:bg-black/5"
              style={{ border: `1px solid ${theme.accent}`, color: theme.accent }}
            >
              باقات الكاترينج
            </button>
          </div>

          {heroItem ? (
            <button
              type="button"
              onClick={() => onOpenItem(heroItem)}
              className="mx-auto mt-7 block w-full max-w-[420px] overflow-hidden rounded-[26px] border-none bg-white p-2.5 text-start shadow-[0_12px_36px_rgba(0,0,0,0.08)] transition-transform active:scale-[0.99]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px]">
                <VariationPhoto
                  src={heroItem.image}
                  alt={heroItem.name}
                  bg={theme.surfaceAlt}
                  priority
                  className="absolute inset-0"
                  sizes="(min-width: 768px) 420px, 90vw"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5 pt-3">
                <span className="truncate text-[15px] font-semibold" style={{ color: theme.ink }}>
                  {heroItem.name}
                </span>
                <span className="flex-shrink-0 text-[14px] font-semibold" style={{ color: theme.accent }}>
                  <PriceWithRiyalLogo value={heroItem.price} />
                </span>
              </div>
            </button>
          ) : null}
        </div>
      </section>

      {/* Crisp 12px white divider + Edge-to-Edge 3-Tile Real Food Collage */}
      {mosaic.length > 0 ? (
        <div className="bg-white py-3">
          <div className="mx-auto grid max-w-5xl grid-cols-3 gap-1.5 px-1.5">
            {mosaic.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenItem(item)}
                aria-label={item.name}
                className="group relative aspect-[3/3.5] overflow-hidden rounded-[14px] border-none p-0 text-start"
              >
                <VariationPhoto
                  src={item.image}
                  alt={item.name}
                  bg={theme.surfaceAlt}
                  className="absolute inset-0 transition-transform duration-300 group-active:scale-105"
                  sizes="33vw"
                />
                <span
                  className="absolute inset-x-0 bottom-0 px-2 pb-2 pt-7 text-[11.5px] font-semibold text-white"
                  style={{ background: "linear-gradient(to top, rgba(0,0,0,0.68), rgba(0,0,0,0))" }}
                >
                  <span className="line-clamp-1">{item.name}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Variation 4: Apple Pro Dark Obsidian Flagship Stage
 */
export function AppleProDarkHeroStage({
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
    <section
      className="mx-auto max-w-5xl px-4 pt-3"
    >
      <div
        className="overflow-hidden rounded-[28px] px-5 pb-6 pt-8 text-center"
        style={{
          background: "linear-gradient(180deg, #1C1C1E 0%, #0A0A0B 100%)",
          border: `1px solid ${theme.border}`,
        }}
      >
        <span className="text-[12px] font-semibold" style={{ color: theme.eyebrow }}>
          إصدار الضيافة الفاخرة
        </span>
        <h1
          className="m-0 mt-1.5 text-[34px] font-semibold leading-[1.12] sm:text-[46px]"
          style={{
            background: "linear-gradient(180deg, #FFFFFF 0%, #B8B8BE 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          أمل سناك.
          <br />
          تفاصيل تليق بضيوفك.
        </h1>
        <p className="mx-auto mt-2.5 max-w-[28ch] text-[14.5px] leading-relaxed" style={{ color: theme.muted }}>
          تشكيلة مختارة من الصواني اليومية وبوفيهات المناسبات في الدمام والخبر والظهران.
        </p>

        <div className="mt-5 flex items-center justify-center gap-3">
          {heroItem ? (
            <button
              type="button"
              onClick={() => onOpenItem(heroItem)}
              className="flex min-h-11 items-center justify-center rounded-full border-none px-6 text-[14.5px] font-medium text-white transition-opacity active:opacity-85"
              style={{ background: "#0071E3" }}
            >
              اطلب الأكثر طلبًا
            </button>
          ) : null}
          <button
            type="button"
            onClick={onOpenCatering}
            className="flex min-h-11 items-center justify-center rounded-full bg-transparent px-5 text-[14.5px] font-normal"
            style={{ border: "1px solid rgba(255,255,255,0.28)", color: "#F5F5F7" }}
          >
            باقات الكاترينج
          </button>
        </div>

        {heroItem ? (
          <button
            type="button"
            onClick={() => onOpenItem(heroItem)}
            className="relative mx-auto mt-7 block aspect-[16/10] w-full max-w-[520px] overflow-hidden rounded-[20px] border-none p-0 text-start"
            style={{ border: `1px solid ${theme.border}` }}
          >
            <VariationPhoto
              src={heroItem.image}
              alt={heroItem.name}
              bg="#161617"
              priority
              className="absolute inset-0"
              sizes="(min-width: 768px) 520px, 90vw"
            />
            <span
              className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 px-4 pb-3.5 pt-10 text-white"
              style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82), rgba(0,0,0,0))" }}
            >
              <span className="truncate text-[16px] font-semibold">{heroItem.name}</span>
              <span className="flex-shrink-0 text-[15px] font-semibold text-[#2997FF]">
                <PriceWithRiyalLogo value={heroItem.price} />
              </span>
            </span>
          </button>
        ) : null}
      </div>
    </section>
  )
}

/**
 * Variation 5: Apple Store "The latest." Horizontal Large Swipe Cards
 */
export function AppleEditorialSwipeShelf({
  items,
  theme,
  onOpenItem,
  onOpenCatering,
}: {
  items: MenuItem[]
  theme: AppleVariationTheme
  onOpenItem: (item: MenuItem) => void
  onOpenCatering: () => void
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const showcase = items.slice(0, 6)

  if (showcase.length === 0) return null

  const scrollShelf = (dir: 1 | -1) => {
    scrollRef.current?.scrollBy({ left: dir * 300, behavior: "smooth" })
  }

  return (
    <section className="mx-auto max-w-5xl pt-2">
      <div className="mb-3.5 flex items-end justify-between gap-3 px-4 text-start">
        <div>
          <h1 className="m-0 text-[28px] font-semibold leading-[1.18] sm:text-[36px]" style={{ color: theme.ink }}>
            أمل سناك.{" "}
            <span style={{ color: theme.muted }}>أفضل طريقة لطلب ضيافتك.</span>
          </h1>
          <button
            type="button"
            onClick={onOpenCatering}
            className="mt-1 inline-flex items-center gap-0.5 border-none bg-transparent p-0 text-[13.5px]"
            style={{ color: theme.accent }}
          >
            <span>اكتشف باقات المناسبات</span>
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={() => scrollShelf(1)}
            aria-label="السابق"
            className="flex h-9 w-9 items-center justify-center rounded-full border-none bg-white shadow-sm"
            style={{ color: theme.ink }}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollShelf(-1)}
            aria-label="التالي"
            className="flex h-9 w-9 items-center justify-center rounded-full border-none bg-white shadow-sm"
            style={{ color: theme.ink }}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {showcase.map((item, idx) => (
          <article
            key={item.id}
            onClick={() => onOpenItem(item)}
            className="relative flex h-[340px] w-[78vw] max-w-[320px] flex-shrink-0 snap-start cursor-pointer flex-col justify-between overflow-hidden rounded-[26px] bg-white shadow-[0_6px_26px_rgba(0,0,0,0.07)] transition-transform active:scale-[0.985]"
          >
            <VariationPhoto
              src={item.image}
              alt={item.name}
              bg={theme.surfaceAlt}
              priority={idx < 2}
              className="absolute inset-0"
              sizes="320px"
            />
            <div
              className="relative z-10 px-5 pb-8 pt-5 text-start text-white"
              style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.18) 70%, rgba(0,0,0,0) 100%)" }}
            >
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-white/85">
                {idx === 0 ? "الأكثر طلبًا" : "مختارات اليوم"}
              </span>
              <h2 className="m-0 mt-1 line-clamp-2 text-[22px] font-semibold leading-snug text-white">
                {item.name}
              </h2>
              <p className="m-0 mt-1 text-[14px] font-medium text-white/90">
                ابتداءً من <PriceWithRiyalLogo value={item.price} />
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

/**
 * Variation 6: Apple Keynote Asymmetric Bento Grid Showcase
 */
export function AppleBentoShowcase({
  heroItem,
  trayItem,
  cateringPhoto,
  theme,
  onOpenItem,
  onOpenCatering,
}: {
  heroItem?: MenuItem
  trayItem?: MenuItem
  cateringPhoto?: string | null
  theme: AppleVariationTheme
  onOpenItem: (item: MenuItem) => void
  onOpenCatering: () => void
}) {
  return (
    <section className="mx-auto max-w-5xl px-4 pt-3">
      <div className="grid grid-cols-2 gap-3">
        {/* Full-Width Bento Hero Tile */}
        {heroItem ? (
          <article
            onClick={() => onOpenItem(heroItem)}
            className="col-span-2 grid cursor-pointer grid-cols-1 items-center gap-4 overflow-hidden rounded-[26px] bg-white p-5 shadow-[0_2px_16px_rgba(0,0,0,0.035)] transition-transform active:scale-[0.992] sm:grid-cols-2"
          >
            <div className="text-start">
              <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold" style={{ color: theme.eyebrow }}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                الأكثر طلبًا اليوم
              </span>
              <h2 className="m-0 mt-1.5 text-[24px] font-semibold leading-snug sm:text-[28px]" style={{ color: theme.ink }}>
                {heroItem.name}
              </h2>
              {heroItem.description ? (
                <p className="m-0 mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed" style={{ color: theme.muted }}>
                  {heroItem.description}
                </p>
              ) : null}
              <div className="mt-4 flex items-center gap-3">
                <span className="text-[17px] font-semibold" style={{ color: theme.ink }}>
                  <PriceWithRiyalLogo value={heroItem.price} />
                </span>
                <span
                  className="inline-flex items-center gap-0.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-white"
                  style={{ background: theme.accent }}
                >
                  اطلب الآن
                </span>
              </div>
            </div>
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px]">
              <VariationPhoto
                src={heroItem.image}
                alt={heroItem.name}
                bg={theme.surfaceAlt}
                priority
                className="absolute inset-0"
                sizes="(min-width: 768px) 420px, 88vw"
              />
            </div>
          </article>
        ) : null}

        {/* Bento Tile 2: 7-Item Mixed Tray Quick Launcher */}
        <article
          onClick={() => (trayItem ? onOpenItem(trayItem) : onOpenCatering())}
          className="flex cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] bg-white p-4 text-start shadow-[0_2px_14px_rgba(0,0,0,0.03)] transition-transform active:scale-[0.985]"
        >
          <div>
            <span className="text-[11px] font-semibold" style={{ color: theme.eyebrow }}>
              اختيارك الخاص
            </span>
            <h3 className="m-0 mt-1 text-[17px] font-semibold leading-snug" style={{ color: theme.ink }}>
              {trayItem ? trayItem.name : "صواني التقديم المشكلة"}
            </h3>
            <p className="m-0 mt-1 text-[12px] leading-relaxed" style={{ color: theme.muted }}>
              اختر ٧ أصناف على ذوقك
            </p>
          </div>
          {trayItem?.image ? (
            <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-[14px]">
              <VariationPhoto src={trayItem.image} alt={trayItem.name} bg={theme.surfaceAlt} className="absolute inset-0" sizes="44vw" />
            </div>
          ) : null}
        </article>

        {/* Bento Tile 3: Catering & Eastern Province Free Delivery */}
        <article
          onClick={onOpenCatering}
          className="flex cursor-pointer flex-col justify-between overflow-hidden rounded-[24px] p-4 text-start text-white transition-transform active:scale-[0.985]"
          style={{ background: "#1D1D1F" }}
        >
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2997FF]">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              توصيل مجاني للباقات
            </span>
            <h3 className="m-0 mt-1 text-[17px] font-semibold leading-snug text-white">
              كاترينج المناسبات
            </h3>
            <p className="m-0 mt-1 text-[12px] leading-relaxed text-white/70">
              من ١٥ إلى ٤٠ ضيف · الدمام والخبر والظهران
            </p>
          </div>
          {cateringPhoto ? (
            <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-[14px]">
              <Image src={cateringPhoto} alt="كاترينج المناسبات" fill sizes="44vw" className="object-cover" />
            </div>
          ) : null}
        </article>
      </div>
    </section>
  )
}

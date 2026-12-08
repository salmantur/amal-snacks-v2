"use client"

import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRight, Check, ChevronLeft, ImageIcon, ShoppingBag } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import { useCart, type MenuItem } from "@/components/cart-provider"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { useMenu } from "@/hooks/use-menu"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"
import { cn } from "@/lib/utils"

const APPLE_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'

type CardShowcaseStyle = "poster" | "seamless" | "story"

const STYLE_TABS: { id: CardShowcaseStyle; label: string; description: string }[] = [
  { id: "poster", label: "١ · Poster", description: "بطاقات كاملة بحافة الشاشة بدون إطار — أسلوب Apple TV+" },
  { id: "seamless", label: "٢ · Seamless", description: "صورة كاملة تندمج بسلاسة مع الخلفية — أسلوب Apple.com" },
  { id: "story", label: "٣ · Full Story", description: "عرض عمودي ضخم يملأ الشاشة لكل صنف — أسلوب Apple Keynote" },
]

function isShowcaseStyle(val: string | null): val is CardShowcaseStyle {
  return val === "poster" || val === "seamless" || val === "story"
}

function FullPhoto({
  src,
  alt,
  priority = false,
  sizes = "100vw",
  className,
}: {
  src?: string
  alt: string
  priority?: boolean
  sizes?: string
  className?: string
}) {
  if (!src) {
    return (
      <div className={cn("flex items-center justify-center bg-[#EFEFF2]", className)}>
        <ImageIcon className="h-8 w-8 text-[#C7C7CC]" aria-hidden="true" />
      </div>
    )
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={cn("object-cover object-center", className)}
    />
  )
}

export function AppleCardsShowcase() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { menuItems, isLoading } = useMenu()
  const { orderIds: bestSellerOrder } = useBestSellersConfig()
  const { items: cartItems, addItem, totalItems } = useCart()

  const paramStyle = searchParams.get("style")
  const [style, setStyleState] = useState<CardShowcaseStyle>(() =>
    isShowcaseStyle(paramStyle) ? paramStyle : "poster"
  )
  const [justAddedId, setJustAddedId] = useState<string | null>(null)

  const setStyle = useCallback((next: CardShowcaseStyle) => {
    setStyleState(next)
    try {
      const url = new URL(window.location.href)
      url.searchParams.set("style", next)
      window.history.replaceState(null, "", url)
    } catch {
      // ignore
    }
  }, [])

  const showcaseItems = useMemo(() => {
    const ordered = getBestSellerCandidates(menuItems, bestSellerOrder)
    const withImages = ordered.filter((i) => Boolean(i.image))
    return (withImages.length > 0 ? withImages : ordered).slice(0, 12)
  }, [menuItems, bestSellerOrder])

  const cartQtyById = useMemo(() => {
    const map = new Map<string, number>()
    for (const entry of cartItems) {
      map.set(entry.id, (map.get(entry.id) ?? 0) + entry.quantity)
    }
    return map
  }, [cartItems])

  const handleCardAction = useCallback(
    (item: MenuItem) => {
      if (item.inStock === false) return
      if (isTraySizeVariantItem(item)) {
        router.push(`/product/${item.id}`)
        return
      }
      addItem(item, 1)
      setJustAddedId(item.id)
      window.setTimeout(() => {
        setJustAddedId((curr) => (curr === item.id ? null : curr))
      }, 1200)
    },
    [addItem, router]
  )

  const activeMeta = STYLE_TABS.find((t) => t.id === style) ?? STYLE_TABS[0]
  const pageBg = "#F5F5F7"

  return (
    <div
      dir="rtl"
      className="min-h-dvh pb-[max(4rem,env(safe-area-inset-bottom))]"
      style={{ background: pageBg, color: "#1D1D1F", fontFamily: APPLE_FONT }}
    >
      {/* Top Dark Preview Switcher */}
      <div
        className="sticky top-0 z-50 border-b"
        style={{
          background: "#1D1D1F",
          color: "#FFFFFF",
          borderColor: "rgba(255,255,255,0.12)",
        }}
      >
        <div className="mx-auto flex h-11 max-w-5xl items-center justify-between gap-2 px-3">
          <Link
            href="/"
            className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-semibold text-white/90 no-underline transition-colors hover:bg-white/20"
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>الرئيسية</span>
          </Link>

          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="inline-flex flex-shrink-0 rounded-full bg-white/10 p-0.5">
              {STYLE_TABS.map((tab) => {
                const active = tab.id === style
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStyle(tab.id)}
                    aria-pressed={active}
                    className="whitespace-nowrap rounded-full border-none px-2.5 py-1 text-[11.5px] font-semibold transition-colors"
                    style={
                      active
                        ? { background: "#FFFFFF", color: "#111111" }
                        : { background: "transparent", color: "rgba(255,255,255,0.78)" }
                    }
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </div>

          <Link
            href="/checkout"
            aria-label="السلة"
            className="relative flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/10 text-white no-underline"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={1.7} />
            {totalItems > 0 ? (
              <span className="absolute -bottom-0.5 -end-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0071E3] px-1 text-[9.5px] font-bold tabular-nums text-white">
                {totalItems}
              </span>
            ) : null}
          </Link>
        </div>
      </div>

      {/* Minimal Page Title Bar */}
      <header className="mx-auto max-w-5xl px-5 pb-5 pt-6 text-center">
        <p dir="ltr" className="m-0 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#6E6E73]">
          AMAL SNACKS · PRODUCT CARDS
        </p>
        <h1 className="m-0 mt-1.5 text-[24px] font-semibold tracking-tight text-[#1D1D1F] sm:text-[32px]">
          {activeMeta.label}
        </h1>
        <p className="mx-auto m-0 mt-1 max-w-[36ch] text-[13.5px] text-[#6E6E73]">
          {activeMeta.description}
        </p>
      </header>

      {isLoading ? (
        <div className="mx-auto max-w-5xl space-y-3">
          <div className="aspect-[4/4.2] w-full bg-[#E8E8ED] motion-safe:animate-pulse" />
          <div className="aspect-[4/4.2] w-full bg-[#E8E8ED] motion-safe:animate-pulse" />
        </div>
      ) : null}

      {/* ================================================================
          STYLE 1: FULL-BLEED POSTER (Apple TV+ / Apple Music Featured)
          Big, full edge-to-edge, zero frame, crisp 10px white gallery gap
         ================================================================ */}
      {!isLoading && style === "poster" ? (
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-2.5 bg-white sm:grid-cols-2">
          {showcaseItems.map((item, idx) => {
            const qty = cartQtyById.get(item.id) ?? 0
            const added = justAddedId === item.id
            const isTray = isTraySizeVariantItem(item)
            const hasOptions = isTray || (item.ingredients?.length ?? 0) > 0
            return (
              <article
                key={item.id}
                onClick={() => handleCardAction(item)}
                className="relative aspect-[4/4.6] w-full cursor-pointer overflow-hidden bg-[#1D1D1F] transition-opacity active:opacity-95"
              >
                <FullPhoto
                  src={item.image}
                  alt={item.name}
                  priority={idx < 2}
                  sizes="(min-width: 640px) 50vw, 100vw"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.78) 100%)",
                  }}
                />

                {qty > 0 ? (
                  <span className="absolute end-4 top-4 flex h-7 min-w-7 items-center justify-center rounded-full bg-white px-2 text-[12px] font-bold tabular-nums text-[#1D1D1F] shadow-md">
                    {qty}
                  </span>
                ) : null}

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 pb-6 pt-14 text-start text-white">
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-semibold text-white/80">
                      {idx === 0 ? "الأكثر طلبًا" : hasOptions ? "خيارات متعددة" : "مختارات أمل سناكس"}
                    </span>
                    <h2 className="m-0 mt-1 line-clamp-2 text-[24px] font-semibold leading-[1.2] text-white sm:text-[26px]">
                      {item.name}
                    </h2>
                    {item.description ? (
                      <p className="m-0 mt-1.5 line-clamp-1 text-[13.5px] text-white/80">
                        {item.description}
                      </p>
                    ) : null}
                    <p className="m-0 mt-2 text-[16px] font-semibold text-white">
                      <PriceWithRiyalLogo value={item.price} />
                    </p>
                  </div>

                  <span
                    className="inline-flex h-10 flex-shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold backdrop-blur-md transition-transform active:scale-95"
                    style={
                      added
                        ? { background: "#1E6B45", color: "#FFFFFF" }
                        : { background: "rgba(255,255,255,0.92)", color: "#1D1D1F" }
                    }
                  >
                    {added ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>أُضيف</span>
                      </>
                    ) : (
                      <>
                        <span>{isTray ? "صمّم" : "اطلب"}</span>
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </>
                    )}
                  </span>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      {/* ================================================================
          STYLE 2: SEAMLESS STUDIO FADE (Apple.com Flagship Product Page)
          Centered Apple typography melting into frameless full-width photo
         ================================================================ */}
      {!isLoading && style === "seamless" ? (
        <div className="divide-y-[10px] divide-white">
          {showcaseItems.map((item, idx) => {
            const qty = cartQtyById.get(item.id) ?? 0
            const added = justAddedId === item.id
            const isTray = isTraySizeVariantItem(item)
            const hasOptions = isTray || (item.ingredients?.length ?? 0) > 0
            return (
              <article
                key={item.id}
                onClick={() => handleCardAction(item)}
                className="cursor-pointer overflow-hidden bg-[#F5F5F7] pt-9 text-center"
              >
                <div className="mx-auto max-w-xl px-5">
                  {idx === 0 || hasOptions ? (
                    <span className="block text-[12px] font-semibold text-[#BF4800]">
                      {idx === 0 ? "الأكثر طلبًا" : "خيارات متعددة"}
                    </span>
                  ) : null}
                  <h2 className="m-0 mt-1 text-[28px] font-semibold leading-[1.16] tracking-tight text-[#1D1D1F] sm:text-[36px]">
                    {item.name}
                  </h2>
                  {item.description ? (
                    <p className="mx-auto m-0 mt-2 max-w-[34ch] text-[15px] leading-relaxed text-[#6E6E73]">
                      {item.description}
                    </p>
                  ) : null}

                  <div className="mt-4 flex items-center justify-center gap-3.5">
                    <span className="text-[17px] font-semibold text-[#1D1D1F]">
                      <PriceWithRiyalLogo value={item.price} />
                    </span>
                    <span
                      className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[13.5px] font-medium text-white transition-transform active:scale-95"
                      style={{ background: added ? "#1E6B45" : "#0071E3" }}
                    >
                      {added ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>تمت الإضافة</span>
                        </>
                      ) : (
                        <>
                          <span>{isTray ? "صمّم الصينية" : qty > 0 ? `في السلة (${qty}) · أضف` : "أضف للسلة"}</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>

                <div className="relative mx-auto mt-6 aspect-[4/3.5] w-full max-w-4xl overflow-hidden sm:aspect-[16/9]">
                  <FullPhoto
                    src={item.image}
                    alt={item.name}
                    priority={idx < 2}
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
          })}
        </div>
      ) : null}

      {/* ================================================================
          STYLE 3: FULL-SCREEN STORY DECK (Apple Event Immersive Vertical)
          Tall 72dvh full-bleed cards with centered display typography
         ================================================================ */}
      {!isLoading && style === "story" ? (
        <div className="mx-auto max-w-4xl space-y-2.5 bg-white">
          {showcaseItems.map((item, idx) => {
            const qty = cartQtyById.get(item.id) ?? 0
            const added = justAddedId === item.id
            const isTray = isTraySizeVariantItem(item)
            return (
              <article
                key={item.id}
                onClick={() => handleCardAction(item)}
                className="relative h-[72dvh] min-h-[470px] max-h-[680px] w-full cursor-pointer overflow-hidden bg-[#1D1D1F]"
              >
                <FullPhoto
                  src={item.image}
                  alt={item.name}
                  priority={idx < 1}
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
                  <span dir="ltr" className="rounded-full bg-black/35 px-2.5 py-0.5 text-[11px] font-medium tabular-nums backdrop-blur-md">
                    {String(idx + 1).padStart(2, "0")} / {String(showcaseItems.length).padStart(2, "0")}
                  </span>
                </div>

                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-9 text-center text-white">
                  <h2 className="m-0 max-w-[20ch] text-[30px] font-semibold leading-[1.14] tracking-tight text-white sm:text-[40px]">
                    {item.name}
                  </h2>
                  {item.description ? (
                    <p className="m-0 mt-2 max-w-[34ch] line-clamp-2 text-[14.5px] leading-relaxed text-white/85">
                      {item.description}
                    </p>
                  ) : null}
                  <p className="m-0 mt-3 text-[19px] font-semibold text-white">
                    <PriceWithRiyalLogo value={item.price} />
                  </p>

                  <div className="mt-4 flex items-center justify-center gap-2.5">
                    <span
                      className="inline-flex h-11 items-center gap-1.5 rounded-full px-6 text-[14px] font-semibold transition-transform active:scale-95"
                      style={
                        added
                          ? { background: "#1E6B45", color: "#FFFFFF" }
                          : { background: "#FFFFFF", color: "#1D1D1F" }
                      }
                    >
                      {added ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>أُضيف للسلة</span>
                        </>
                      ) : (
                        <span>{isTray ? "صمّم الصينية" : qty > 0 ? `في السلة (${qty}) · أضف` : "اطلب الآن"}</span>
                      )}
                    </span>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

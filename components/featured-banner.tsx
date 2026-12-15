import Image from "next/image"
import type { MenuItem } from "@/components/cart-provider"
import type { AppleVariationTheme } from "@/components/home-apple-variations"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { bannerPhoto, cropStyle, type BannerConfig } from "@/lib/banner"

interface Props {
  item: MenuItem
  config: BannerConfig
  theme: AppleVariationTheme
  onOpenCatering?: () => void
  onOpen?: (item: MenuItem) => void
  preview?: "mobile" | "desktop"
}

export function FeaturedBanner({ item, config, theme, onOpen, onOpenCatering, preview }: Props) {
  const photo = bannerPhoto(config, item.image)
  const full = ["hero-full", "hero-full-bar", "story"].includes(theme.id)
  const overlay = full && Boolean(photo)
  const atelier = theme.id === "atelier"
  const textOnly = atelier && !photo
  const desktop = preview === "desktop"
  const open = () => onOpen?.(item)
  const image = photo && (
    <Image src={photo} alt={item.name} fill preload={!preview}
      sizes={full ? "100vw" : "(min-width: 1024px) 1024px, 100vw"}
      className="object-cover" style={cropStyle(config)} />
  )

  return (
    <section dir="rtl" className="relative isolate overflow-hidden text-center"
      style={{ background: theme.canvas, color: overlay ? "white" : theme.ink }}>
      {overlay && (
        <>
          {image}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-14"
            style={{ background: `linear-gradient(to top, ${theme.canvas}, transparent)` }} />
        </>
      )}
      <div className="relative mx-auto flex max-w-3xl flex-col items-center justify-end gap-3 px-5"
        style={{
          minHeight: overlay ? (preview ? (desktop ? 464 : 490) : "clamp(390px,58dvh,560px)") : undefined,
          paddingTop: full ? 72 : atelier ? 40 : 32,
          paddingBottom: overlay ? 56 : photo ? 0 : textOnly ? 40 : 32,
        }}>
        <h1 className="max-w-full text-balance text-2xl font-semibold leading-snug [overflow-wrap:anywhere]"
          style={textOnly ? { fontFamily: theme.headingFont, fontSize: "clamp(1.875rem, 5vw, 2.5rem)" } : undefined}>
          {config.headline?.trim() || item.name}
        </h1>
        {config.product_subtitle?.trim() && (
          <p className="max-w-[26ch] whitespace-pre-line text-lg leading-relaxed [overflow-wrap:anywhere]">
            {config.product_subtitle}
          </p>
        )}
        {config.show_price !== false && <PriceWithRiyalLogo value={item.price} />}
        <div className="flex max-w-full flex-wrap justify-center gap-2.5" style={textOnly ? { marginTop: 8 } : undefined}>
          <button type="button" onClick={open} disabled={!onOpen}
            className="min-h-11 max-w-full rounded-full px-5 py-2 text-sm font-semibold [overflow-wrap:anywhere]"
            style={{ background: overlay ? "white" : theme.ink, color: overlay ? "#1A1718" : theme.canvas }}>
            {config.cta?.trim() || "عرض المنتج"}
          </button>
          {full && (
            <button type="button" onClick={onOpenCatering} disabled={!onOpenCatering}
              className="min-h-11 rounded-full border border-current bg-white/15 px-5 py-2 text-sm font-medium backdrop-blur-md">
              كاترينج المناسبات
            </button>
          )}
        </div>
      </div>
      {photo && !overlay && (
        <button type="button" onClick={open} disabled={!onOpen} aria-label={item.name}
          className="relative mx-auto mt-6 block aspect-[4/3.1] w-full max-w-5xl overflow-hidden sm:mt-8 sm:aspect-video"
          style={preview ? { aspectRatio: desktop ? "16/9" : "4/3.1", marginTop: desktop ? 32 : 24 } : undefined}>
          {image}
          <span aria-hidden className="absolute inset-0"
            style={{ background: `linear-gradient(to bottom, ${theme.canvas}, transparent 56px, transparent calc(100% - 80px), ${theme.canvas})` }} />
        </button>
      )}
    </section>
  )
}

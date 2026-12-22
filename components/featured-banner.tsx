import Image from "next/image"
import type { MenuItem } from "@/components/cart-provider"
import type { AppleVariationTheme } from "@/components/home-apple-variations"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { bannerPhoto, cropStyle, destination, editableBanner, type BannerConfig } from "@/lib/banner"

interface Props {
  item?: MenuItem | null
  config: BannerConfig
  theme: AppleVariationTheme
  onOpenCatering?: () => void
  onOpen?: (item: MenuItem) => void
  preview?: "mobile" | "desktop"
}

export function FeaturedBanner({ item, config, theme, onOpen, onOpenCatering, preview }: Props) {
  const c = editableBanner(config)
  const product = c.mode === "product" ? item : null
  if (c.mode === "hidden" || (c.mode === "product" && !product)) return null

  const photo = bannerPhoto(c, product?.image || "")
  const full = ["hero-full", "hero-full-bar", "story"].includes(theme.id)
  const overlay = full && Boolean(photo)
  const atelier = theme.id === "atelier"
  const desktop = preview === "desktop"
  const align = c.alignment ?? "center"
  const bg = !config.mode && product ? overlay ? "#1a1718" : theme.canvas : c.bg_from
  const ink = c.text_color || (overlay && !config.mode ? "#ffffff" : theme.ink)
  const headline = c.headline?.trim() || product?.name
  const href = destination(c.href)
  const open = () => {
    if (preview) return
    if (href) window.location.assign(href)
    else if (product) onOpen?.(product)
  }
  const image = photo && (
    <Image src={photo} alt={product?.name || headline || "صورة البانر"} fill preload={!preview}
      sizes={full ? "100vw" : "(min-width: 1024px) 1024px, 100vw"}
      className="object-cover" style={cropStyle(c)} />
  )
  const ctaLabel = c.cta?.trim().replaceAll("اطلب الان", "اطلب الآن")
  const hasContent = headline || c.subtitle || ctaLabel || product
  const button = "min-h-11 max-w-full rounded-full px-5 py-2 text-sm font-semibold [overflow-wrap:anywhere]"
  const buttonStyle = { background: overlay ? "white" : theme.ink, color: overlay ? "#1A1718" : theme.canvas }

  return (
    <section dir="rtl" className="relative isolate overflow-hidden"
      style={{ background: bg, color: ink, textAlign: align, fontFamily: "var(--app-font-body, var(--font-thmanyah-sans))" }}>
      {overlay && hasContent && <>
        {image}
        <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(transparent," + bg + " 90%)" }} />
      </>}
      {hasContent && <div className="relative mx-auto flex max-w-3xl flex-col justify-end gap-3 px-5"
        style={{
          alignItems: align === "center" ? "center" : align === "start" ? "flex-start" : "flex-end",
          minHeight: overlay ? (preview ? (desktop ? 464 : 490) : "clamp(390px,58dvh,560px)") : undefined,
          paddingTop: full ? 72 : atelier ? 40 : 32,
          paddingBottom: overlay ? 56 : photo ? 0 : atelier ? 40 : 32,
        }}>
        {headline && <h1 className="max-w-full text-balance text-2xl font-semibold leading-snug [overflow-wrap:anywhere]"
          style={atelier && !photo ? { fontFamily: theme.headingFont, fontSize: preview ? desktop ? 40 : 30 : "clamp(1.875rem, 5vw, 2.5rem)" } : undefined}>
          {headline}
        </h1>}
        {c.subtitle && <p className="max-w-[26ch] whitespace-pre-line text-lg leading-relaxed [overflow-wrap:anywhere]">{c.subtitle}</p>}
        {product && c.show_price !== false && <PriceWithRiyalLogo value={product.price} />}
        {ctaLabel && <div className="flex max-w-full flex-wrap gap-2.5">
          {href && !preview
            ? <a className={button} style={buttonStyle} href={href}>{ctaLabel}</a>
            : <button type="button" onClick={open} disabled={!onOpen} className={button} style={buttonStyle}>{ctaLabel}</button>}
          {full && !config.mode && product && (
            <button type="button" onClick={onOpenCatering} disabled={!onOpenCatering}
              className="min-h-11 rounded-full border border-current bg-white/15 px-5 py-2 text-sm font-medium">
              كاترينج المناسبات
            </button>
          )}
        </div>}
      </div>}
      {photo && (!overlay || !hasContent) && (
        <button type="button" onClick={open} disabled={!!preview || (!product && !href)} aria-label={product?.name || headline || "صورة البانر"}
          className="relative mx-auto block aspect-[4/3.1] w-full max-w-5xl overflow-hidden sm:aspect-video"
          style={{ aspectRatio: !hasContent ? "2.5/1" : preview ? desktop ? "16/9" : "4/3.1" : undefined,
            marginTop: hasContent ? preview ? desktop ? 32 : 24 : "clamp(24px, 5vw, 32px)" : 0 }}>
          {image}
          {hasContent && <span aria-hidden className="absolute inset-0"
            style={{ background: `linear-gradient(to bottom, ${bg}, transparent 56px, transparent calc(100% - 80px), ${bg})` }} />}
        </button>
      )}
    </section>
  )
}

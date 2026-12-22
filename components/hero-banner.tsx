"use client"

import Image from "next/image"
import { useState } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { ShoppingBag, Sparkles } from "lucide-react"
import { DEFAULT_BANNER, type BannerConfig } from "@/lib/banner"
import { FeaturedBanner } from "./featured-banner"
import { getAppleVariationTheme } from "./home-apple-variations"
import { useMenu } from "@/hooks/use-menu"
import { bannerPhoto, cropStyle } from "@/lib/banner"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { trackStorefrontEvent } from "@/lib/storefront-events"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"

const ProductDrawer = dynamic(
  () => import("@/components/product-drawer").then((mod) => ({ default: mod.ProductDrawer })),
  { ssr: false }
)

export function HeroBanner({ config = DEFAULT_BANNER }: { config?: BannerConfig }) {
  const router = useRouter()
  const { menuItems } = useMenu()
  const [drawerOpen, setDrawerOpen] = useState(false)

  const featuredProduct = config.featured_product_id
    ? menuItems.find((m) => m.id === config.featured_product_id) || null
    : null

  // Tray products sized via ingredients get their own full page (the TrayPicker layout)
  // instead of the drawer.
  const openFeaturedProduct = () => {
    if (featuredProduct && isTraySizeVariantItem(featuredProduct)) {
      router.push(`/product/${featuredProduct.id}`)
      return
    }
    setDrawerOpen(true)
  }

  if (config.mode) {
    return <>
      <FeaturedBanner config={config} item={featuredProduct} theme={getAppleVariationTheme("hero")} onOpen={openFeaturedProduct} />
      {featuredProduct && drawerOpen && <ProductDrawer product={featuredProduct} open onClose={() => setDrawerOpen(false)} />}
    </>
  }

  if (config.full_design_mode && config.full_design_url) {
    return (
      <div
        className="relative mx-4 mt-4 overflow-hidden rounded-[2rem] md:rounded-3xl"
        style={{ aspectRatio: "2.5/1" }}
      >
        <Image
          src={config.full_design_url}
          alt="banner design"
          fill
          sizes="(max-width: 768px) 100vw, 1200px"
          quality={80}
          className="object-cover"
          style={{
            objectPosition: `${config.image_position_x}% ${config.image_position_y}%`,
            transform: `scale(${config.image_scale / 100})`,
          }}
          priority
        />
      </div>
    )
  }

  if (featuredProduct) {
    const photo = bannerPhoto(config, featuredProduct.image)
    return (
      <>
        <div
          className="relative mx-4 mt-4 overflow-hidden rounded-[2rem] md:rounded-3xl"
          style={{
            background: `linear-gradient(135deg, ${config.bg_from}, ${config.bg_to})`,
          }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.22),transparent_38%)]" />
          <div className="relative flex min-h-[180px] items-stretch">
            <div className="flex min-w-0 flex-1 flex-col justify-between p-5 sm:p-6" dir="rtl">
              <span className="self-start rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-foreground backdrop-blur-sm">
                {config.featured_product_label || "جديد"}
              </span>

              <div className="mt-3">
                <h2 className="line-clamp-2 text-xl font-black leading-tight text-foreground">
                  {config.headline || featuredProduct.name}
                </h2>
                {(config.product_subtitle ?? featuredProduct.nameEn) ? (
                  <p className="mt-0.5 text-xs text-foreground/60">
                    {(config.product_subtitle ?? featuredProduct.nameEn)}
                  </p>
                ) : null}
                {config.show_price !== false && <p className="mt-1 text-lg font-black text-foreground/80">
                  <PriceWithRiyalLogo value={featuredProduct.price} />
                </p>}
              </div>

              <button
                type="button"
                onClick={() => {
                  trackStorefrontEvent("hero_feature_opened", {
                    productId: featuredProduct.id,
                    category: featuredProduct.category,
                    mode: "details",
                  })
                  openFeaturedProduct()
                }}
                className="mt-4 flex min-h-11 self-start items-center gap-2 rounded-full bg-foreground px-4 text-sm font-bold text-background shadow-lg"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                {(config.cta || "عرض المنتج").replaceAll("اطلب الان", "اطلب الآن")}
              </button>
            </div>

            {photo && <button
              type="button"
              onClick={() => {
                trackStorefrontEvent("hero_feature_opened", {
                  productId: featuredProduct.id,
                  category: featuredProduct.category,
                  mode: "details",
                })
                openFeaturedProduct()
              }}
              className="relative w-[38%] min-w-[8.75rem] flex-shrink-0 transition-opacity active:opacity-90 sm:w-40"
              aria-label={`عرض تفاصيل ${featuredProduct.name}`}
            >
                <Image
                  src={photo}
                  style={cropStyle(config)}
                  alt={config.headline || featuredProduct.name}
                  fill
                  sizes="(max-width: 640px) 38vw, 160px"
                  quality={70}
                  priority
                  className="object-cover"
                  />
              <div className="absolute bottom-2 start-2 rounded-full bg-black/30 px-2 py-0.5 text-[10px] text-white backdrop-blur-sm">
                التفاصيل
              </div>
            </button>}
          </div>

          <div className="absolute end-3 top-3 opacity-30">
            <Sparkles className="h-4 w-4 text-foreground" />
          </div>
        </div>

        <ProductDrawer
          product={featuredProduct}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        />
      </>
    )
  }

  const hasImage = Boolean(config.image_url)

  return (
    <div
      className="relative mx-4 mt-4 overflow-hidden rounded-[2rem] p-6 text-center md:rounded-3xl"
      style={{ background: `linear-gradient(135deg, ${config.bg_from}, ${config.bg_to})` }}
    >
      {hasImage ? (
        <div className="absolute inset-0 overflow-hidden rounded-[2rem] md:rounded-3xl">
          <Image
            src={config.image_url!}
            alt="banner"
            fill
            sizes="(max-width: 768px) 100vw, 1200px"
            quality={75}
            className="object-cover"
            style={{
              opacity: config.image_opacity / 100,
              objectPosition: `${config.image_position_x}% ${config.image_position_y}%`,
              transform: `scale(${config.image_scale / 100})`,
            }}
            priority
          />
        </div>
      ) : null}
      <div className="relative z-10">
        {config.show_badge && config.badge ? (
          <span className="text-sm font-medium text-primary">{config.badge}</span>
        ) : null}
        <h2 className="mt-2 text-3xl font-bold text-foreground">{config.title}</h2>
        {config.show_subtitle && config.subtitle ? (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {config.subtitle}
          </p>
        ) : null}
      </div>
    </div>
  )
}

"use client"

import dynamic from "next/dynamic"
import { HomeAppleDesign } from "@/components/home-apple-design"
import type { StorefrontHomeData } from "@/lib/storefront-home-data"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"

export type HomePreviewVariant = "studio" | "soft" | "market" | "editorial"

function MultiDesignPreview({ storefrontData }: { storefrontData?: StorefrontHomeData }) {
  const { design, setDesign, appleVariation, setAppleVariation, bannerHidden, hideBanner } = usePreviewDesign(storefrontData?.design)

  return (
    <>
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        appleVariation={appleVariation}
        onAppleVariationChange={setAppleVariation}
        hidden={bannerHidden}
        onHide={hideBanner}
      />
      <HomeAppleDesign variationId={appleVariation} storefrontData={storefrontData} />
    </>
  )
}

// Opt-in legacy design previews (?homeui=studio|soft|market) - code-split into their own chunk.
const StudioPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.StudioPreview))
const SoftPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.SoftPreview))
const MarketPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.MarketPreview))

export function HomeLayoutPreview({
  variant,
  storefrontData,
}: {
  variant: HomePreviewVariant
  storefrontData?: StorefrontHomeData
}) {
  if (variant === "soft") return <SoftPreview banner={storefrontData?.banner} />
  if (variant === "market") return <MarketPreview banner={storefrontData?.banner} />
  if (variant === "editorial") return <MultiDesignPreview storefrontData={storefrontData} />
  return <StudioPreview banner={storefrontData?.banner} />
}

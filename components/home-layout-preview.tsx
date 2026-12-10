"use client"

import dynamic from "next/dynamic"
import { HomeAppleDesign } from "@/components/home-apple-design"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"

export type HomePreviewVariant = "studio" | "soft" | "market" | "editorial"

function MultiDesignPreview({ bestSellerOrder }: { bestSellerOrder?: string[] }) {
  const { design, setDesign, appleVariation, setAppleVariation, bannerHidden, hideBanner } = usePreviewDesign()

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
      <HomeAppleDesign variationId={appleVariation} initialBestSellerOrder={bestSellerOrder} />
    </>
  )
}

// Opt-in legacy design previews (?homeui=studio|soft|market) - code-split into their own chunk.
const StudioPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.StudioPreview))
const SoftPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.SoftPreview))
const MarketPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.MarketPreview))

export function HomeLayoutPreview({
  variant,
  bestSellerOrder,
}: {
  variant: HomePreviewVariant
  bestSellerOrder?: string[]
}) {
  if (variant === "soft") return <SoftPreview />
  if (variant === "market") return <MarketPreview />
  if (variant === "editorial") return <MultiDesignPreview bestSellerOrder={bestSellerOrder} />
  return <StudioPreview />
}

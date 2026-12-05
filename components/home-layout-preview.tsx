"use client"

import dynamic from "next/dynamic"
import { HomeAppleDesign } from "@/components/home-apple-design"
import { HomeAsosDesign } from "@/components/home-asos-design"
import { HomeEasyDesign } from "@/components/home-easy-design"
import { HomeExpressDesign } from "@/components/home-express-design"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"

export type HomePreviewVariant = "studio" | "soft" | "market" | "editorial"

function MultiDesignPreview() {
  const { design, setDesign, bannerHidden, hideBanner } = usePreviewDesign()

  return (
    <>
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />
      {design === "asos" ? (
        <HomeAsosDesign />
      ) : design === "easy" ? (
        <HomeEasyDesign />
      ) : design === "express" ? (
        <HomeExpressDesign />
      ) : (
        <HomeAppleDesign />
      )}
    </>
  )
}

// Opt-in legacy design previews (?homeui=studio|soft|market) - code-split into their own chunk.
const StudioPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.StudioPreview))
const SoftPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.SoftPreview))
const MarketPreview = dynamic(() => import("./home-preview-legacy").then((m) => m.MarketPreview))

export function HomeLayoutPreview({
  variant,
}: {
  variant: HomePreviewVariant
}) {
  if (variant === "soft") return <SoftPreview />
  if (variant === "market") return <MarketPreview />
  if (variant === "editorial") return <MultiDesignPreview />
  return <StudioPreview />
}

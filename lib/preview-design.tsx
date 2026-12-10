"use client"

import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { X } from "lucide-react"
import { useStorefrontDesign } from "@/hooks/use-storefront-design"

export type PreviewDesignMode = "apple"
export type AppleVariationId = "hero" | "hero-bar" | "hero-full" | "hero-full-bar" | "story" | "atelier"

const BANNER_HIDDEN_KEY = "amal_preview_switcher_hidden"

export function isAppleVariationId(val: string | null): val is AppleVariationId {
  return val === "hero" || val === "hero-bar" || val === "hero-full" || val === "hero-full-bar" || val === "story" || val === "atelier"
}

export function usePreviewDesign(initialDesign?: AppleVariationId) {
  const searchParams = useSearchParams()
  const paramVariant = searchParams.get("variant")
  const design: PreviewDesignMode = "apple"
  const { design: savedDesign } = useStorefrontDesign(initialDesign)
  const [override, setOverride] = useState<AppleVariationId | null>(null)
  const appleVariation: AppleVariationId = override ?? (isAppleVariationId(paramVariant) ? paramVariant : savedDesign)
  const [bannerHidden, setBannerHidden] = useState(false)

  useEffect(() => {
    try {
      setBannerHidden(window.sessionStorage.getItem(BANNER_HIDDEN_KEY) === "1")
    } catch {
      // ignore
    }
  }, [])

  // Keep browser chrome theme-color synced cleanly
  useEffect(() => {
    let meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) {
      meta = document.createElement("meta")
      meta.setAttribute("name", "theme-color")
      document.head.appendChild(meta)
    }
    meta.setAttribute("content", "#FFFFFF")
  }, [])

  const setDesign = useCallback((_next: PreviewDesignMode) => {
    // Apple is the sole active design
  }, [])

  const setAppleVariation = useCallback((next: AppleVariationId) => {
    setOverride(next)
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete("design")
      url.searchParams.set("variant", next)
      window.history.replaceState(null, "", url)
    } catch {
      // ignore
    }
  }, [setOverride])

  const hideBanner = useCallback(() => {
    setBannerHidden(true)
    try {
      window.sessionStorage.setItem(BANNER_HIDDEN_KEY, "1")
    } catch {
      // ignore
    }
  }, [])

  return { design, setDesign, appleVariation, setAppleVariation, bannerHidden: bannerHidden || searchParams.get("preview") !== "1", hideBanner }
}

export const APPLE_VARIATION_TABS: { id: AppleVariationId; label: string }[] = [
  { id: "hero", label: "Hero" },
  { id: "hero-bar", label: "Hero 2" },
  { id: "hero-full", label: "Hero Full" },
  { id: "hero-full-bar", label: "Hero Full 2" },
  { id: "story", label: "Full Story" },
  { id: "atelier", label: "Atelier" },
]

export function PreviewDesignSwitcher({
  appleVariation,
  onAppleVariationChange,
  hidden,
  onHide,
}: {
  design?: PreviewDesignMode
  onChange?: (next: PreviewDesignMode) => void
  appleVariation?: AppleVariationId
  onAppleVariationChange?: (next: AppleVariationId) => void
  hidden: boolean
  onHide: () => void
}) {
  if (hidden || !onAppleVariationChange) return null

  return (
    <div
      dir="rtl"
      className="relative z-50 flex h-10 items-center justify-between gap-2 px-2.5 text-[11.5px]"
      style={{
        background: "#1D1D1F",
        color: "#FFFFFF",
        borderBottom: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      <div className="flex min-w-0 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="flex-shrink-0 font-bold text-white/85">Apple</span>
        <div
          className="inline-flex flex-shrink-0 rounded-full bg-white/10 p-0.5"
          aria-label="تنويعات تصميم Apple"
        >
          {APPLE_VARIATION_TABS.map((tab) => {
            const active = appleVariation === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onAppleVariationChange(tab.id)}
                aria-pressed={active}
                className="whitespace-nowrap rounded-full border-none px-2.5 py-1 text-[11.5px] font-semibold outline-none transition-colors focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]"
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

      <button
        type="button"
        onClick={onHide}
        aria-label="إخفاء شريط المعاينة"
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent text-white/70 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

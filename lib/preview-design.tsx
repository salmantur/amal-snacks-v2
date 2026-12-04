"use client"

import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { X } from "lucide-react"

export type PreviewDesignMode = "apple" | "asos"

const STORAGE_KEY = "amal_preview_design_mode"
const BANNER_HIDDEN_KEY = "amal_preview_switcher_hidden"

function readStoredDesign(): PreviewDesignMode {
  if (typeof window === "undefined") return "apple"
  try {
    const val = window.localStorage.getItem(STORAGE_KEY)
    if (val === "apple" || val === "asos") return val
  } catch {
    // ignore storage errors
  }
  return "apple"
}

export function usePreviewDesign() {
  const searchParams = useSearchParams()
  const paramDesign = searchParams.get("design")
  const [design, setDesignState] = useState<PreviewDesignMode>(() => {
    if (paramDesign === "apple" || paramDesign === "asos") return paramDesign
    return readStoredDesign()
  })
  const [bannerHidden, setBannerHidden] = useState(false)

  useEffect(() => {
    if (paramDesign === "apple" || paramDesign === "asos") {
      setDesignState(paramDesign)
      try {
        window.localStorage.setItem(STORAGE_KEY, paramDesign)
      } catch {
        // ignore
      }
      return
    }
    setDesignState(readStoredDesign())
  }, [paramDesign])

  useEffect(() => {
    try {
      setBannerHidden(window.sessionStorage.getItem(BANNER_HIDDEN_KEY) === "1")
    } catch {
      // ignore
    }
  }, [])

  // Keep browser chrome theme-color synced with the active design
  useEffect(() => {
    const color = design === "asos" ? "#121212" : "#FFFFFF"
    let meta = document.querySelector('meta[name="theme-color"]')
    if (!meta) {
      meta = document.createElement("meta")
      meta.setAttribute("name", "theme-color")
      document.head.appendChild(meta)
    }
    meta.setAttribute("content", color)
  }, [design])

  const setDesign = useCallback((next: PreviewDesignMode) => {
    setDesignState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
      const url = new URL(window.location.href)
      url.searchParams.set("design", next)
      window.history.replaceState(null, "", url)
    } catch {
      // ignore
    }
  }, [])

  const hideBanner = useCallback(() => {
    setBannerHidden(true)
    try {
      window.sessionStorage.setItem(BANNER_HIDDEN_KEY, "1")
    } catch {
      // ignore
    }
  }, [])

  return { design, setDesign, bannerHidden, hideBanner }
}

export function PreviewDesignSwitcher({
  design,
  onChange,
  hidden,
  onHide,
}: {
  design: PreviewDesignMode
  onChange: (next: PreviewDesignMode) => void
  hidden: boolean
  onHide: () => void
}) {
  if (hidden) return null
  const isAsos = design === "asos"

  return (
    <div
      dir="rtl"
      className="relative z-50 flex h-10 items-center justify-between gap-2 px-3 text-[11.5px]"
      style={{
        background: isAsos ? "#000000" : "#1D1D1F",
        color: "#FFFFFF",
        borderBottom: "1px solid rgba(255,255,255,0.12)",
      }}
    >
      <div className="flex items-center gap-1.5">
        <span className="hidden text-white/60 sm:inline">معاينة التصميم:</span>
        <div className="inline-flex rounded-full bg-white/10 p-0.5">
          <button
            type="button"
            onClick={() => onChange("apple")}
            aria-pressed={design === "apple"}
            className="rounded-full border-none px-3 py-1 text-[11.5px] font-extrabold transition-colors"
            style={
              design === "apple"
                ? { background: "#FFFFFF", color: "#1D1D1F" }
                : { background: "transparent", color: "rgba(255,255,255,0.75)" }
            }
          >
            ١ · Apple
          </button>
          <button
            type="button"
            onClick={() => onChange("asos")}
            aria-pressed={design === "asos"}
            className="rounded-full border-none px-3 py-1 text-[11.5px] font-extrabold transition-colors"
            style={
              design === "asos"
                ? { background: "#FFFFFF", color: "#000000" }
                : { background: "transparent", color: "rgba(255,255,255,0.75)" }
            }
          >
            ٢ · ASOS
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onHide}
        aria-label="إخفاء شريط المعاينة"
        className="flex h-8 w-8 items-center justify-center rounded-full border-none bg-transparent text-white/70 hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

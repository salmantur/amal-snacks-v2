"use client"

import { useCallback, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { X } from "lucide-react"

export type PreviewDesignMode = "apple" | "asos" | "easy" | "express"

const STORAGE_KEY = "amal_preview_design_mode"
const BANNER_HIDDEN_KEY = "amal_preview_switcher_hidden"

function isDesignMode(val: string | null): val is PreviewDesignMode {
  return val === "apple" || val === "asos" || val === "easy" || val === "express"
}

function readStoredDesign(): PreviewDesignMode {
  if (typeof window === "undefined") return "apple"
  try {
    const val = window.localStorage.getItem(STORAGE_KEY)
    if (isDesignMode(val)) return val
  } catch {
    // ignore storage errors
  }
  return "apple"
}

export function usePreviewDesign() {
  const searchParams = useSearchParams()
  const paramDesign = searchParams.get("design")
  const [design, setDesignState] = useState<PreviewDesignMode>(() => {
    if (isDesignMode(paramDesign)) return paramDesign
    return readStoredDesign()
  })
  const [bannerHidden, setBannerHidden] = useState(false)

  useEffect(() => {
    if (isDesignMode(paramDesign)) {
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

  // Keep browser chrome theme-color synced cleanly
  useEffect(() => {
    const color = design === "easy" || design === "express" ? "#FAF8F5" : "#FFFFFF"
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

const DESIGN_TABS: { id: PreviewDesignMode; label: string }[] = [
  { id: "apple", label: "١ · Apple" },
  { id: "asos", label: "٢ · ASOS" },
  { id: "easy", label: "٣ · سريع" },
  { id: "express", label: "٤ · خطوة واحدة" },
]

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
      <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="hidden text-white/60 sm:inline">التصميم:</span>
        <div className="inline-flex rounded-full bg-white/10 p-0.5">
          {DESIGN_TABS.map((tab) => {
            const active = design === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChange(tab.id)}
                aria-pressed={active}
                className="whitespace-nowrap rounded-full border-none px-2.5 py-1 text-[11.5px] font-bold transition-colors"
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

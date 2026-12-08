"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  applyStorefrontFonts,
  DEFAULT_STOREFRONT_FONTS,
  normalizeStorefrontFonts,
  STOREFRONT_FONTS_CACHE_KEY,
  STOREFRONT_FONTS_KEY,
  type StorefrontFontsConfig,
} from "@/lib/storefront-fonts"

const TABLE = "app_settings"

function cache(cfg: StorefrontFontsConfig) {
  try {
    window.localStorage.setItem(STOREFRONT_FONTS_CACHE_KEY, JSON.stringify(cfg))
  } catch {
    // ignore storage errors
  }
}

export function useStorefrontFonts() {
  const [config, setConfig] = useState<StorefrontFontsConfig>(DEFAULT_STOREFRONT_FONTS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let cancelled = false
    try {
      const raw = window.localStorage.getItem(STOREFRONT_FONTS_CACHE_KEY)
      if (raw) applyStorefrontFonts(normalizeStorefrontFonts(JSON.parse(raw)))
    } catch {
      // ignore bad cache
    }
    void (async () => {
      const { data, error: loadError } = await supabase.from(TABLE).select("value").eq("key", STOREFRONT_FONTS_KEY).single()
      if (cancelled) return
      if (loadError && loadError.code !== "PGRST116") {
        setError(loadError.message)
      } else {
        const next = normalizeStorefrontFonts(data?.value)
        setConfig(next)
        applyStorefrontFonts(next)
        cache(next)
      }
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [supabase])

  async function saveConfig(next: StorefrontFontsConfig) {
    const normalized = normalizeStorefrontFonts(next)
    const { error: saveError } = await supabase.from(TABLE).upsert({ key: STOREFRONT_FONTS_KEY, value: normalized }, { onConflict: "key" })
    if (saveError) {
      setError(saveError.message)
      throw saveError
    }
    setError(null)
    setConfig(normalized)
    applyStorefrontFonts(normalized)
    cache(normalized)
  }

  return { config, loading, error, saveConfig }
}

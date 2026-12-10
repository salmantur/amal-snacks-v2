"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import type { AppleVariationId } from "@/lib/preview-design"
import {
  DEFAULT_STOREFRONT_DESIGN,
  normalizeCheckoutDesign,
  normalizeStorefrontDesign,
  STOREFRONT_CHECKOUT_CACHE_KEY,
  STOREFRONT_DESIGN_CACHE_KEY,
  STOREFRONT_DESIGN_KEY,
} from "@/lib/storefront-design"

const TABLE = "app_settings"

function readCache(key: string, fallback: AppleVariationId = DEFAULT_STOREFRONT_DESIGN): AppleVariationId {
  if (typeof window === "undefined") return fallback
  try {
    return normalizeStorefrontDesign(window.localStorage.getItem(key))
  } catch {
    return fallback
  }
}

function writeCache(key: string, id: AppleVariationId) {
  try {
    window.localStorage.setItem(key, id)
  } catch {
    // ignore storage errors
  }
}

/** The storefront & checkout templates chosen in /admin/appearance (stored in app_settings). */
export function useStorefrontDesign(initialDesign?: AppleVariationId) {
  const hasInitialDesign = initialDesign !== undefined
  const [design, setDesign] = useState<AppleVariationId>(() => readCache(STOREFRONT_DESIGN_CACHE_KEY))
  const [checkoutDesign, setCheckoutDesign] = useState<AppleVariationId>(() =>
    readCache(STOREFRONT_CHECKOUT_CACHE_KEY, readCache(STOREFRONT_DESIGN_CACHE_KEY))
  )
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    if (hasInitialDesign) return
    let cancelled = false
    void (async () => {
      const { data, error: loadError } = await supabase.from(TABLE).select("value").eq("key", STOREFRONT_DESIGN_KEY).single()
      if (cancelled) return
      if (loadError && loadError.code !== "PGRST116") {
        setError(loadError.message)
      } else {
        const nextStorefront = normalizeStorefrontDesign(data?.value)
        const nextCheckout = normalizeCheckoutDesign(data?.value)
        setDesign(nextStorefront)
        setCheckoutDesign(nextCheckout)
        writeCache(STOREFRONT_DESIGN_CACHE_KEY, nextStorefront)
        writeCache(STOREFRONT_CHECKOUT_CACHE_KEY, nextCheckout)
      }
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [hasInitialDesign, supabase])

  async function saveTemplates(nextStorefront: AppleVariationId, nextCheckout: AppleVariationId) {
    const { error: saveError } = await supabase
      .from(TABLE)
      .upsert(
        { key: STOREFRONT_DESIGN_KEY, value: { variant: nextStorefront, checkoutVariant: nextCheckout } },
        { onConflict: "key" }
      )
    if (saveError) {
      setError(saveError.message)
      throw saveError
    }
    setError(null)
    setDesign(nextStorefront)
    setCheckoutDesign(nextCheckout)
    writeCache(STOREFRONT_DESIGN_CACHE_KEY, nextStorefront)
    writeCache(STOREFRONT_CHECKOUT_CACHE_KEY, nextCheckout)
  }

  async function saveDesign(next: AppleVariationId) {
    await saveTemplates(next, checkoutDesign)
  }

  return { design: initialDesign ?? design, checkoutDesign, loading: !hasInitialDesign && loading, error, saveDesign, saveTemplates }
}

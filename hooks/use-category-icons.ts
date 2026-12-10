"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { CATEGORY_ICONS_KEY, normalizeIconsMap, type CategoryIconsMap } from "@/lib/category-icons"

export type { CategoryIconsMap } from "@/lib/category-icons"

const TABLE = "app_settings"
const CACHE_KEY = "amal_category_icons"

function readCache(): CategoryIconsMap {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    return raw ? normalizeIconsMap(JSON.parse(raw)) : {}
  } catch {
    return {}
  }
}

function writeCache(map: CategoryIconsMap) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(map))
  } catch {
    // ignore storage errors
  }
}

export function useCategoryIcons(initialIcons?: CategoryIconsMap) {
  const hasInitialIcons = initialIcons !== undefined
  const [icons, setIcons] = useState<CategoryIconsMap>(readCache)
  const [loading, setLoading] = useState(true)
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    if (hasInitialIcons) return
    let cancelled = false
    void (async () => {
      const { data } = await supabase.from(TABLE).select("value").eq("key", CATEGORY_ICONS_KEY).single()
      if (cancelled) return
      const next = normalizeIconsMap(data?.value)
      setIcons(next)
      writeCache(next)
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [hasInitialIcons, supabase])

  async function saveCategoryIcon(categoryId: string, url: string | null) {
    const next = { ...icons }
    if (url && url.trim()) {
      next[categoryId] = url.trim()
    } else {
      delete next[categoryId]
    }
    const { error } = await supabase
      .from(TABLE)
      .upsert({ key: CATEGORY_ICONS_KEY, value: next }, { onConflict: "key" })
    if (error) throw error
    setIcons(next)
    writeCache(next)
  }

  return { icons: initialIcons ?? icons, loading: !hasInitialIcons && loading, saveCategoryIcon }
}

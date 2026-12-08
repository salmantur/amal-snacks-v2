"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"

const TABLE = "app_settings"
const KEY = "category_icons"
const CACHE_KEY = "amal_category_icons"

export type CategoryIconsMap = Record<string, string>

function normalizeIconsMap(raw: unknown): CategoryIconsMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  const out: CategoryIconsMap = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === "string" && typeof v === "string" && v.trim()) {
      out[k] = v.trim()
    }
  }
  return out
}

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

export function useCategoryIcons() {
  const [icons, setIcons] = useState<CategoryIconsMap>(readCache)
  const [loading, setLoading] = useState(true)
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      const { data } = await supabase.from(TABLE).select("value").eq("key", KEY).single()
      if (cancelled) return
      const next = normalizeIconsMap(data?.value)
      setIcons(next)
      writeCache(next)
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [supabase])

  async function saveCategoryIcon(categoryId: string, url: string | null) {
    const next = { ...icons }
    if (url && url.trim()) {
      next[categoryId] = url.trim()
    } else {
      delete next[categoryId]
    }
    const { error } = await supabase
      .from(TABLE)
      .upsert({ key: KEY, value: next }, { onConflict: "key" })
    if (error) throw error
    setIcons(next)
    writeCache(next)
  }

  return { icons, loading, saveCategoryIcon }
}

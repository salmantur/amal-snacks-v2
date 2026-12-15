"use client"

import { useEffect, useMemo, useState } from "react"
import { createClient } from "@/lib/supabase/client"

import { saveBanner } from "@/lib/save-banner"
import { BANNER_KEY as KEY, DEFAULT_STORE, isNowInSchedule, normalizeConfig, normalizeStore, uid,
  type BannerConfig, type BannerStore, type BannerVersion, type BannerVersionKind } from "@/lib/banner"
export { DEFAULT_BANNER, type BannerConfig, type BannerVersion, type BannerVersionKind, type BannerSchedule } from "@/lib/banner"

const TABLE = "app_settings"

export function useBannerConfig() {
  const [store, setStore] = useState<BannerStore>(DEFAULT_STORE)
  const [loadError, setLoadError] = useState(false)
  const [loading, setLoading] = useState(true)
  const supabase = useMemo(() => createClient(), [])

  const config = useMemo(() => {
    if (isNowInSchedule(store.schedule) && store.schedule.config) return store.schedule.config
    return store.published
  }, [store])

  async function persist(nextStore: BannerStore) {
    if (loading || loadError) throw new Error("تعذر تحميل البانر")
    const persisted = await saveBanner(nextStore, nextStore.published !== store.published || nextStore.schedule !== store.schedule)
    setStore(persisted)
  }

  function addHistory(base: BannerStore, kind: BannerVersionKind, cfg: BannerConfig): BannerStore {
    const entry: BannerVersion = {
      id: uid(),
      kind,
      saved_at: new Date().toISOString(),
      config: cfg,
    }
    return { ...base, history: [entry, ...base.history].slice(0, 3) }
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      const { data, error } = await supabase.from(TABLE).select("value").eq("key", KEY).maybeSingle()
      if (cancelled) return
      setLoadError(Boolean(error))
      const parsed = normalizeStore(data?.value)
      setStore(parsed)
      setLoading(false)
    }
    load().catch(() => {
      if (!cancelled) { setLoadError(true); setLoading(false) }
    })
    return () => { cancelled = true }
  }, [supabase])

  async function saveDraft(draftConfig: BannerConfig) {
    const normalized = normalizeConfig(draftConfig)
    const next = addHistory({ ...store, draft: normalized }, "draft", normalized)
    await persist(next)
  }

  async function publishDraft(draftConfig?: BannerConfig) {
    const normalized = normalizeConfig(draftConfig ?? store.draft)
    const nextBase: BannerStore = {
      ...store,
      published: normalized,
      schedule: { ...store.schedule, enabled: false },
      draft: normalized,
    }
    const next = addHistory(nextBase, "published", normalized)
    await persist(next)
  }

  async function scheduleDraft(startAt: string, endAt: string, draftConfig?: BannerConfig) {
    const normalized = normalizeConfig(draftConfig ?? store.draft)
    const nextBase: BannerStore = {
      ...store,
      schedule: {
        enabled: true,
        start_at: startAt,
        end_at: endAt,
        config: normalized,
      },
    }
    const next = addHistory(nextBase, "scheduled", normalized)
    await persist(next)
  }

  async function clearSchedule() {
    const next: BannerStore = {
      ...store,
      schedule: {
        enabled: false,
        start_at: null,
        end_at: null,
        config: null,
      },
    }
    await persist(next)
  }

  async function restoreVersionToDraft(versionId: string) {
    const version = store.history.find((v) => v.id === versionId)
    if (!version) return
    await saveDraft(version.config)
  }

  return {
    config,
    loading,
    loadError,
    draft: store.draft,
    published: store.published,
    schedule: store.schedule,
    history: store.history,
    saveDraft,
    publishDraft,
    scheduleDraft,
    clearSchedule,
    restoreVersionToDraft,
  }
}

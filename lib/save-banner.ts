"use server"

import { updateTag } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { BANNER_KEY, normalizeStore, type BannerStore } from "@/lib/banner"

export async function saveBanner(store: BannerStore, publish: boolean) {
  const client = await createClient()
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) throw new Error("يرجى تسجيل الدخول مجددًا")
  // The settings row also holds the live version. An older editor tab must
  // never roll back a newer publication when saving just its draft.
  if (!publish) {
    const current = await client.from("app_settings").select("value").eq("key", BANNER_KEY).maybeSingle()
    if (current.error) throw current.error
    const live = normalizeStore(current.data?.value)
    store = { ...store, published: live.published, schedule: live.schedule }
  }
  const result = await client.from("app_settings")
    .upsert({ key: BANNER_KEY, value: store }, { onConflict: "key" }).select("key").single()
  if (result.error) throw result.error
  if (publish) {
    updateTag(BANNER_KEY)
    if (store.published.mode === "product" || (!store.published.mode && store.published.featured_product_id)) updateTag("menu")
  }
  return store
}

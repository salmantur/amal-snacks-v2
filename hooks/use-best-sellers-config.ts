"use client"

import { useEffect, useMemo, useState } from "react"
import { BEST_SELLERS_ORDER_KEY, normalizeBestSellerOrder } from "@/lib/best-sellers"
import { createClient } from "@/lib/supabase/client"

const TABLE = "app_settings"
const EMPTY_ORDER: string[] = []

export function useBestSellersConfig(initialOrderIds?: string[]) {
  const [orderIds, setOrderIds] = useState<string[]>()
  const hasInitialOrder = initialOrderIds !== undefined
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    if (hasInitialOrder) return
    let active = true

    async function load() {
      const { data } = await supabase.from(TABLE).select("value").eq("key", BEST_SELLERS_ORDER_KEY).single()
      if (active) setOrderIds(normalizeBestSellerOrder(data?.value))
    }
    void load()
    return () => { active = false }
  }, [hasInitialOrder, supabase])

  async function saveOrder(nextOrderIds: string[]) {
    const normalized = normalizeBestSellerOrder(nextOrderIds)
    await supabase.from(TABLE).upsert({ key: BEST_SELLERS_ORDER_KEY, value: normalized }, { onConflict: "key" })
    setOrderIds(normalized)
  }

  return {
    orderIds: initialOrderIds ?? orderIds ?? EMPTY_ORDER,
    loading: orderIds === undefined && !hasInitialOrder,
    saveOrder,
  }
}

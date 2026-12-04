/**
 * Shared hook for menu data so components reuse one cache entry.
 */
"use client"

import useSWR from "swr"
import type { MenuItem } from "@/components/cart-provider"
import { decodeMenuItems } from "@/lib/text"

export const MENU_API_PATH = "/api/menu"
const IS_DEV = process.env.NODE_ENV !== "production"

const fetcher = async (url: string) => {
  const response = await fetch(url, {
    cache: IS_DEV ? "no-store" : "default",
    headers: IS_DEV ? { "Cache-Control": "no-cache" } : undefined,
  })
  const json = (await response.json()) as {
    data?: MenuItem[]
    error?: string | null
  }

  return {
    error: json.error ?? null,
    data: decodeMenuItems(json.data || []),
  } satisfies { data: MenuItem[]; error: string | null }
}

const SWR_OPTIONS = {
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  dedupingInterval: IS_DEV ? 1000 : 5000,
}

export function useMenu() {
  const { data, error, isLoading } = useSWR<{ data: MenuItem[]; error: string | null }>(
    MENU_API_PATH,
    fetcher,
    SWR_OPTIONS,
  )

  return {
    menuItems: data?.data || [],
    error: error || data?.error || null,
    isLoading,
  }
}

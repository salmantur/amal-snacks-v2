"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { Order } from "@/lib/data"
import { getOrderDayTabs, ORDER_PAGE_SIZE } from "@/lib/admin-order-queue"
import { fetchAdminOrderPage, subscribeToOrders } from "@/lib/orders"

export const ORDERS_POLL_INTERVAL_MS = 60_000

interface OrderQueueSource {
  fetchPage: typeof fetchAdminOrderPage
  subscribe: typeof subscribeToOrders
}

const liveOrders: OrderQueueSource = { fetchPage: fetchAdminOrderPage, subscribe: subscribeToOrders }

interface QueueResult {
  key: string
  orders: Order[]
  count: number
  updatedAt: Date | null
  error: string | null
}

const LOAD_ERROR = "تعذّر تحديث الطلبات. تحقّق من الاتصال ثم أعد المحاولة."

export function useAdminOrderQueue({
  onNewOrder,
  source = liveOrders,
  initialDate,
}: {
  onNewOrder?: (order: Order) => void
  source?: OrderQueueSource
  initialDate?: Date
} = {}) {
  const [dayFilter, setDayFilter] = useState("0")
  const [page, setPage] = useState(0)
  const [calendar, setCalendar] = useState(() => initialDate ?? new Date())
  const [result, setResult] = useState<QueueResult | null>(null)
  const [refreshingKey, setRefreshingKey] = useState<string | null>(null)
  const refreshRef = useRef<(() => void) | null>(null)
  const key = `${dayFilter}:${page}`
  const current = result?.key === key ? result : null

  const refresh = useCallback(() => refreshRef.current?.(), [])
  const selectDay = useCallback((day: string) => {
    setDayFilter(day)
    setPage(0)
  }, [])

  useEffect(() => {
    let active = true
    let inFlight = false
    let queued = false
    let timer: number | undefined

    async function load() {
      if (inFlight) {
        queued = true
        return
      }
      inFlight = true
      setRefreshingKey(key)
      const now = new Date()
      const tab = getOrderDayTabs(initialDate ?? now).find((entry) => entry.key === dayFilter)
      try {
        const next = await source.fetchPage(tab?.date ?? null, dayFilter === "0", page)
        if (!active) return
        const lastPage = Math.max(0, Math.ceil(next.count / ORDER_PAGE_SIZE) - 1)
        if (page > lastPage) {
          setPage(lastPage)
          return
        }
        setCalendar(initialDate ?? now)
        setResult({ key, ...next, updatedAt: new Date(), error: null })
      } catch (error) {
        if (!active) return
        console.error("Failed to refresh admin orders", error)
        setResult((previous) => ({
          key,
          orders: previous?.key === key ? previous.orders : [],
          count: previous?.key === key ? previous.count : 0,
          updatedAt: previous?.key === key ? previous.updatedAt : null,
          error: LOAD_ERROR,
        }))
      } finally {
        inFlight = false
        if (active && queued && !document.hidden) {
          queued = false
          void load()
        } else if (active) {
          queued = false
          setRefreshingKey(null)
        }
      }
    }

    function scheduleRefresh() {
      if (document.hidden) return
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void load(), 100)
    }

    refreshRef.current = scheduleRefresh
    void load()
    const interval = window.setInterval(scheduleRefresh, ORDERS_POLL_INTERVAL_MS)
    window.addEventListener("focus", scheduleRefresh)
    window.addEventListener("online", scheduleRefresh)
    document.addEventListener("visibilitychange", scheduleRefresh)
    return () => {
      active = false
      refreshRef.current = null
      window.clearTimeout(timer)
      window.clearInterval(interval)
      window.removeEventListener("focus", scheduleRefresh)
      window.removeEventListener("online", scheduleRefresh)
      document.removeEventListener("visibilitychange", scheduleRefresh)
    }
  }, [dayFilter, initialDate, key, page, source])

  useEffect(() => source.subscribe((order) => {
    refresh()
    onNewOrder?.(order)
  }, refresh), [onNewOrder, refresh, source])

  return {
    orders: current?.orders ?? [],
    count: current?.count ?? 0,
    loading: current === null,
    refreshing: refreshingKey === key,
    loadError: current?.error ?? null,
    updatedAt: current?.updatedAt ?? null,
    dayFilter,
    selectDay,
    page,
    setPage,
    filterTabs: getOrderDayTabs(calendar),
    refresh,
  }
}

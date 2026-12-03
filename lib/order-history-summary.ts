import type { ExportOrderRow } from "@/lib/order-history-csv"

const localDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Riyadh",
  year: "numeric", month: "2-digit", day: "2-digit",
  weekday: "short", hour: "2-digit", hourCycle: "h23",
})
const money = (cents: number) => (cents / 100).toFixed(2)

function rankCounts(counts: Map<string, number>, limit: number): string[] {
  return [...counts].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b))
    .slice(0, limit).map(([label, count]) => `${label}: ${count}`)
}

export function buildOrderHistorySummary(orders: ExportOrderRow[]): string {
  const status = new Map<string, number>()
  const channels = new Map<string, number>()
  const weekdays = new Map<string, number>()
  const hours = new Map<string, number>()
  const items = new Map<string, number>()
  const months = new Map<string, { count: number; total: number }>()
  const dates: string[] = []
  let active = 0
  let recordedTotal = 0
  let recordedTotals = 0
  let deliveryFees = 0
  let deliveredTotal = 0
  const increment = (map: Map<string, number>, key: string, amount = 1) => {
    map.set(key, (map.get(key) ?? 0) + amount)
  }

  for (const order of orders) {
    const date = new Date(order.created_at)
    const parts = Number.isFinite(date.getTime())
      ? Object.fromEntries(localDate.formatToParts(date).map(({ type, value }) => [type, value]))
      : null
    if (parts) dates.push(`${parts.year}-${parts.month}-${parts.day}`)
    const state = order.status?.toLowerCase().trim()
    const cancelled = state === "cancelled" || state === "canceled"
    increment(status, cancelled ? "cancelled" : ["pending", "preparing", "ready", "delivered"].includes(state ?? "") ? state! : "other")
    if (cancelled) continue

    active++
    const total = order.total !== null && Number.isFinite(Number(order.total)) ? Math.round(Number(order.total) * 100) : 0
    if (order.total !== null && Number.isFinite(Number(order.total))) recordedTotals++
    recordedTotal += total
    if (state === "delivered") deliveredTotal += total
    if (Number.isFinite(Number(order.delivery_fee))) deliveryFees += Math.round(Number(order.delivery_fee) * 100)
    increment(channels, order.order_type === "pickup" || order.order_type === "delivery" ? order.order_type : "other")

    if (parts) {
      const month = `${parts.year}-${parts.month}`
      const bucket = months.get(month) ?? { count: 0, total: 0 }
      months.set(month, { count: bucket.count + 1, total: bucket.total + total })
      increment(weekdays, parts.weekday)
      increment(hours, `${parts.hour}:00`)
    }

    if (!Array.isArray(order.items)) continue
    for (const item of order.items) {
      const name = typeof item?.name === "string" ? item.name.trim().replace(/\s+/g, " ").slice(0, 100) : ""
      const quantity = Number(item?.quantity)
      if (name && Number.isSafeInteger(quantity) && quantity > 0) increment(items, name, quantity)
    }
  }

  const sortedDates = dates.sort()
  const timeline = [...months].sort(([a], [b]) => a.localeCompare(b))
  const older = timeline.slice(0, Math.max(0, timeline.length - 12))
  const historical = older.reduce((sum, [, bucket]) => ({
    count: sum.count + bucket.count, total: sum.total + bucket.total,
  }), { count: 0, total: 0 })

  return [
    "Amal Snacks — full order history summary (SAR, Riyadh time)",
    `Date range: ${sortedDates[0] ?? "—"} to ${sortedDates.at(-1) ?? "—"}`,
    `All saved orders: ${orders.length}`,
    `Order status: ${rankCounts(status, 10).join(", ") || "—"}`,
    "",
    "Figures below exclude cancelled orders. Totals are recorded order values.",
    `Non-cancelled orders: ${active}`,
    `Recorded order value: SAR ${money(recordedTotal)}`,
    `Average recorded order value: ${recordedTotals ? `SAR ${money(Math.round(recordedTotal / recordedTotals))}` : "—"}`,
    `Orders with a recorded total: ${recordedTotals}`,
    `Delivered order value: SAR ${money(deliveredTotal)}`,
    `Delivery fees recorded: SAR ${money(deliveryFees)}`,
    `Order types: ${rankCounts(channels, 3).join(", ") || "—"}`,
    `Ordering by weekday: ${rankCounts(weekdays, 7).join(", ") || "—"}`,
    `Peak ordering hours: ${rankCounts(hours, 6).join(", ") || "—"}`,
    "",
    "Recent months (orders; recorded value):",
    ...(older.length ? [`Before ${timeline.at(-12)?.[0]}: ${historical.count}; SAR ${money(historical.total)}`] : []),
    ...timeline.slice(-12).map(([month, bucket]) => `${month}: ${bucket.count}; SAR ${money(bucket.total)}`),
    "",
    "Top products by units:",
    ...rankCounts(items, 12),
  ].join("\n")
}

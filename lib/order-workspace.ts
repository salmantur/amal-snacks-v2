import type { Order } from "@/lib/data"
import { getSaudiDateKey, MONTH_NAMES } from "@/lib/checkout-schedule"
import { normalizeArabicDigits } from "@/lib/text"

export const ORDER_STATUS_LABELS: Record<Order["status"], string> = {
  pending: "جديد",
  preparing: "قيد التحضير",
  ready: "جاهز",
  delivered: "مكتمل",
}

export function getOrderWorkDate(order: Pick<Order, "createdAt" | "scheduledTime" | "notes">): string {
  const cateringDate = /^تاريخ المناسبة: (\d{4}-\d{2}-\d{2})\s*$/m.exec(order.notes)?.[1]
  if (cateringDate) return cateringDate

  const match = /(?:^|\s)(\d{1,2})\s+(\S+)\s+-/.exec(normalizeArabicDigits(order.scheduledTime ?? ""))
  const month = match ? MONTH_NAMES.indexOf(match[2]) : -1
  const createdKey = getSaudiDateKey(order.createdAt)
  if (!match || month < 0) return createdKey

  // Storefront appointments can be booked up to 30 days ahead without a year in the label.
  const created = new Date(`${createdKey}T00:00:00Z`)
  const day = Number(match[1])
  const rawDate = new Date(Date.UTC(created.getUTCFullYear(), month, day))
  if (rawDate.getUTCMonth() !== month) return createdKey
  if (rawDate < created && created.getUTCMonth() === 11 && month === 0) rawDate.setUTCFullYear(rawDate.getUTCFullYear() + 1)
  return rawDate.toISOString().slice(0, 10)
}

export function matchesOrderSearch(order: Pick<Order, "orderNumber" | "customerName" | "customerPhone">, search: string): boolean {
  const query = normalizeArabicDigits(search).trim().toLowerCase().replace(/^#/, "")
  if (!query) return true
  const phoneDigits = (value: string) => normalizeArabicDigits(value).replace(/\D/g, "")
  return String(order.orderNumber).includes(query) || order.customerName.toLowerCase().includes(query) ||
    (/^[\d\s()+-]+$/.test(query) && phoneDigits(query) !== "" && phoneDigits(order.customerPhone).includes(phoneDigits(query)))
}

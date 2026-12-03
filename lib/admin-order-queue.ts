import { getDateLabel, getDayLabel, getSaudiDayDate, getSaudiNowParts, MONTH_NAMES } from "@/lib/checkout-schedule"

import { normalizeArabicDigits } from "@/lib/text"

export const ORDER_PAGE_SIZE = 40

export function parseOrderNumber(value: string): number | null {
  const digits = normalizeArabicDigits(value).trim().replace(/^#\s*/, "")
  if (!/^\d+$/.test(digits)) return null
  const number = Number(digits)
  return Number.isSafeInteger(number) && number > 0 ? number : null
}

export function getOrderDayTabs(now = new Date()) {
  const base = getSaudiNowParts(now)
  const days = Array.from({ length: 3 }, (_, offset) => {
    const date = getSaudiDayDate(base, offset)
    return {
      key: String(offset),
      label: `${getDayLabel(offset, date.getUTCDay())} ${getDateLabel(date)}`,
      date,
    }
  })
  return [...days, { key: "all", label: "الكل", date: null }]
}

// Legacy schedule strings store the day and Arabic month in the second and
// third words. Keep unscheduled and unrecognized labels in the Today queue.
export function getOrderDayFilter(date: Date, includeUnscheduled: boolean) {
  const prefix = "^[[:space:]]*[^[:space:]]+[[:space:]]+"
  const boundary = "([[:space:]]|$)"
  const datePattern = `${prefix}0*${date.getUTCDate()}[[:space:]]+${MONTH_NAMES[date.getUTCMonth()]}${boundary}`
  const exact = `scheduled_time.match."${datePattern}"`
  if (!includeUnscheduled) return exact
  const recognized = `${prefix}[0-9]+[[:space:]]+(${MONTH_NAMES.join("|")})${boundary}`
  return `${exact},scheduled_time.is.null,scheduled_time.not.match."${recognized}"`
}

import type { Order } from "@/lib/data"
import { TRAY_ITEMS, TRAY_REQUIRED, getTraySizeChipLabel } from "@/lib/tray-configurator"
import { normalizeArabicDigits } from "@/lib/text"

export const ORDER_STATUS_FLOW: Order["status"][] = [
  "pending",
  "preparing",
  "ready",
  "delivered",
]

export interface OrderStatusMeta {
  label: string
  shortLabel: string
  railClass: string
  badgeClass: string
  dotClass: string
  nextStatus: Order["status"] | null
  nextActionLabel: string | null
  nextButtonClass: string
}

export const ORDER_STATUS_META: Record<Order["status"], OrderStatusMeta> = {
  pending: {
    label: "جديد",
    shortLabel: "جديد",
    railClass: "bg-primary",
    badgeClass: "border-rose-200/90 bg-rose-50 text-rose-700",
    dotClass: "bg-primary",
    nextStatus: "preparing",
    nextActionLabel: "بدء التحضير",
    nextButtonClass: "bg-admin-ink text-white hover:bg-admin-ink/90 active:scale-[0.99]",
  },
  preparing: {
    label: "قيد التحضير",
    shortLabel: "تحضير",
    railClass: "bg-amber-500",
    badgeClass: "border-amber-200/90 bg-amber-50 text-amber-800",
    dotClass: "bg-amber-500",
    nextStatus: "ready",
    nextActionLabel: "جاهز للتسليم",
    nextButtonClass: "bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.99]",
  },
  ready: {
    label: "جاهز",
    shortLabel: "جاهز",
    railClass: "bg-emerald-500",
    badgeClass: "border-emerald-200/90 bg-emerald-50 text-emerald-800",
    dotClass: "bg-emerald-500",
    nextStatus: "delivered",
    nextActionLabel: "تم التسليم",
    nextButtonClass: "bg-admin-ink text-white hover:bg-admin-ink/90 active:scale-[0.99]",
  },
  delivered: {
    label: "تم التسليم",
    shortLabel: "مكتمل",
    railClass: "bg-stone-300",
    badgeClass: "border-stone-200 bg-stone-100 text-stone-600",
    dotClass: "bg-stone-400",
    nextStatus: null,
    nextActionLabel: null,
    nextButtonClass: "bg-stone-100 text-stone-600",
  },
}

export function formatRelativeArabicTime(date: Date, nowMs = Date.now()): string {
  const seconds = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000))
  if (seconds < 60) return "الآن"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `منذ ${minutes} د`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `منذ ${hours} س`
  return `منذ ${Math.floor(hours / 24)} ي`
}

/**
 * Extracts the concise time window part (e.g. "4:30 م") from a scheduledTime
 * string like "اليوم 6 ديسمبر - 4:30 م", falling back to the full label.
 */
export function extractCompactScheduleLabel(scheduledTime: string | null): {
  timePart: string
  dayPart: string | null
} | null {
  if (!scheduledTime?.trim()) return null
  const parts = scheduledTime.split(" - ").map((part) => part.trim()).filter(Boolean)
  if (parts.length >= 2) {
    return { dayPart: parts[0], timePart: parts.slice(1).join(" - ") }
  }
  return { dayPart: null, timePart: scheduledTime.trim() }
}

export interface ParsedTraySelection {
  sizeLabel: string
  pieces: number | null
  perItem: number | null
  items: { ar: string; en: string }[]
}

export function parseStructuredSelections(selectedIngredients?: string[]): {
  tray: ParsedTraySelection | null
  options: { ar: string; en: string }[]
} {
  const clean = (selectedIngredients ?? []).filter((v) => typeof v === "string" && v.trim())
  if (!clean.length) return { tray: null, options: [] }

  const parseOption = (raw: string) => {
    const [ar, en = ""] = raw.split("||", 2).map((s) => s.trim())
    return { ar, en }
  }

  const [first, ...rest] = clean
  if (rest.length === TRAY_REQUIRED) {
    const matched = rest.map((entry) => {
      const { ar } = parseOption(entry)
      return TRAY_ITEMS.find((item) => item.ar === ar)
    })
    if (matched.every(Boolean)) {
      const piecesMatch = normalizeArabicDigits(first).match(/(\d+)/)
      const pieces = piecesMatch ? Number(piecesMatch[1]) : null
      const perItem = pieces && pieces % TRAY_REQUIRED === 0 ? pieces / TRAY_REQUIRED : null
      return {
        tray: {
          sizeLabel: getTraySizeChipLabel(first),
          pieces,
          perItem,
          items: rest.map((entry, idx) => {
            const parsed = parseOption(entry)
            return { ar: parsed.ar, en: parsed.en || matched[idx]?.en || "" }
          }),
        },
        options: [],
      }
    }
  }

  return {
    tray: null,
    options: clean.map(parseOption),
  }
}

export function getTotalItemPieces(order: Order): number {
  return order.items.reduce((sum, item) => sum + Math.max(1, item.quantity), 0)
}

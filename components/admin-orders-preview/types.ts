import type { Order } from "@/lib/data"
import { TRAY_ITEMS, TRAY_REQUIRED, getTraySizeChipLabel } from "@/lib/tray-configurator"
import { normalizeArabicDigits } from "@/lib/text"

export const APPLE_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'

export const APPLE_HEADING_FONT =
  'var(--font-thmanyah-serif-text), -apple-system, BlinkMacSystemFont, "SF Pro Arabic", sans-serif'

/**
 * Locked Apple + Amal Snacks design tokens
 * Calm #F5F5F7 canvas, pure #FFFFFF borderless elevated cards, #1D1D1F graphite ink,
 * #6E6E73 muted ink, #E8E8ED hairlines, and restrained #C23862 Amal berry accent.
 */
export const APPLE_TOKENS = {
  canvas: "#F5F5F7",
  headerBg: "rgba(245, 245, 247, 0.86)",
  tabBarBg: "rgba(255, 255, 255, 0.88)",
  surface: "#FFFFFF",
  surfaceSoft: "#F5F5F7",
  ink: "#1D1D1F",
  muted: "#6E6E73",
  mutedLight: "#86868B",
  line: "#E8E8ED",
  border: "#D2D2D7",
  berry: "#C23862",
  berrySoft: "#FDF1F4",
  orange: "#BF4800",
  orangeSoft: "#FFF4ED",
  green: "#1E6B45",
  greenSoft: "#ECF6F0",
  cardShadow: "0 2px 16px rgba(0, 0, 0, 0.035)",
  cardShadowSelected: "0 4px 20px rgba(0, 0, 0, 0.07)",
} as const

export const ORDER_STATUS_FLOW: Order["status"][] = [
  "pending",
  "preparing",
  "ready",
  "delivered",
]

export interface OrderStatusMeta {
  label: string
  shortLabel: string
  dotColor: string
  textColor: string
  tintBg: string
  nextStatus: Order["status"] | null
  nextActionLabel: string | null
  nextButtonBg: string
  nextButtonText: string
}

export const ORDER_STATUS_META: Record<Order["status"], OrderStatusMeta> = {
  pending: {
    label: "جديد",
    shortLabel: "جديد",
    dotColor: APPLE_TOKENS.berry,
    textColor: APPLE_TOKENS.berry,
    tintBg: APPLE_TOKENS.berrySoft,
    nextStatus: "preparing",
    nextActionLabel: "بدء التحضير",
    nextButtonBg: APPLE_TOKENS.berry,
    nextButtonText: "#FFFFFF",
  },
  preparing: {
    label: "قيد التحضير",
    shortLabel: "تحضير",
    dotColor: APPLE_TOKENS.orange,
    textColor: APPLE_TOKENS.orange,
    tintBg: APPLE_TOKENS.orangeSoft,
    nextStatus: "ready",
    nextActionLabel: "جاهز للتسليم",
    nextButtonBg: APPLE_TOKENS.ink,
    nextButtonText: "#FFFFFF",
  },
  ready: {
    label: "جاهز",
    shortLabel: "جاهز",
    dotColor: APPLE_TOKENS.green,
    textColor: APPLE_TOKENS.green,
    tintBg: APPLE_TOKENS.greenSoft,
    nextStatus: "delivered",
    nextActionLabel: "تم التسليم",
    nextButtonBg: APPLE_TOKENS.green,
    nextButtonText: "#FFFFFF",
  },
  delivered: {
    label: "تم التسليم",
    shortLabel: "مكتمل",
    dotColor: APPLE_TOKENS.mutedLight,
    textColor: APPLE_TOKENS.muted,
    tintBg: APPLE_TOKENS.surfaceSoft,
    nextStatus: null,
    nextActionLabel: null,
    nextButtonBg: APPLE_TOKENS.surfaceSoft,
    nextButtonText: APPLE_TOKENS.muted,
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

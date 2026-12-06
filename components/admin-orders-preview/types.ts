import type { Order } from "@/lib/data"
import { TRAY_ITEMS, TRAY_REQUIRED, getTraySizeChipLabel } from "@/lib/tray-configurator"
import { normalizeArabicDigits } from "@/lib/text"

export const APPLE_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'

export const APPLE_HEADING_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", var(--font-thmanyah-sans), sans-serif'

/**
 * Ultra-minimal Apple HIG + Amal Snacks palette
 * Pure monochrome foundation (#F5F5F7 canvas, #FFFFFF cards, #1D1D1F ink, #6E6E73 muted)
 * with #C23862 Amal berry reserved strictly for brand-new ("جديد") order attention.
 */
export const APPLE_TOKENS = {
  canvas: "#F5F5F7",
  headerBg: "rgba(245, 245, 247, 0.85)",
  tabBarBg: "rgba(255, 255, 255, 0.86)",
  surface: "#FFFFFF",
  surfaceSoft: "#F5F5F7",
  ink: "#1D1D1F",
  muted: "#6E6E73",
  mutedLight: "#86868B",
  line: "#EAEAEF",
  border: "#D2D2D7",
  berry: "#C23862",
  berrySoft: "#FDF1F4",
  orange: "#B85000",
  orangeSoft: "#FFF6EE",
  green: "#1E6B45",
  greenSoft: "#EEF7F2",
  cardShadow: "0 1px 8px rgba(0, 0, 0, 0.03)",
  cardShadowSelected: "0 2px 16px rgba(0, 0, 0, 0.06)",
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
  nextStatus: Order["status"] | null
  nextActionLabel: string | null
  cardActionBg: string
  cardActionText: string
  sheetCtaBg: string
  sheetCtaText: string
}

export const ORDER_STATUS_META: Record<Order["status"], OrderStatusMeta> = {
  pending: {
    label: "جديد",
    shortLabel: "جديد",
    dotColor: APPLE_TOKENS.berry,
    textColor: APPLE_TOKENS.berry,
    nextStatus: "preparing",
    nextActionLabel: "بدء التحضير",
    cardActionBg: APPLE_TOKENS.berrySoft,
    cardActionText: APPLE_TOKENS.berry,
    sheetCtaBg: APPLE_TOKENS.berry,
    sheetCtaText: "#FFFFFF",
  },
  preparing: {
    label: "قيد التحضير",
    shortLabel: "تحضير",
    dotColor: APPLE_TOKENS.orange,
    textColor: APPLE_TOKENS.orange,
    nextStatus: "ready",
    nextActionLabel: "جاهز للتسليم",
    cardActionBg: APPLE_TOKENS.surfaceSoft,
    cardActionText: APPLE_TOKENS.ink,
    sheetCtaBg: APPLE_TOKENS.ink,
    sheetCtaText: "#FFFFFF",
  },
  ready: {
    label: "جاهز",
    shortLabel: "جاهز",
    dotColor: APPLE_TOKENS.green,
    textColor: APPLE_TOKENS.green,
    nextStatus: "delivered",
    nextActionLabel: "تم التسليم",
    cardActionBg: APPLE_TOKENS.greenSoft,
    cardActionText: APPLE_TOKENS.green,
    sheetCtaBg: APPLE_TOKENS.green,
    sheetCtaText: "#FFFFFF",
  },
  delivered: {
    label: "تم التسليم",
    shortLabel: "مكتمل",
    dotColor: APPLE_TOKENS.border,
    textColor: APPLE_TOKENS.mutedLight,
    nextStatus: null,
    nextActionLabel: null,
    cardActionBg: "transparent",
    cardActionText: APPLE_TOKENS.muted,
    sheetCtaBg: APPLE_TOKENS.surfaceSoft,
    sheetCtaText: APPLE_TOKENS.ink,
  },
}

export function getThemedStatusColors(
  status: Order["status"],
  theme: {
    ink: string
    muted: string
    mutedLight: string
    border: string
    surfaceSoft: string
    accent: string
    accentSoft: string
    orange: string
    orangeSoft: string
    green: string
    greenSoft: string
    isDark: boolean
  },
) {
  switch (status) {
    case "pending":
      return {
        dotColor: theme.accent,
        textColor: theme.accent,
        cardActionBg: theme.accentSoft,
        cardActionText: theme.accent,
        sheetCtaBg: theme.accent,
        sheetCtaText: "#FFFFFF",
      }
    case "preparing":
      return {
        dotColor: theme.orange,
        textColor: theme.orange,
        cardActionBg: theme.surfaceSoft,
        cardActionText: theme.ink,
        sheetCtaBg: theme.isDark ? "#F5F5F7" : theme.ink,
        sheetCtaText: theme.isDark ? "#000000" : "#FFFFFF",
      }
    case "ready":
      return {
        dotColor: theme.green,
        textColor: theme.green,
        cardActionBg: theme.greenSoft,
        cardActionText: theme.green,
        sheetCtaBg: theme.green,
        sheetCtaText: theme.isDark ? "#000000" : "#FFFFFF",
      }
    case "delivered":
    default:
      return {
        dotColor: theme.border,
        textColor: theme.mutedLight,
        cardActionBg: "transparent",
        cardActionText: theme.muted,
        sheetCtaBg: theme.surfaceSoft,
        sheetCtaText: theme.ink,
      }
  }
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

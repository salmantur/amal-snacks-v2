import { TRAY_ITEMS, TRAY_REQUIRED, getTraySizeChipLabel } from "@/lib/tray-configurator"
import { normalizeArabicDigits } from "@/lib/text"

export const APPLE_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'

export const APPLE_HEADING_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", var(--font-thmanyah-sans), sans-serif'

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

const saudiTimeFormatter = new Intl.DateTimeFormat("ar-SA", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Riyadh",
})

const saudiDayFormatter = new Intl.DateTimeFormat("ar-SA", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Asia/Riyadh",
})

/**
 * Splits scheduledTime ("اليوم 6 ديسمبر - 4:30 م") into clean day & time parts.
 * Falls back cleanly to the order's Riyadh creation day & time when unscheduled.
 */
export function getOrderDayAndTime(scheduledTime: string | null, createdAt: Date): {
  timeLabel: string
  dayLabel: string
  isScheduled: boolean
} {
  if (scheduledTime?.trim()) {
    const parts = scheduledTime.split(" - ").map((part) => part.trim()).filter(Boolean)
    if (parts.length >= 2) {
      return {
        dayLabel: parts[0],
        timeLabel: parts.slice(1).join(" - "),
        isScheduled: true,
      }
    }
    return {
      dayLabel: saudiDayFormatter.format(createdAt),
      timeLabel: scheduledTime.trim(),
      isScheduled: true,
    }
  }

  return {
    dayLabel: saudiDayFormatter.format(createdAt),
    timeLabel: saudiTimeFormatter.format(createdAt),
    isScheduled: false,
  }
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

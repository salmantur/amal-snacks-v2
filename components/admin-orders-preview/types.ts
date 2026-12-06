import { TRAY_ITEMS, TRAY_REQUIRED, getTraySizeChipLabel } from "@/lib/tray-configurator"
import { normalizeArabicDigits } from "@/lib/text"

export const APPLE_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'

export const APPLE_HEADING_FONT =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", var(--font-thmanyah-sans), sans-serif'

export const APPLE_TOKENS = {
  canvas: "#F5F5F7",
  headerBg: "rgba(245, 245, 247, 0.88)",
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
  delivery: "#0D9488",
  pickup: "#4F46E5",
  cardShadow: "0 2px 14px rgba(0, 0, 0, 0.035)",
  cardShadowSelected: "0 4px 20px rgba(0, 0, 0, 0.07)",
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

export function formatSaudiPhone(raw: string): string {
  const digits = normalizeArabicDigits(raw).replace(/\D/g, "")
  if (digits.length === 10 && digits.startsWith("05")) {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
  }
  return raw.trim()
}

export function formatRelativeArabicTime(date: Date, nowMs = Date.now()): string {
  const seconds = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000))
  if (seconds < 60) return "الآن"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `منذ ${minutes} دقيقة`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `منذ ${hours} ساعة`
  return `منذ ${Math.floor(hours / 24)} يوم`
}

export function getOrderDayAndTime(scheduledTime: string | null, createdAt: Date): {
  timeLabel: string
  dayLabel: string
  fullLabel: string
  isScheduled: boolean
} {
  if (scheduledTime?.trim()) {
    const clean = scheduledTime.trim()
    const parts = clean.split(" - ").map((part) => part.trim()).filter(Boolean)
    if (parts.length >= 2) {
      return {
        dayLabel: parts[0],
        timeLabel: parts.slice(1).join(" - "),
        fullLabel: clean,
        isScheduled: true,
      }
    }
    return {
      dayLabel: saudiDayFormatter.format(createdAt),
      timeLabel: clean,
      fullLabel: clean,
      isScheduled: true,
    }
  }

  const dayLabel = saudiDayFormatter.format(createdAt)
  const timeLabel = saudiTimeFormatter.format(createdAt)
  return {
    dayLabel,
    timeLabel,
    fullLabel: `${dayLabel} - ${timeLabel}`,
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

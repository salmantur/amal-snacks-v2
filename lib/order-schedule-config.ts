export type ScheduleCutoff =
  // Slot must be at least `minutes` (plus kitchen making-time) ahead of now.
  | { type: "leadMinutes"; minutes: number }
  // Slot must be ordered by `hour` (0-23, Saudi time) on the day BEFORE delivery.
  | { type: "nightBefore"; hour: number }

export interface ServiceWindow {
  id: string
  label: string
  openHour: number
  closeHour: number
  cutoff: ScheduleCutoff
}

export interface OrderScheduleConfig {
  // Version 2 distinguishes intentional admin edits from the old split-day defaults.
  version?: 2
  closedDates: string[]
  windows: ServiceWindow[]
}

export const DEFAULT_SERVICE_WINDOWS: ServiceWindow[] = [
  {
    id: "breakfast",
    label: "فطور",
    openHour: 8,
    closeHour: 11,
    // Must be ordered by 1am the same night (i.e. the early hours of delivery day).
    cutoff: { type: "nightBefore", hour: 1 },
  },
  {
    id: "lunch-dinner",
    label: "غداء وعشاء",
    openHour: 11,
    closeHour: 22,
    cutoff: { type: "leadMinutes", minutes: 45 },
  },
]

export const DEFAULT_ORDER_SCHEDULE_CONFIG: OrderScheduleConfig = {
  version: 2,
  closedDates: [],
  windows: DEFAULT_SERVICE_WINDOWS,
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function normalizeCutoff(raw: unknown): ScheduleCutoff | null {
  if (!raw || typeof raw !== "object") return null
  const data = raw as Partial<ScheduleCutoff> & { minutes?: unknown; hour?: unknown }

  if (data.type === "leadMinutes") {
    const minutes = Number(data.minutes)
    if (!Number.isFinite(minutes) || minutes < 0) return null
    return { type: "leadMinutes", minutes }
  }

  if (data.type === "nightBefore") {
    const hour = Number(data.hour)
    if (!Number.isFinite(hour) || hour < 0 || hour > 23) return null
    return { type: "nightBefore", hour }
  }

  return null
}

function normalizeWindow(raw: unknown): ServiceWindow | null {
  if (!raw || typeof raw !== "object") return null
  const data = raw as Partial<ServiceWindow> & { openHour?: unknown; closeHour?: unknown }

  const id = typeof data.id === "string" && data.id.trim() ? data.id.trim() : null
  const label = typeof data.label === "string" && data.label.trim() ? data.label.trim() : id
  const openHour = Number(data.openHour)
  const closeHour = Number(data.closeHour)
  const cutoff = normalizeCutoff(data.cutoff)

  if (!id || !label || !cutoff) return null
  if (!Number.isFinite(openHour) || !Number.isFinite(closeHour)) return null
  if (openHour < 0 || openHour > 23 || closeHour < 1 || closeHour > 24 || closeHour <= openHour) return null

  return { id, label, openHour, closeHour, cutoff }
}

export function normalizeOrderScheduleConfig(raw: unknown): OrderScheduleConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_ORDER_SCHEDULE_CONFIG

  const data = raw as Partial<OrderScheduleConfig>
  const closedDates = Array.isArray(data.closedDates)
    ? Array.from(
        new Set(
          data.closedDates
            .map((value) => String(value).trim())
            .filter((value) => ISO_DATE_PATTERN.test(value))
        )
      ).sort()
    : []

  // Older stored configs won't have `windows` at all - fall back to the defaults
  // (current dinner hours) rather than producing a schedule with no windows.
  const windows = Array.isArray(data.windows)
    ? data.windows.map(normalizeWindow).filter((w): w is ServiceWindow => w !== null)
    : []

  // Upgrade the original two-window schedule saved in app_settings as well
  // as the fallback above. Keep all cutoff values, closed dates, and custom
  // schedules intact. Once saved by the admin, version 2 allows deliberate
  // changes (including a split day) without reapplying this migration.
  const breakfast = windows.find((w) => w.id === "breakfast")
  const lunchDinner = windows.find((w) => w.id === "lunch-dinner")
  const legacySplitDay = data.version !== 2 && windows.length === 2 &&
    breakfast?.openHour === 8 && breakfast.closeHour === 11 &&
    breakfast.cutoff.type === "nightBefore" &&
    lunchDinner?.openHour === 15 && lunchDinner.closeHour === 22 &&
    lunchDinner.cutoff.type === "leadMinutes"

  return {
    version: 2,
    closedDates,
    windows: legacySplitDay
      ? windows.map((w) => w.id === "lunch-dinner" ? { ...w, openHour: 11 } : w)
      : windows.length > 0 ? windows : DEFAULT_SERVICE_WINDOWS,
  }
}

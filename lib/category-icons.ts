export const CATEGORY_ICONS_KEY = "category_icons"

export type CategoryIconsMap = Record<string, string>

export function normalizeIconsMap(raw: unknown): CategoryIconsMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  const out: CategoryIconsMap = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof k === "string" && typeof v === "string" && v.trim()) {
      out[k] = v.trim()
    }
  }
  return out
}

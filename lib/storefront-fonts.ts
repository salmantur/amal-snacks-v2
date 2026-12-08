export const STOREFRONT_FONTS_KEY = "storefront_fonts"
export const STOREFRONT_FONTS_CACHE_KEY = "amal_storefront_fonts"

export interface StorefrontFontOption {
  id: string
  label: string
  labelEn: string
  note: string
  /** CSS font-family value; null = keep the site's original font stack. */
  stack: string | null
  original?: boolean
  trial?: boolean
}

export const FONT_OPTIONS: StorefrontFontOption[] = [
  { id: "default", label: "الأصلي (افتراضي)", labelEn: "Original", note: "النظام + ثمانية سانس للنص وثمانية سيريف للعناوين", stack: null, original: true },
  { id: "system", label: "خط النظام (Apple)", labelEn: "System / SF Pro", note: "الخط الأصلي في تصاميم Apple", stack: '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif', original: true },
  { id: "thmanyah-sans", label: "ثمانية سانس", labelEn: "Thmanyah Sans", note: "الخط الأصلي للنصوص", stack: "var(--font-thmanyah-sans), var(--font-tajawal), sans-serif", original: true },
  { id: "thmanyah-serif", label: "ثمانية سيريف", labelEn: "Thmanyah Serif", note: "الخط الأصلي للعناوين", stack: "var(--font-thmanyah-serif-text), var(--font-tajawal), serif", original: true },
  { id: "tajawal", label: "تجوال", labelEn: "Tajawal", note: "الخط الاحتياطي الأصلي", stack: "var(--font-tajawal), system-ui, sans-serif", original: true },
  { id: "alexandria", label: "الإسكندرية", labelEn: "Alexandria", note: "عصري نظيف", stack: "var(--font-alexandria), var(--font-tajawal), sans-serif" },
  { id: "dongol", label: "دونجل", labelEn: "Dongol", note: "عرضي بوزن واحد، للعناوين", stack: "var(--font-dongol), var(--font-tajawal), sans-serif" },
  { id: "harmattan", label: "هرمتان", labelEn: "Harmattan", note: "نسخ هادئ", stack: "var(--font-harmattan), var(--font-tajawal), sans-serif" },
  { id: "bm", label: "بي إم", labelEn: "BM", note: "حديث متعدد الأوزان", stack: "var(--font-bm), var(--font-tajawal), sans-serif" },
  { id: "adapter", label: "أدابتر عربي ديسبلاي", labelEn: "Adapter Arabic Display", note: "نسخة تجريبية — تحقق من الترخيص قبل الاستخدام التجاري", stack: "var(--font-adapter), var(--font-tajawal), sans-serif", trial: true },
]

export interface StorefrontFontsConfig {
  body: string
  heading: string
}

export const DEFAULT_STOREFRONT_FONTS: StorefrontFontsConfig = { body: "default", heading: "default" }

const IDS = FONT_OPTIONS.map((f) => f.id)

export function normalizeStorefrontFonts(raw: unknown): StorefrontFontsConfig {
  const data = raw && typeof raw === "object" ? (raw as Partial<StorefrontFontsConfig>) : {}
  return {
    body: typeof data.body === "string" && IDS.includes(data.body) ? data.body : "default",
    heading: typeof data.heading === "string" && IDS.includes(data.heading) ? data.heading : "default",
  }
}

export function getFontStack(id: string): string | null {
  return FONT_OPTIONS.find((f) => f.id === id)?.stack ?? null
}

export function applyStorefrontFonts(cfg: StorefrontFontsConfig, root: HTMLElement = document.documentElement) {
  const body = getFontStack(cfg.body)
  const heading = getFontStack(cfg.heading)
  if (body) root.style.setProperty("--app-font-body", body)
  else root.style.removeProperty("--app-font-body")
  if (heading) root.style.setProperty("--app-font-heading", heading)
  else root.style.removeProperty("--app-font-heading")
}

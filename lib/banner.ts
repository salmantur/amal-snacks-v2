export interface BannerConfig {
  mode?: BannerMode
  href?: string
  text_color?: string
  alignment?: "start" | "center" | "end"
  badge: string
  title: string
  subtitle: string
  image_url: string | null
  bg_from: string
  bg_to: string
  show_badge: boolean
  show_subtitle: boolean
  featured_product_id: string | null
  featured_product_label: string
  headline?: string
  product_subtitle?: string
  cta?: string
  promo_url?: string | null
  hide_photo?: boolean
  show_price?: boolean
  full_design_url: string | null
  full_design_mode: boolean
  image_opacity: number
  image_position_x: number
  image_position_y: number
  image_scale: number
}

export type BannerVersionKind = "draft" | "published" | "scheduled"

export interface BannerVersion {
  id: string
  kind: BannerVersionKind
  saved_at: string
  config: BannerConfig
}

export interface BannerSchedule {
  enabled: boolean
  start_at: string | null
  end_at: string | null
  config: BannerConfig | null
}

export interface BannerStore {
  published: BannerConfig
  draft: BannerConfig
  schedule: BannerSchedule
  history: BannerVersion[]
}

export const DEFAULT_BANNER: BannerConfig = {
  badge: "جديدنا اليوم",
  title: "أهلا بك",
  subtitle: "أفضل الوجبات المثلجة والساخنة\nبجودة عالمية مختارة لك.",
  image_url: null,
  bg_from: "#fce4ec",
  bg_to: "#f8bbd0",
  show_badge: true,
  show_subtitle: true,
  featured_product_id: null,
  featured_product_label: "جديد 🔥",
  full_design_url: null,
  full_design_mode: false,
  image_opacity: 20,
  image_position_x: 50,
  image_position_y: 50,
  image_scale: 100,
}

export const DEFAULT_STORE: BannerStore = {
  published: DEFAULT_BANNER,
  draft: DEFAULT_BANNER,
  schedule: {
    enabled: false,
    start_at: null,
    end_at: null,
    config: null,
  },
  history: [],
}

export const BANNER_KEY = "hero_banner"

export function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function normalizeConfig(config: Partial<BannerConfig> | null | undefined): BannerConfig {
  return { ...DEFAULT_BANNER, ...(config ?? {}) }
}

export function normalizeStore(raw: unknown): BannerStore {
  if (!raw || typeof raw !== "object") return DEFAULT_STORE
  const maybe = raw as Partial<BannerStore & BannerConfig>

  // Legacy mode: directly saved BannerConfig
  if ("mode" in maybe || ("title" in maybe && "bg_from" in maybe)) {
    const legacyConfig = normalizeConfig(maybe as Partial<BannerConfig>)
    return {
      ...DEFAULT_STORE,
      published: legacyConfig,
      draft: legacyConfig,
    }
  }

  const published = normalizeConfig(maybe.published)
  const draft = normalizeConfig(maybe.draft ?? maybe.published)

  const scheduleRaw = maybe.schedule
  const schedule: BannerSchedule = {
    enabled: Boolean(scheduleRaw?.enabled),
    start_at: scheduleRaw?.start_at ?? null,
    end_at: scheduleRaw?.end_at ?? null,
    config: scheduleRaw?.config ? normalizeConfig(scheduleRaw.config) : null,
  }

  const history = Array.isArray(maybe.history)
    ? maybe.history
        .map((v) => {
          if (!v || typeof v !== "object") return null
          const item = v as Partial<BannerVersion>
          if (!item.config || !item.saved_at || !item.kind) return null
          return {
            id: item.id ?? uid(),
            kind: item.kind,
            saved_at: item.saved_at,
            config: normalizeConfig(item.config),
          } satisfies BannerVersion
        })
        .filter((v): v is BannerVersion => Boolean(v))
        .slice(0, 3)
    : []

  return {
    published,
    draft,
    schedule,
    history,
  }
}

export function isNowInSchedule(schedule: BannerSchedule): boolean {
  if (!schedule.enabled || !schedule.config) return false
  const now = Date.now()
  const start = schedule.start_at ? Date.parse(schedule.start_at) : Number.NEGATIVE_INFINITY
  const end = schedule.end_at ? Date.parse(schedule.end_at) : Number.POSITIVE_INFINITY
  if (Number.isNaN(start) || Number.isNaN(end)) return false
  return now >= start && now <= end
}


// Only send the active version to the storefront, never the editor history.
export function activeBanner(raw: unknown) {
  const { schedule, published } = normalizeStore(raw)
  return isNowInSchedule(schedule) && schedule.config ? schedule.config : published
}

export function bannerPhoto(config: BannerConfig, image: string) {
  if (config.mode === "image") return config.image_url || ""
  if (config.mode && config.mode !== "product") return ""
  return config.hide_photo ? "" : config.promo_url || image
}

export function cropStyle(config: BannerConfig) {
  const position = `${config.image_position_x}% ${config.image_position_y}%`
  return {
    objectPosition: position,
    transformOrigin: position,
    transform: `scale(${Math.max(100, config.image_scale) / 100})`,
  }
}

export const bannerModes = {
  text: "بانر نصي بدون صورة",
  image: "بانر مع صورة مخصصة",
  product: "عرض منتج مميز",
  hidden: "إخفاء البانر بالكامل",
}
export type BannerMode = keyof typeof bannerModes

// Only the legacy adapter interprets the old competing fields.
export function editableBanner(c: BannerConfig): BannerConfig {
  if (c.mode) return c
  const design = c.full_design_mode && c.full_design_url
  const product = !design && Boolean(c.featured_product_id)
  return {
    ...c,
    mode: product ? "product" : design || c.image_url || (c.promo_url && !c.hide_photo) ? "image" : "text",
    image_url: design || c.image_url || (!product && c.promo_url) || null,
    headline: product ? c.headline ?? "" : design ? "" : c.title,
    subtitle: product ? c.product_subtitle ?? "" : !design && c.show_subtitle ? c.subtitle : "",
    cta: product ? c.cta || "عرض المنتج" : "",
    alignment: "center",
  }
}

export function destination(value?: string) {
  const url = value?.trim()
  if (!url || /[\\\s]/.test(url)) return
  if (/^\/(?!\/)/.test(url) || /^#.+/.test(url)) return url
  if (/^https:\/\//i.test(url) && URL.canParse(url)) return url
}

export function bannerError(c: BannerConfig, hasProduct: boolean) {
  if (c.mode === "hidden") return ""
  if (c.mode === "product" && !hasProduct) return "اختر منتجًا متاحًا من القائمة."
  if (c.mode === "text" && !c.headline?.trim()) return "أدخل عنوان البانر."
  if (c.mode === "image" && !c.image_url) return "ارفع صورة للبانر قبل الحفظ."
  if (c.href?.trim() && !c.cta?.trim()) return "أدخل نص الزر أو احذف الرابط."
  if ((c.href?.trim() || (c.cta?.trim() && c.mode !== "product")) && !destination(c.href))
    return "أدخل رابطًا يبدأ بـ / أو https://"
  return ""
}

// A pristine legacy record meant "use the template hero", including after
// saving the very first draft. Explicit modes always take precedence.
export function hasCustomBanner(c: BannerConfig) {
  return Boolean(c.mode || c.featured_product_id || c.image_url || c.full_design_mode ||
    (c.promo_url && !c.hide_photo) || c.title !== DEFAULT_BANNER.title || c.subtitle !== DEFAULT_BANNER.subtitle)
}

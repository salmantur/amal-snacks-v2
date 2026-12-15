"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { CalendarClock, Check, Clock3, Eye, EyeOff, History, ImageIcon, RotateCcw, Upload, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { uploadPhoto } from "@/lib/admin-photo"
import { bannerPhoto } from "@/lib/banner"
import { FeaturedBanner } from "@/components/featured-banner"
import { getAppleVariationTheme, type AppleVariationId } from "@/components/home-apple-variations"
import { useBannerConfig, DEFAULT_BANNER, type BannerConfig } from "@/hooks/use-banner-config"
import useSWR from "swr"
import { fetchMenuItems } from "@/lib/fetch-menu"
import { decodeMenuItems } from "@/lib/text"
import { createClient } from "@/lib/supabase/client"

// A product saved moments ago can still be absent from the cached public menu.
function useBannerMenu() {
  const { data, error } = useSWR("admin-banner-menu", async () => {
    const menu = await fetchMenuItems(createClient())
    if (menu.error) throw new Error(menu.error)
    return decodeMenuItems(menu.data)
  })
  return { menuItems: data ?? [], error }
}

const PRESET_GRADIENTS = [
  { label: "وردي", from: "#fce4ec", to: "#f8bbd0" },
  { label: "أخضر", from: "#e8f5e9", to: "#c8e6c9" },
  { label: "أصفر", from: "#fffde7", to: "#fff9c4" },
  { label: "أزرق", from: "#e3f2fd", to: "#bbdefb" },
  { label: "برتقالي", from: "#fff3e0", to: "#ffe0b2" },
  { label: "داكن", from: "#1e293b", to: "#334155" },
]

const BANNER_PRESETS: { label: string; config: Partial<BannerConfig> }[] = [
  {
    label: "رمضان",
    config: {
      badge: "رمضان مبارك",
      title: "مائدة رمضان",
      subtitle: "تشكيلة يومية جاهزة للإفطار",
      bg_from: "#fde68a",
      bg_to: "#fbcfe8",
    },
  },
  {
    label: "العيد",
    config: {
      badge: "باقات العيد 🎁",
      title: "فرحة العيد",
      subtitle: "خيارات ضيافة فاخرة لكل المناسبات",
      bg_from: "#fef3c7",
      bg_to: "#fed7aa",
    },
  },
  {
    label: "عروض نهاية الأسبوع",
    config: {
      badge: "عرض خاص",
      title: "ويكند ألذ",
      subtitle: "أفضل الأصناف الجاهزة في وقت أقل",
      bg_from: "#dbeafe",
      bg_to: "#e9d5ff",
    },
  },
]

function toInputDateTime(value: string | null): string {
  if (!value) return ""
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ""
  const offset = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offset).toISOString().slice(0, 16)
}

function fromInputDateTime(value: string): string {
  if (!value) return ""
  return new Date(value).toISOString()
}

export function BannerPreview({
  mode,
  design = "hero",
  config,
}: {
  design?: AppleVariationId
  mode: "mobile" | "desktop"
  config: BannerConfig
}) {
  const { menuItems } = useBannerMenu()
  const product = menuItems.find(item => item.id === config.featured_product_id)
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!frame.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [product?.id, config.full_design_mode])
  if (product && !config.full_design_mode) {
    const target = mode === "mobile" ? 390 : 1280
    return (
      <div ref={frame} className="overflow-hidden rounded-xl border border-admin-border-soft">
        <div className="mx-auto" style={{ width: target, zoom: Math.min(1, width / target) || 1 }}>
          <FeaturedBanner item={product} config={config} theme={getAppleVariationTheme(design)} preview={mode} />
        </div>
      </div>
    )
  }
  const isMobile = mode === "mobile"
  const frameClass = isMobile ? "w-[290px] h-[520px]" : "w-full h-[280px]"
  const bannerHeight = isMobile ? "h-[170px]" : "h-[220px]"

  return (
    <div className={cn("rounded-2xl border border-admin-border-soft bg-white p-3", isMobile ? "mx-auto" : "")}>
      <div className={cn("rounded-2xl overflow-hidden border border-admin-border-soft bg-white", frameClass)}>
        <div className={cn("relative", bannerHeight)} style={{ background: `linear-gradient(135deg, ${config.bg_from}, ${config.bg_to})` }}>
          {config.image_url ? (
            <div className="absolute inset-0">
              <Image
                src={config.image_url}
                alt="banner preview"
                fill
                sizes={isMobile ? "290px" : "1200px"}
                className="object-cover"
                style={{
                  opacity: Math.max(0, Math.min(100, config.image_opacity)) / 100,
                  objectPosition: `${config.image_position_x}% ${config.image_position_y}%`,
                  transform: `scale(${config.image_scale / 100})`,
                }}
              />
            </div>
          ) : null}

          {/* Safe-area guides */}
          <div className="absolute inset-3 border border-dashed border-white/60 rounded-xl pointer-events-none" />
          <div className="absolute inset-x-4 top-4 h-8 border border-dashed border-white/70 rounded-lg pointer-events-none" />
          <div className="absolute inset-x-4 bottom-4 h-10 border border-dashed border-white/70 rounded-lg pointer-events-none" />

          <div className="relative z-10 p-5 text-start" dir="rtl">
            {config.show_badge && config.badge ? (
              <span className="inline-block text-xs px-3 py-1 rounded-full bg-white/70 text-admin-ink font-medium">{config.badge}</span>
            ) : null}
            <h3 className="text-xl font-black text-admin-ink mt-2">{config.title || "عنوان البانر"}</h3>
            {config.show_subtitle && config.subtitle ? (
              <p className="text-sm text-admin-muted mt-1 line-clamp-2 whitespace-pre-line">{config.subtitle}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}

export function HeroBannerEditor({ design, onDraftChange }: { design?: AppleVariationId; onDraftChange?: (config: BannerConfig) => void } = {}) {
  const { menuItems, error: menuError } = useBannerMenu()
  const {
    loading, loadError,
    draft: storedDraft,
    published,
    schedule,
    history,
    saveDraft,
    publishDraft,
    scheduleDraft,
    clearSchedule,
    restoreVersionToDraft,
  } = useBannerConfig()

  const [draft, setDraft] = useState<BannerConfig | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState("")
  const [mode, setMode] = useState<"mobile" | "desktop">("mobile")
  const [savedNotice, setSavedNotice] = useState<string | null>(null)
  const [scheduleStart, setScheduleStart] = useState("")
  const [scheduleEnd, setScheduleEnd] = useState("")
  const bgInputRef = useRef<HTMLInputElement>(null)
  const designInputRef = useRef<HTMLInputElement>(null)

  const current = draft ?? storedDraft
  const dirty = Boolean(draft)

  useEffect(() => {
    onDraftChange?.(current)
  }, [current, onDraftChange])

  const scheduleStatus = useMemo(() => {
    if (!schedule.enabled || !schedule.config) return "غير مفعّل"
    const now = Date.now()
    const start = schedule.start_at ? Date.parse(schedule.start_at) : Number.NEGATIVE_INFINITY
    const end = schedule.end_at ? Date.parse(schedule.end_at) : Number.POSITIVE_INFINITY
    if (now < start) return "مجدول (لم يبدأ بعد)"
    if (now > end) return "انتهى الجدول"
    return "نشط الآن"
  }, [schedule])

  function update(patch: Partial<BannerConfig>) {
    setFailure("")
    setDraft({ ...current, ...patch })
    setSavedNotice(null)
  }

  function applyPreset(preset: Partial<BannerConfig>) {
    update(preset)
  }

  const product = menuItems.find(item => item.id === current.featured_product_id)
  const missing = Boolean(current.featured_product_id && !product)
  const hasPhoto = product && bannerPhoto(current, product.image)

  async function run(action: () => Promise<void>, notice: string, reset = false) {
    setBusy(true)
    setFailure("")
    setSavedNotice(null)
    try {
      await action()
      if (reset) setDraft(null)
      setSavedNotice(notice)
    } catch (error) {
      setFailure(error instanceof Error ? error.message : "تعذر الحفظ. تحقق من الاتصال وصلاحيات الحساب.")
    } finally {
      setBusy(false)
    }
  }

  function upload(e: React.ChangeEvent<HTMLInputElement>, kind: "bg" | "design" | "promo") {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    void run(async () => {
      const url = await uploadPhoto(file, "banner_" + kind, kind === "design" ? 2200 : 1800)
      if (kind === "promo") update({ promo_url: url, hide_photo: false })
      else if (kind === "design") update({ full_design_url: url, full_design_mode: true })
      else update({ image_url: url })
    }, "تم رفع الصورة، احفظ التغييرات أو انشرها")
  }

  function onSchedule() {
    const start = scheduleStart || toInputDateTime(schedule.start_at)
    const end = scheduleEnd || toInputDateTime(schedule.end_at)
    if (!start || !end || end <= start) {
      setFailure("اختر بداية ونهاية صحيحتين للجدولة")
      return
    }
    void run(() => scheduleDraft(fromInputDateTime(start), fromInputDateTime(end), current), "تمت الجدولة")
  }

  if (loadError) return <p role="alert">تعذر تحميل البانر. أعد تحميل الصفحة قبل التعديل.</p>
  if (loading) return <div className="h-40 bg-admin-bg rounded-2xl animate-pulse" />

  return (
    <fieldset disabled={busy} className="min-w-0 space-y-6" dir="rtl">
      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-admin-ink">حالة البانر</p>
          <span className={cn("text-xs px-2 py-1 rounded-full", dirty ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700")}>
            {dirty ? "تعديلات غير محفوظة" : "محفوظ"}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
          <p className="bg-admin-bg rounded-xl px-3 py-2">الحالي المنشور: <span className="font-semibold">{published.headline || menuItems.find(item => item.id === published.featured_product_id)?.name || published.title}</span></p>
          <p className="bg-admin-bg rounded-xl px-3 py-2">الجدولة: <span className="font-semibold">{scheduleStatus}</span></p>
        </div>
        {savedNotice ? <p className="text-sm text-emerald-700 font-semibold">{savedNotice}</p> : null}
      </section>

      <section className="space-y-3 rounded-2xl border border-admin-border-soft bg-white p-4">
        <h2 className="font-bold text-admin-ink">إدارة البانر الرئيسي</h2>
        {menuError && <p role="alert">تعذر تحميل المنتجات. ستتم إعادة المحاولة تلقائيًا.</p>}
        <select aria-label="المنتج المميز" className="min-h-11 w-full rounded-xl bg-admin-bg px-3 text-base"
          value={current.featured_product_id || ""}
          onChange={e => update({
            featured_product_id: e.target.value || null, full_design_mode: false,
            promo_url: null, headline: "", product_subtitle: "", hide_photo: false, show_price: false,
            image_position_x: 50, image_position_y: 50, image_scale: 100,
          })}>
          <option value="">بدون منتج مميز</option>
          {missing && <option value={current.featured_product_id!}>المنتج غير متوفر</option>}
          {menuItems.map(item => <option key={item.id} value={item.id}>{item.name} · {item.price} ر.س{item.inStock === false ? " (نفد)" : ""}</option>)}
        </select>
        {product ? (
          <>
            {(["headline", "product_subtitle", "cta"] as const).map(key => (
              <label key={key} className="block text-sm font-medium">
                {{ headline: "العنوان", product_subtitle: "العنوان الفرعي", cta: "نص الزر" }[key]}
                <input className="mt-1 min-h-11 w-full rounded-xl bg-admin-bg px-3 text-base"
                  maxLength={key === "cta" ? 32 : 100}
                  placeholder={key === "headline" ? product.name : key === "cta" ? "عرض المنتج" : "اختياري"}
                  value={current[key] ?? ""} onChange={e => update({ [key]: e.target.value })} />
              </label>
            ))}
            <div className="flex flex-wrap gap-3">
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={current.show_price !== false}
                onChange={e => update({ show_price: e.target.checked })} /> عرض السعر</label>
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={!current.hide_photo}
                onChange={e => update({ hide_photo: !e.target.checked })} /> {design === "atelier" ? "إظهار صورة البانر" : "عرض الصورة"}</label>
            </div>
            <label className="block cursor-pointer rounded-xl border border-dashed border-admin-border p-3 text-center">
              رفع صورة ترويجية
              <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => upload(e, "promo")} />
            </label>
            {current.promo_url && <button type="button" className="min-h-11" onClick={() => update({ promo_url: null, hide_photo: false })}>استخدام صورة المنتج</button>}
            {hasPhoto ? (["image_position_x", "image_position_y", "image_scale"] as const).map(key => (
              <label key={key} className="block text-sm">
                {{ image_position_x: "الموضع الأفقي", image_position_y: "الموضع الرأسي", image_scale: "التكبير" }[key]} · {current[key]}%
                <input type="range" dir="ltr" className="block h-11 w-full" min={key === "image_scale" ? 100 : 0}
                  max={key === "image_scale" ? 250 : 100} value={current[key]} onChange={e => update({ [key]: Number(e.target.value) })} />
              </label>
            )) : !current.hide_photo && <p>لا توجد صورة للمنتج. سيظهر البانر بدون صورة.</p>}
            <div className="flex gap-2">
              {(["mobile", "desktop"] as const).map(device => (
                <button key={device} type="button" aria-pressed={mode === device} onClick={() => setMode(device)}
                  className="min-h-11 flex-1 rounded-xl bg-admin-bg aria-pressed:ring-2 aria-pressed:ring-admin-ink">
                  {device === "mobile" ? "الجوال" : "الكمبيوتر"}
                </button>
              ))}
            </div>
            <BannerPreview config={current} mode={mode} design={design} />
            <button type="button" className="min-h-11 text-red-700"
              onClick={() => update({ featured_product_id: null, promo_url: null, headline: "", product_subtitle: "" })}>
              إزالة المنتج المميز
            </button>
          </>
        ) : <p className="text-sm text-admin-muted">عند النشر بدون منتج يعود المتجر إلى البانر التلقائي. إعدادات التصميم أدناه تخص الواجهة الكلاسيكية.</p>}
        {schedule.enabled && <p>الجدول المفعّل له الأولوية خلال فترة العرض.</p>}
      </section>
      {!current.featured_product_id && <>
      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <p className="text-sm font-bold text-admin-ink">قوالب جاهزة</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {BANNER_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.config)}
              className="rounded-xl border border-admin-border-soft px-3 py-2 text-sm font-medium hover:bg-admin-bg"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <p className="text-sm font-bold text-admin-ink">النصوص</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ show_badge: !current.show_badge })}
            className={cn("w-9 h-9 rounded-xl flex items-center justify-center", current.show_badge ? "bg-emerald-600 text-white" : "bg-admin-bg text-admin-muted-2")}
          >
            {current.show_badge ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
          <input
            value={current.badge}
            onChange={(e) => update({ badge: e.target.value })}
            disabled={!current.show_badge}
            placeholder="نص الشارة"
            className="flex-1 rounded-xl bg-admin-bg px-4 py-3 text-sm focus:outline-none"
          />
        </div>
        <input
          value={current.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder="العنوان الرئيسي"
          className="w-full rounded-xl bg-admin-bg px-4 py-3 text-base font-bold focus:outline-none"
        />
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={() => update({ show_subtitle: !current.show_subtitle })}
            className={cn("w-9 h-9 rounded-xl flex items-center justify-center mt-1", current.show_subtitle ? "bg-emerald-600 text-white" : "bg-admin-bg text-admin-muted-2")}
          >
            {current.show_subtitle ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
          </button>
          <textarea
            value={current.subtitle}
            onChange={(e) => update({ subtitle: e.target.value })}
            disabled={!current.show_subtitle}
            rows={2}
            placeholder="النص الفرعي"
            className="flex-1 rounded-xl bg-admin-bg px-4 py-3 text-sm resize-none focus:outline-none"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <p className="text-sm font-bold text-admin-ink">خلفية البانر</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {PRESET_GRADIENTS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => update({ bg_from: preset.from, bg_to: preset.to })}
              className={cn("h-10 rounded-xl border-2", current.bg_from === preset.from && current.bg_to === preset.to ? "border-emerald-600" : "border-transparent")}
              style={{ background: `linear-gradient(135deg, ${preset.from}, ${preset.to})` }}
              title={preset.label}
            />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            <span className="block text-xs text-admin-muted-2 mb-1">من</span>
            <input type="color" value={current.bg_from} onChange={(e) => update({ bg_from: e.target.value })} className="w-full h-10 rounded-lg" />
          </label>
          <label className="text-sm">
            <span className="block text-xs text-admin-muted-2 mb-1">إلى</span>
            <input type="color" value={current.bg_to} onChange={(e) => update({ bg_to: e.target.value })} className="w-full h-10 rounded-lg" />
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <p className="text-sm font-bold text-admin-ink">صورة الخلفية</p>
        <button
          type="button"
          onClick={() => bgInputRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-admin-border-soft p-4 text-sm font-medium hover:border-primary/40"
          disabled={busy}
        >
          {busy ? "جاري التحسين والرفع..." : "رفع صورة خلفية (يتم تحسينها تلقائيًا WebP)"}
        </button>
        {current.image_url ? (
          <div className="space-y-3">
            <div className="relative w-full h-40 rounded-xl overflow-hidden border border-admin-border-soft">
              <Image
                src={current.image_url}
                alt="banner image"
                fill
                className="object-cover"
                style={{
                  opacity: current.image_opacity / 100,
                  objectPosition: `${current.image_position_x}% ${current.image_position_y}%`,
                  transform: `scale(${current.image_scale / 100})`,
                }}
              />
            </div>

            <label className="block text-xs text-admin-muted-2">
              الشفافية: {current.image_opacity}%
              <input
                type="range"
                min={0}
                max={100}
                value={current.image_opacity}
                onChange={(e) => update({ image_opacity: Number(e.target.value) })}
                className="w-full"
              />
            </label>

            <label className="block text-xs text-admin-muted-2">
              موضع أفقي: {current.image_position_x}%
              <input
                type="range"
                min={0}
                max={100}
                value={current.image_position_x}
                onChange={(e) => update({ image_position_x: Number(e.target.value) })}
                className="w-full"
              />
            </label>

            <label className="block text-xs text-admin-muted-2">
              موضع عمودي: {current.image_position_y}%
              <input
                type="range"
                min={0}
                max={100}
                value={current.image_position_y}
                onChange={(e) => update({ image_position_y: Number(e.target.value) })}
                className="w-full"
              />
            </label>

            <label className="block text-xs text-admin-muted-2">
              تكبير الصورة: {current.image_scale}%
              <input
                type="range"
                min={100}
                max={170}
                value={current.image_scale}
                onChange={(e) => update({ image_scale: Number(e.target.value) })}
                className="w-full"
              />
            </label>

            <button
              type="button"
              onClick={() => update({ image_url: null })}
              className="w-full rounded-xl bg-red-50 text-red-600 py-2 text-sm font-medium"
            >
              حذف صورة الخلفية
            </button>
          </div>
        ) : null}
        <input ref={bgInputRef} type="file" accept="image/*" onChange={e => upload(e, "bg")} className="hidden" />
      </section>

      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <p className="text-sm font-bold text-admin-ink">تصميم بانر كامل</p>
        <button
          type="button"
          onClick={() => designInputRef.current?.click()}
          className="w-full rounded-xl border-2 border-dashed border-admin-border-soft p-4 text-sm font-medium hover:border-primary/40"
          disabled={busy}
        >
          {busy ? "جاري التحسين والرفع..." : "رفع تصميم كامل (1200×480) مع تحسين تلقائي"}
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => update({ full_design_mode: !current.full_design_mode })}
            className={cn("flex-1 rounded-xl py-2 text-sm font-medium", current.full_design_mode ? "bg-emerald-600 text-white" : "bg-admin-bg text-admin-muted")}
          >
            {current.full_design_mode ? "التصميم الكامل مفعّل" : "تفعيل التصميم الكامل"}
          </button>
          {current.full_design_url ? (
            <button
              type="button"
              onClick={() => update({ full_design_url: null, full_design_mode: false })}
              className="rounded-xl px-3 py-2 bg-red-50 text-red-600"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        <input ref={designInputRef} type="file" accept="image/*" onChange={e => upload(e, "design")} className="hidden" />
      </section>

      </>}
      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <div className="flex items-center gap-2 text-admin-ink">
          <CalendarClock className="h-4 w-4" />
          <p className="text-sm font-bold">جدولة بانر موسمي</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="text-xs text-admin-muted-2">
            بداية العرض
            <input
              type="datetime-local"
              value={scheduleStart || toInputDateTime(schedule.start_at)}
              onChange={(e) => setScheduleStart(e.target.value)}
              className="min-h-11 w-full mt-1 rounded-xl bg-admin-bg px-3 py-2 text-base"
            />
          </label>
          <label className="text-xs text-admin-muted-2">
            نهاية العرض
            <input
              type="datetime-local"
              value={scheduleEnd || toInputDateTime(schedule.end_at)}
              onChange={(e) => setScheduleEnd(e.target.value)}
              className="min-h-11 w-full mt-1 rounded-xl bg-admin-bg px-3 py-2 text-base"
            />
          </label>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onSchedule}
            disabled={missing}
            className="flex-1 rounded-xl bg-indigo-600 text-white py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {busy ? "جاري الجدولة..." : "جدولة المسودة"}
          </button>
          <button
            type="button"
            onClick={() => run(clearSchedule, "تم إلغاء الجدولة")}
            className="rounded-xl bg-admin-bg text-admin-muted px-3 py-2.5 text-sm font-medium"
          >
            إلغاء الجدولة
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-admin-border-soft bg-white p-4 space-y-3">
        <div className="flex items-center gap-2 text-admin-ink">
          <History className="h-4 w-4" />
          <p className="text-sm font-bold">آخر 3 نسخ</p>
        </div>
        {history.length === 0 ? <p className="text-xs text-admin-muted-2">لا توجد نسخ محفوظة بعد.</p> : null}
        <div className="space-y-2">
          {history.map((item) => (
            <div key={item.id} className="rounded-xl border border-admin-border-soft px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{item.config.headline || menuItems.find(product => product.id === item.config.featured_product_id)?.name || item.config.title || "بدون عنوان"}</p>
                <p className="text-xs text-admin-muted-2 inline-flex items-center gap-1">
                  <Clock3 className="h-3 w-3" />
                  {new Date(item.saved_at).toLocaleString("ar-SA")} · {item.kind}
                </p>
              </div>
              <button
                type="button"
                onClick={() => run(() => restoreVersionToDraft(item.id), "تم الاسترجاع", true)}
                className="text-xs rounded-lg bg-admin-bg px-2 py-1 font-medium"
              >
                استرجاع للمسودة
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2 sm:flex">
        <button
          type="button"
          onClick={() => {
            setDraft(DEFAULT_BANNER)
            setSavedNotice(null)
          }}
          className="col-span-2 justify-center rounded-xl bg-admin-bg text-admin-muted px-4 py-3 text-sm font-medium inline-flex items-center gap-1"
        >
          <RotateCcw className="h-4 w-4" />
          إعادة تعيين
        </button>
        <button
          type="button"
          onClick={() => run(() => saveDraft(current), "تم حفظ المسودة", true)}
          disabled={busy}
          className="flex-1 rounded-xl border border-admin-border bg-white py-3 text-sm font-bold text-admin-ink disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {busy ? <Upload className="h-4 w-4 animate-pulse" /> : <Check className="h-4 w-4" />}
          حفظ كمسودة
        </button>
        <button
          type="button"
          onClick={() => run(() => publishDraft(current), "تم النشر", true)}
          disabled={missing}
          className="flex-1 rounded-xl bg-admin-ink text-white py-3 text-sm font-bold disabled:opacity-50 inline-flex items-center justify-center gap-2"
        >
          {busy ? <Upload className="h-4 w-4 animate-pulse" /> : <ImageIcon className="h-4 w-4" />}
          نشر الآن
        </button>
      </section>
      {busy && <p role="status">جارٍ تنفيذ الطلب…</p>}
      {failure && <p role="alert" className="text-red-700">{failure}</p>}
      {savedNotice && <p role="status" className="text-emerald-700">{savedNotice}</p>}
    </fieldset>
  )
}

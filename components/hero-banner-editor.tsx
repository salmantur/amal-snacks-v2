"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { uploadPhoto } from "@/lib/admin-photo"
import { bannerModes, bannerError, editableBanner, hasCustomBanner, isNowInSchedule, type BannerMode } from "@/lib/banner"
import { FeaturedBanner } from "@/components/featured-banner"
import { getAppleVariationTheme, type AppleVariationId } from "@/components/home-apple-variations"
import { useBannerConfig, type BannerConfig } from "@/hooks/use-banner-config"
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

export function BannerPreview({ design = "hero", mode, config }: {
  design?: AppleVariationId
  mode: "mobile" | "desktop"
  config: BannerConfig
}) {
  const { menuItems } = useBannerMenu()
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (!frame.current || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(frame.current)
    return () => observer.disconnect()
  }, [])
  const target = mode === "mobile" ? 390 : 1280
  const item = menuItems.find(item => item.id === config.featured_product_id)
  return (
    <div ref={frame} className="overflow-hidden rounded-xl border border-admin-border-soft">
      <div className="mx-auto" style={{ width: target, zoom: Math.min(1, width / target) || 1 }}>
        <FeaturedBanner item={item} config={config} theme={getAppleVariationTheme(design)} preview={mode} />
      </div>
    </div>
  )
}

const card = "grid min-w-0 gap-3 rounded-[20px] border border-admin-border-soft bg-white p-5"
const field = "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-admin-border-soft bg-admin-bg px-3 py-2 text-base"
const choice = "min-h-11 rounded-xl border-[1.5px] px-3 py-2 aria-pressed:border-[#C23862] aria-pressed:bg-[#FDF1F4]"

export function HeroBannerEditor({ design, onDraftChange }: {
  design: AppleVariationId
  onDraftChange: (value: BannerConfig) => void
}) {
  const { draft, published, schedule, history, loading, loadError, saveDraft, publishDraft } = useBannerConfig()
  const { menuItems, error } = useBannerMenu()
  const [changes, setChanges] = useState<BannerConfig | null>(null)
  const [viewport, setViewport] = useState<"mobile" | "desktop">("mobile")
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState("")
  const [notice, setNotice] = useState("")
  const theme = getAppleVariationTheme(design)
  const saved = useMemo(() => editableBanner(draft), [draft])
  const current = changes ?? saved
  const dirty = JSON.stringify(saved) !== JSON.stringify(current)
  const product = current.mode === "product"
  const hidden = current.mode === "hidden"
  const item = menuItems.find(i => i.id === current.featured_product_id)
  const invalid = bannerError(current, !!item)
  useEffect(() => { onDraftChange(current) }, [current, onDraftChange])

  if (loading) return <p>جارٍ تحميل البانر…</p>
  if (loadError) return <p role="alert">تعذر تحميل البانر. حدّث الصفحة قبل التعديل.</p>

  function update(patch: Partial<BannerConfig>) {
    setChanges({ ...current, ...patch })
    setNotice("")
    setFailure("")
  }

  function selectMode(mode: BannerMode) {
    if (mode === current.mode) return
    update({ mode, ...(mode === "product" && !current.cta ? { cta: "عرض المنتج" } :
      product && !current.href ? { cta: "" } : {}) })
  }

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true)
    setFailure("")
    setNotice("")
    try {
      await action()
      setNotice(message)
    } catch (e) {
      setFailure(e instanceof Error && /[ء-ي]/.test(e.message) ? e.message : "تعذرت العملية. تحقق من الاتصال وصلاحيات الحساب ثم أعد المحاولة.")
    } finally {
      setBusy(false)
    }
  }

  function save(publish: boolean) {
    if (invalid) return setFailure(invalid)
    return run(async () => {
      if (publish) await publishDraft(current)
      else await saveDraft(current)
      setChanges(null)
    }, publish ? "تم نشر البانر" : "تم حفظ المسودة دون نشر")
  }

  const live = isNowInSchedule(schedule) ? schedule.config! : published
  const status = dirty ? "تغييرات غير محفوظة" :
    history[0]?.kind === "draft" || JSON.stringify(draft) !== JSON.stringify(live) ? "مسودة محفوظة" : "منشور"

  return (
    <fieldset dir="rtl" disabled={busy} className="min-w-0 space-y-6 text-start text-sm font-medium text-admin-ink [&_h2]:text-lg [&_h2]:font-bold">
      <section className={card}>
        <h2>حالة البانر</h2>
        <div className="flex flex-wrap justify-between gap-3">
          <span>القالب النشط · <bdi>{theme.label}</bdi></span>
          <strong>{status}</strong>
        </div>
        <p>في المتجر · {hasCustomBanner(live) ? bannerModes[editableBanner(live).mode!] : "واجهة القالب الافتراضية"}</p>
        {schedule.enabled && <p>يوجد بانر مجدول. النشر الآن يوقف الجدولة ويحفظ محتواها.</p>}
      </section>

      <section className={card}>
        <h2>نوع البانر</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(bannerModes) as BannerMode[]).map(mode =>
            <button key={mode} type="button" aria-pressed={current.mode === mode}
              className={cn(choice, "text-start")} onClick={() => selectMode(mode)}>{bannerModes[mode]}</button>)}
        </div>
      </section>

      {!hidden && <>
        <section className={card}>
          <h2>محتوى البانر</h2>
          <label>العنوان<input className={field} value={current.headline ?? ""} placeholder={product ? item?.name || "اسم المنتج" : ""}
            onChange={e => update({ headline: e.target.value })} /></label>
          <label>العنوان الفرعي<textarea rows={2} className={field} value={current.subtitle}
            onChange={e => update({ subtitle: e.target.value })} /></label>
          <label>نص الزر<input className={field} value={current.cta ?? ""} placeholder="اختياري"
            onChange={e => update({ cta: e.target.value, ...(!e.target.value && { href: "" }) })} /></label>
          {current.cta && <label>وجهة الزر {product && "· اتركها فارغة لفتح المنتج"}
            <input className={field} dir="ltr" placeholder={product ? "" : "/catering"} value={current.href ?? ""}
              onChange={e => update({ href: e.target.value })} /></label>}
        </section>

        {(product || current.mode === "image") && <section className={card}>
          <h2>الصورة والمنتج</h2>
          {product && <>
            {error && <p role="alert">تعذر تحميل المنتجات. حدّث الصفحة لإعادة المحاولة.</p>}
            <label>المنتج المميز<select className={field} value={current.featured_product_id ?? ""}
              onChange={e => update({ featured_product_id: e.target.value || null })}>
              <option value="">اختر المنتج</option>
              {menuItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
            </select></label>
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={!current.hide_photo}
              onChange={e => update({ hide_photo: !e.target.checked })} />إظهار الصورة</label>
            <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={current.show_price !== false}
              onChange={e => update({ show_price: e.target.checked })} />إظهار السعر</label>
          </>}
          {(!product || !current.hide_photo) && <>
            <label className="relative flex min-h-11 items-center justify-center rounded-xl bg-admin-bg focus-within:ring-2">
              {(product ? current.promo_url || item?.image : current.image_url) ? "استبدال الصورة" : "رفع صورة"}
              <input className="absolute inset-0 w-full cursor-pointer text-base opacity-0" type="file"
                accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => {
                  const file = e.target.files?.[0]
                  e.target.value = ""
                  if (file) void run(async () => {
                    const url = await uploadPhoto(file, "banner", 2200)
                    update({ [product ? "promo_url" : "image_url"]: url, image_scale: 100, image_position_x: 50, image_position_y: 50 })
                  }, "تم رفع الصورة. احفظ التغييرات.")
                }} />
            </label>
            {product && current.promo_url && <button type="button" className={choice}
              onClick={() => update({ promo_url: null })}>استخدام صورة المنتج الأصلية</button>}
          </>}
        </section>}

        <section className={card}>
          <h2>التنسيق</h2>
          <div className="grid grid-cols-2 gap-3">
            <label>لون الخلفية<input type="color" className={field} value={current.bg_from}
              onChange={e => update({ bg_from: e.target.value })} /></label>
            <label>لون النص<input type="color" className={field} value={current.text_color ?? theme.ink}
              onChange={e => update({ text_color: e.target.value })} /></label>
          </div>
          <label>المحاذاة<select className={field} value={current.alignment}
            onChange={e => update({ alignment: e.target.value as BannerConfig["alignment"] })}>
            <option value="start">يمين</option><option value="center">وسط</option><option value="end">يسار</option>
          </select></label>
        </section>
      </>}

      <section className={card}>
        <h2>المعاينة المباشرة</h2>
        {hidden ? <p>لن يظهر البانر في المتجر.</p> : <>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" className={choice} aria-pressed={viewport === "mobile"} onClick={() => setViewport("mobile")}>الجوال</button>
            <button type="button" className={choice} aria-pressed={viewport === "desktop"} onClick={() => setViewport("desktop")}>الكمبيوتر</button>
          </div>
          <BannerPreview design={design} mode={viewport} config={current} />
          {invalid && <p>{invalid}</p>}
        </>}
      </section>

      <section className={cn(card, "sticky bottom-0 z-20 bg-white/95 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lg backdrop-blur")}>
        <h2>الحفظ والنشر</h2>
        {failure ? <p role="alert" className="text-red-800">{failure}</p> :
          <p role="status">{busy ? "جارٍ التنفيذ…" : notice || status}</p>}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={choice} onClick={() => save(false)}>حفظ المسودة</button>
          <button type="button" className="min-h-11 rounded-[14px] bg-[#C23862] font-bold text-white" onClick={() => save(true)}>نشر الآن</button>
        </div>
      </section>
    </fieldset>
  )
}

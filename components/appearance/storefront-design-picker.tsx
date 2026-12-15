"use client"

import { useState } from "react"
import { Check, ExternalLink, Loader2 } from "lucide-react"
import { APPLE_VARIATIONS } from "@/components/home-apple-variations"
import type { AppleVariationId } from "@/lib/preview-design"
import { useStorefrontDesign } from "@/hooks/use-storefront-design"
import { cn } from "@/lib/utils"

const DESIGN_NOTES: Record<AppleVariationId, string> = {
  hero: "شريط علوي بسيط وبطاقات نظيفة بصور علوية",
  "hero-bar": "شعار بخط ثمانية سيريف وسلة بسعر مباشر",
  "hero-full": "صور كاملة العرض بلا إطارات",
  "hero-full-bar": "صور كاملة العرض مع شريط Hero العلوي",
  story: "تدفّق قصصي بصور كبيرة وعناوين واضحة",
  atelier: "بطاقات فاخرة كبيرة، سعر على الصورة وزر دائري أحمر",
}

const CHECKOUT_TEMPLATES: { id: AppleVariationId; label: string; note: string }[] = [
  { id: "hero", label: "Hero (الأساسي)", note: "بطاقات Apple في صفحة واحدة مع شريط تأكيد ثابت" },
  { id: "hero-bar", label: "Hero 2", note: "شريط ثمانية سيريف علوي وأقسام بيضاء كاملة العرض" },
  { id: "hero-full", label: "Hero Full / 2 (مختصر)", note: "ملخص طلب قابل للطي بالأعلى مع نموذج سريع" },
  { id: "story", label: "Full Story (خطوتين)", note: "خطوة ١: بيانات التوصيل → خطوة ٢: مراجعة وتأكيد" },
  { id: "atelier", label: "Atelier", note: "نموذج مختصر بالأعلى مع ملخص الطلب بالأسفل" },
]

export function previewUrl(id: AppleVariationId) {
  return `/?variant=${id}`
}

export function StorefrontDesignPicker({
  selected,
  onSelect,
  onPublished,
}: {
  selected: AppleVariationId | null
  onSelect: (id: AppleVariationId) => void
  onPublished?: (id: AppleVariationId) => void
}) {
  const { design: active, checkoutDesign: activeCheckout, loading, error, saveTemplates } = useStorefrontDesign()
  const [selectedCheckout, setSelectedCheckout] = useState<AppleVariationId | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const current = selected ?? active
  const currentCheckout = selectedCheckout ?? activeCheckout
  const dirty = current !== active || currentCheckout !== activeCheckout

  async function publish() {
    setSaving(true)
    setSaved(false)
    try {
      await saveTemplates(current, currentCheckout)
      onPublished?.(current)
      setSaved(true)
    } catch {
      // error text comes from the hook
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {APPLE_VARIATIONS.map((v) => {
          const isSelected = v.id === current
          const isLive = v.id === active
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setSaved(false)
                onSelect(v.id)
              }}
              aria-pressed={isSelected}
              className={cn(
                "flex min-h-[44px] flex-col gap-3 rounded-2xl border bg-white p-3 text-start transition-colors",
                isSelected ? "border-admin-ink ring-2 ring-admin-ink/10" : "border-admin-border-soft"
              )}
            >
              <div
                className="flex h-24 items-end gap-2 overflow-hidden rounded-xl p-3"
                style={{ background: v.canvas, border: `1px solid ${v.border}` }}
                aria-hidden="true"
              >
                <span className="h-14 w-14 flex-shrink-0 rounded-lg" style={{ background: v.surfaceAlt }} />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="h-2 w-3/4 rounded-full" style={{ background: v.ink }} />
                  <span className="h-1.5 w-1/2 rounded-full" style={{ background: v.muted, opacity: 0.6 }} />
                  <span className="mt-1 h-4 w-14 rounded-full" style={{ background: v.accent }} />
                </span>
              </div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="m-0 text-sm font-bold text-admin-ink">{v.label}</p>
                  <p className="m-0 mt-0.5 text-xs leading-relaxed text-admin-muted">{DESIGN_NOTES[v.id]}</p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1">
                  {isLive ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">المعتمد حاليًا</span>
                  ) : null}
                  {isSelected ? <Check className="h-4 w-4 text-admin-ink" aria-hidden="true" /> : null}
                </div>
              </div>
            </button>
          )
        })}
      </div>

      <div className="space-y-2.5 border-t border-admin-border-soft pt-5">
        <div>
          <h3 className="m-0 text-sm font-bold text-admin-ink">قالب صفحة إتمام الطلب (Checkout)</h3>
          <p className="m-0 mt-0.5 text-xs text-admin-muted">
            يمكنك دمج أي تصميم واجهة مع أي قالب إتمام طلب (مثلاً: واجهة Hero مع إتمام طلب Atelier)
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {CHECKOUT_TEMPLATES.map((tpl) => {
            const isSelected = tpl.id === currentCheckout
            const isLive = tpl.id === activeCheckout
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  setSaved(false)
                  setSelectedCheckout(tpl.id)
                }}
                aria-pressed={isSelected}
                className={cn(
                  "flex min-h-[44px] items-start justify-between gap-2 rounded-2xl border bg-white p-3 text-start transition-colors",
                  isSelected ? "border-admin-ink ring-2 ring-admin-ink/10" : "border-admin-border-soft"
                )}
              >
                <div className="min-w-0">
                  <p className="m-0 text-sm font-bold text-admin-ink">{tpl.label}</p>
                  <p className="m-0 mt-0.5 text-xs leading-relaxed text-admin-muted">{tpl.note}</p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1">
                  {isLive ? (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">المعتمد</span>
                  ) : null}
                  {isSelected ? <Check className="h-4 w-4 text-admin-ink" aria-hidden="true" /> : null}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={publish}
          disabled={!dirty || saving || loading}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-admin-ink px-5 text-sm font-bold text-white disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          اعتماد القوالب للمتجر
        </button>
        <a
          href={`${previewUrl(current)}&preview=1`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-admin-muted"
        >
          معاينة المتجر <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <a
          href={`/checkout?variant=${currentCheckout}&preview=1`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-admin-muted"
        >
          معاينة إتمام الطلب <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        {saved ? <span className="text-sm font-medium text-emerald-700">تم الحفظ — المتجر وإتمام الطلب يعرضان القوالب المعتمدة</span> : null}
        {error ? <span className="text-sm font-medium text-red-600">{error}</span> : null}
      </div>
    </section>
  )
}

export function StorefrontDesignPreview({ id }: { id: AppleVariationId }) {
  return (
    <div className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[32px] border-[6px] border-admin-ink bg-white shadow-lg">
      <iframe key={id} title="معاينة التصميم" src={previewUrl(id)} className="block h-[720px] w-full border-0" />
    </div>
  )
}

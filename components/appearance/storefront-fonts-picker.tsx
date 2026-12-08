"use client"

import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import { useStorefrontFonts } from "@/hooks/use-storefront-fonts"
import { FONT_OPTIONS, getFontStack, type StorefrontFontsConfig } from "@/lib/storefront-fonts"
import { cn } from "@/lib/utils"

const SAMPLE_TITLE = "صينية تمور ملكي"
const SAMPLE_BODY = "محشي تمر سكري، تمر خلاص بالطحينة، ثلاث أنواع معمول — يُحضّر طازجًا."

function FontGroup({
  title,
  value,
  onChange,
  fontVar,
}: {
  title: string
  value: string
  onChange: (id: string) => void
  fontVar: "body" | "heading"
}) {
  return (
    <fieldset className="space-y-2 border-0 p-0">
      <legend className="mb-2 text-sm font-bold text-admin-ink">{title}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {FONT_OPTIONS.map((f) => {
          const stack = getFontStack(f.id)
          const selected = value === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange(f.id)}
              aria-pressed={selected}
              className={cn(
                "min-h-[44px] rounded-2xl border bg-white p-3 text-start transition-colors",
                selected ? "border-admin-ink ring-2 ring-admin-ink/10" : "border-admin-border-soft"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-admin-ink">{f.label}</span>
                <span className="flex gap-1">
                  {f.original ? <span className="rounded-full bg-admin-bg px-2 py-0.5 text-[11px] font-bold text-admin-muted">أصلي</span> : null}
                  {f.trial ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">تجريبي</span> : null}
                </span>
              </div>
              <p className="m-0 mt-0.5 text-[11px] text-admin-muted" dir="ltr" style={{ textAlign: "start" }}>
                {f.labelEn}
              </p>
              <p
                className={cn("m-0 mt-2 text-admin-ink", fontVar === "heading" ? "text-lg font-bold" : "text-sm leading-relaxed")}
                style={stack ? { fontFamily: stack } : undefined}
              >
                {fontVar === "heading" ? SAMPLE_TITLE : SAMPLE_BODY}
              </p>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export function StorefrontFontsPicker() {
  const { config, loading, error, saveConfig } = useStorefrontFonts()
  const [draft, setDraft] = useState<StorefrontFontsConfig>(config)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setDraft(config)
  }, [config])

  const dirty = draft.body !== config.body || draft.heading !== config.heading

  async function save() {
    setSaving(true)
    setSaved(false)
    try {
      await saveConfig(draft)
      setSaved(true)
    } catch {
      // message shown from hook error
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-6">
      <FontGroup title="خط النصوص" value={draft.body} fontVar="body" onChange={(body) => { setSaved(false); setDraft((d) => ({ ...d, body })) }} />
      <FontGroup title="خط العناوين" value={draft.heading} fontVar="heading" onChange={(heading) => { setSaved(false); setDraft((d) => ({ ...d, heading })) }} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || saving || loading}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-admin-ink px-5 text-sm font-bold text-white disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          حفظ الخطوط
        </button>
        {saved ? <span className="text-sm font-medium text-emerald-700">تم الحفظ — يظهر الخط الجديد في المتجر</span> : null}
        {error ? <span className="text-sm font-medium text-red-600">{error}</span> : null}
      </div>
    </section>
  )
}

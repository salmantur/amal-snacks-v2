"use client"

import dynamic from "next/dynamic"
import { useRef, useState } from "react"
import { Copy, Download } from "lucide-react"
import { AdminPageHeader } from "../page-header"

const SalesDashboard = dynamic(
  () => import("@/components/sales-dashboard").then((m) => ({ default: m.SalesDashboard })),
  { loading: () => <div className="py-16 text-center text-sm text-muted-foreground">جارِ التحميل...</div> }
)

export default function SalesPage() {
  const [summary, setSummary] = useState("")
  const [loadingSummary, setLoadingSummary] = useState(false)
  const [message, setMessage] = useState("")
  const summaryField = useRef<HTMLTextAreaElement>(null)

  async function loadSummary() {
    setLoadingSummary(true)
    setMessage("")
    try {
      const response = await fetch("/admin/sales/export?format=summary", { cache: "no-store" })
      if (!response.ok || !response.headers.get("Content-Type")?.startsWith("text/plain")) {
        throw new Error("Summary unavailable")
      }
      setSummary(await response.text())
    } catch {
      setMessage("تعذر تحميل الملخص. تأكد من تسجيل الدخول ثم حاول مرة أخرى.")
    } finally {
      setLoadingSummary(false)
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summary)
      setMessage("تم نسخ الملخص")
    } catch {
      summaryField.current?.focus()
      summaryField.current?.select()
      setMessage("اضغط مطولًا على النص واختر نسخ.")
    }
  }

  return (
    <div dir="rtl">
      <AdminPageHeader title="تقرير المبيعات" />
      <div className="p-4 md:p-6">
        <div className="mb-5 flex flex-wrap gap-2">
          <a
            href="/admin/sales/export"
            download="amal-order-history.csv"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-admin-ink px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            تحميل سجل الطلبات الكامل
          </a>
          <button
            type="button"
            onClick={loadSummary}
            disabled={loadingSummary}
            className="min-h-12 rounded-xl border border-admin-border-soft bg-white px-4 text-sm font-semibold text-admin-ink disabled:opacity-60"
          >
            {loadingSummary ? "جارٍ تجهيز الملخص…" : "عرض ملخص للتحليل"}
          </button>
        </div>
        {summary ? (
          <div className="mb-5 rounded-2xl border border-admin-border-soft bg-white p-4">
            <label htmlFor="order-history-summary" className="block text-sm font-semibold">ملخص سجل الطلبات الكامل</label>
            <textarea
              id="order-history-summary"
              ref={summaryField}
              readOnly
              dir="auto"
              value={summary}
              rows={8}
              className="mt-2 w-full rounded-xl border border-admin-border-soft p-3 text-base"
            />
            <button type="button" onClick={copySummary} className="mt-2 inline-flex min-h-12 items-center gap-2 rounded-xl bg-admin-ink px-4 text-sm font-semibold text-white">
              <Copy className="h-4 w-4" aria-hidden="true" />
              نسخ الملخص
            </button>
          </div>
        ) : null}
        {message ? <p role="status" className="mb-4 text-sm text-admin-ink">{message}</p> : null}
        <SalesDashboard />
      </div>
    </div>
  )
}

"use client"

import dynamic from "next/dynamic"
import { Download } from "lucide-react"
import { AdminPageHeader } from "../page-header"

const SalesDashboard = dynamic(
  () => import("@/components/sales-dashboard").then((m) => ({ default: m.SalesDashboard })),
  { loading: () => <div className="py-16 text-center text-sm text-muted-foreground">جارِ التحميل...</div> }
)

export default function SalesPage() {
  return (
    <div dir="rtl">
      <AdminPageHeader title="تقرير المبيعات" />
      <div className="p-4 md:p-6">
        <a
          href="/admin/sales/export"
          download="amal-order-history.csv"
          className="mb-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-admin-ink px-4 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          تحميل سجل الطلبات الكامل
        </a>
        <SalesDashboard />
      </div>
    </div>
  )
}

"use client"

import { Clock3, Download, Printer } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Order } from "@/lib/data"
import { OrderPrintFeedback, type PrintFeedback } from "./order-print-feedback"

interface OrderCardProps {
  order: Order
  selected: boolean
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  printFeedback?: PrintFeedback
}

const STATUS_META: Record<Order["status"], { label: string; color: string }> = {
  pending: { label: "جديد", color: "bg-amber-50 text-amber-900" },
  preparing: { label: "قيد التحضير", color: "bg-sky-50 text-sky-900" },
  ready: { label: "جاهز", color: "bg-emerald-50 text-emerald-900" },
  delivered: { label: "تم التسليم", color: "bg-slate-100 text-slate-700" },
}

export function OrderStatus({ status }: { status: Order["status"] }) {
  const meta = STATUS_META[status] ?? { label: String(status) === "cancelled" ? "ملغي" : "حالة غير معروفة", color: "bg-slate-100 text-slate-700" }
  return (
    <span className={cn("w-fit rounded-full px-2.5 py-1 text-xs font-bold", meta.color)}>
      {meta.label}
    </span>
  )
}

export function getTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) return "الآن"
  if (seconds < 3600) return `منذ ${Math.floor(seconds / 60)} دقيقة`
  if (seconds < 86400) return `منذ ${Math.floor(seconds / 3600)} ساعة`
  return `منذ ${Math.floor(seconds / 86400)} يوم`
}

export function OrderCard({ order, selected, onOpen, onPrint, onInvoice, printFeedback }: OrderCardProps) {
  const pickup = order.orderType === "pickup"
  const quantity = order.items.reduce((total, item) => total + item.quantity, 0)
  const printing = printFeedback?.status === "printing"

  return (
    <article
      aria-label={`الطلب #${order.orderNumber}`}
      className={cn(
        "rounded-2xl border bg-white text-admin-ink",
        selected ? "border-admin-ink/50 ring-1 ring-admin-ink/15" : "border-admin-border",
      )}
    >
      <div className="lg:flex lg:items-center">
        <button
          type="button"
          onClick={() => onOpen(order)}
          aria-pressed={selected}
          className="flex w-full min-w-0 flex-col gap-2.5 rounded-t-2xl px-4 py-3.5 text-start hover:bg-admin-bg/50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 lg:flex-1 lg:rounded-s-2xl lg:rounded-se-none"
        >
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-admin-mono text-base font-bold tabular-nums" dir="ltr">#{order.orderNumber}</span>
            <OrderStatus status={order.status} />
          </span>
          <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <span className="min-w-0 break-words text-sm font-bold">{order.customerName}</span>
            <span className="text-xs font-semibold text-admin-muted" dir="auto">{order.total} ر.س</span>
          </span>
          <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className={cn("shrink-0 font-bold", pickup ? "text-admin-pickup" : "text-admin-delivery")}>
              {pickup ? "استلام" : "توصيل"}
            </span>
            <span className="inline-flex items-center gap-1 text-admin-muted">
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0" />
              {order.scheduledTime || "بدون موعد محدد"}
            </span>
            <span className="text-admin-muted">{quantity} قطعة</span>
          </span>
        </button>
        <div className="grid grid-cols-2 gap-2 border-t border-admin-border-soft px-4 py-2 lg:flex lg:shrink-0 lg:border-s lg:border-t-0 lg:px-3">
          <button
            type="button"
            onClick={() => onPrint(order)}
            disabled={printing}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-admin-border px-2.5 text-xs font-bold hover:bg-admin-bg disabled:opacity-50"
          >
            <Printer aria-hidden="true" className="size-4 shrink-0" />
            {printing ? "جاري الطباعة…" : "طباعة"}
          </button>
          <button
            type="button"
            onClick={() => onInvoice(order)}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-admin-border px-2.5 text-xs font-bold hover:bg-admin-bg"
          >
            <Download aria-hidden="true" className="size-4 shrink-0" />
            الفاتورة
          </button>
        </div>
      </div>
      {printFeedback?.status === "sent" || printFeedback?.status === "error" ? (
        <div className="px-4 pb-3"><OrderPrintFeedback feedback={printFeedback} /></div>
      ) : null}
    </article>
  )
}

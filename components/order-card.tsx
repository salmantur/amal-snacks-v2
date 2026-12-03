"use client"

import { Printer, Download } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Order } from "@/lib/data"
import { ORDER_STATUS_LABELS } from "@/lib/order-workspace"

interface OrderCardProps {
  order: Order
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  printing: boolean
}

const TYPE_META: Record<Order["orderType"], { label: string; color: string }> = {
  delivery: { label: "توصيل", color: "text-admin-delivery" },
  pickup: { label: "استلام", color: "text-admin-pickup" },
}

export function getTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
  if (seconds < 60) return "الآن"
  if (seconds < 3600) return `منذ ${Math.floor(seconds / 60)} دقيقة`
  if (seconds < 86400) return `منذ ${Math.floor(seconds / 3600)} ساعة`
  return `منذ ${Math.floor(seconds / 86400)} يوم`
}

export function OrderCard({ order, onOpen, onPrint, onInvoice, printing }: OrderCardProps) {
  const type = TYPE_META[order.orderType]
  const isPickup = order.orderType === "pickup"
  const urgent = order.status === "pending"
  const cateringDate = /^تاريخ المناسبة: (\d{4}-\d{2}-\d{2})\s*$/m.exec(order.notes)?.[1]
  const cateringTime = /^وقت التوصيل: (\d{2}:\d{2})\s*$/m.exec(order.notes)?.[1]
  const appointment = order.scheduledTime || [cateringDate, cateringTime].filter(Boolean).join(" · ")

  return (
    <article
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-admin-border bg-white p-4"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-admin-mono text-[15px] font-bold">#{order.orderNumber}</span>
          <span className="text-[11.5px] text-admin-muted-3">{getTimeAgo(order.createdAt)}</span>
          <span className={cn("rounded-full px-2 py-1 text-xs font-bold", urgent ? "bg-red-50 text-red-800" : "bg-admin-bg text-admin-ink")}>
            {ORDER_STATUS_LABELS[order.status]}
          </span>
        </div>
        <span className={cn("text-[11.5px] font-semibold", type.color)}>{type.label}</span>
      </div>

      <div className="h-px bg-admin-border-soft" />

      <div className="flex flex-col gap-0.5">
        <div className="text-[15px] font-bold">{order.customerName}</div>
        <div className="font-admin-mono text-[13px] text-admin-muted" dir="ltr">
          {order.customerPhone || "-"}
        </div>
        <div className="text-[13px] text-admin-muted">
          {isPickup ? "استلام من المحل" : order.customerAddress || "-"}
        </div>
      </div>

      {appointment ? (
        <div className="text-[12.5px] font-semibold text-admin-muted-2">
          {isPickup ? "موعد الاستلام" : "موعد التوصيل"}: {appointment}
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5 border-y border-dashed border-admin-border py-2.5">
        {order.items.map((item, index) => (
          <div key={index} className="flex justify-between text-[13.5px]">
            <span>{item.name}</span>
            <span className="font-admin-mono font-semibold text-admin-muted-2">{item.quantity}x</span>
          </div>
        ))}
      </div>

      <div className="flex items-baseline justify-between">
        <span className="text-[12.5px] font-semibold text-admin-muted-2">الإجمالي</span>
        <span className="font-admin-mono text-base font-bold">{order.total} ر.س</span>
      </div>

      <div className="mt-auto flex gap-2">
        <button type="button" onClick={() => onOpen(order)} aria-label={`تفاصيل الطلب ${order.orderNumber}`} className="min-h-11 flex-1 rounded-lg bg-admin-ink px-2 text-sm font-bold text-white">
          التفاصيل
        </button>
        <button
          type="button"
          onClick={() => onPrint(order)}
          aria-label={`طباعة الطلب ${order.orderNumber}`}
          disabled={printing}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-admin-border-soft bg-white hover:bg-admin-bg disabled:opacity-50"
        >
          <Printer className="h-[15px] w-[15px]" />
        </button>
        <button
          type="button"
          onClick={() => onInvoice(order)}
          aria-label={`فاتورة الطلب ${order.orderNumber}`}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-admin-border-soft bg-white hover:bg-admin-bg"
        >
          <Download className="h-[15px] w-[15px]" />
        </button>
      </div>
    </article>
  )
}

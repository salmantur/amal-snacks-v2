"use client"

import { useState } from "react"
import { Printer, Download, X } from "lucide-react"
import { formatOrderSelections, type Order } from "@/lib/data"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { getTimeAgo, OrderStatus } from "./order-card"
import { OrderPrintFeedback, type PrintFeedback } from "./order-print-feedback"

interface OrderDetailPanelProps {
  order: Order | null
  onClose: () => void
  inline: boolean
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  printFeedback?: PrintFeedback
  printerIp: string
  onSavePrinterIp?: (ip: string) => void
}

const TYPE_META: Record<Order["orderType"], { label: string; color: string; tint: string }> = {
  delivery: { label: "توصيل", color: "text-admin-delivery", tint: "bg-admin-delivery-tint" },
  pickup: { label: "استلام", color: "text-admin-pickup", tint: "bg-admin-pickup-tint" },
}

export function OrderDetailPanel({
  order,
  onClose,
  inline,
  onPrint,
  onInvoice,
  printFeedback,
  printerIp,
  onSavePrinterIp,
}: OrderDetailPanelProps) {
  const [showIpEdit, setShowIpEdit] = useState(false)

  const handleSaveIp = (ip: string) => {
    onSavePrinterIp?.(ip)
    setShowIpEdit(false)
  }

  if (!order) return null

  const type = TYPE_META[order.orderType]
  const isPickup = order.orderType === "pickup"
  const printing = printFeedback?.status === "printing"

  const details = (
    <div className="flex min-w-0 flex-col gap-4">
      <div>
        <div className="font-admin-mono text-[22px] font-extrabold">#{order.orderNumber}</div>
        <div className="mt-0.5 text-xs text-admin-muted-2">{getTimeAgo(order.createdAt)}</div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${type.tint} ${type.color}`}>{type.label}</span>
        <OrderStatus status={order.status} />
      </div>

      <div className="flex flex-col gap-2 rounded-[10px] bg-admin-bg p-4">
        <div className="text-base font-extrabold">{order.customerName}</div>
        <a href={`tel:${order.customerPhone}`} className="font-admin-mono text-[13.5px] no-underline" dir="ltr">
          📞 {order.customerPhone || "-"}
        </a>
        <div className="text-[13.5px] text-admin-muted">
          {isPickup ? "استلام من المحل" : order.customerAddress || "-"}
        </div>
        {order.scheduledTime ? (
          <div className="mt-1 rounded-lg bg-admin-window-tint px-3 py-[9px] text-[13px] font-semibold text-admin-window">
            {isPickup ? "موعد الاستلام" : "موعد التوصيل"}: {order.scheduledTime}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5">
        <div className="text-[13px] font-extrabold text-admin-muted-2">تفاصيل الطلب</div>
        {order.items.map((item, index) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={index} className="border-b border-admin-border-soft pb-2 text-sm">
              <p className="m-0">{item.quantity}x {item.name}</p>
              {selections ? <p className="mb-0 mt-1 text-xs leading-relaxed text-admin-muted">{selections}</p> : null}
            </div>
          )
        })}
        <div className="flex items-baseline justify-between pt-1.5">
          <span className="text-sm font-bold text-admin-muted">الإجمالي</span>
          <span className="font-admin-mono text-xl font-extrabold">{order.total} ر.س</span>
        </div>
      </div>

      {order.notes ? (
        <div className="rounded-lg bg-admin-window-tint p-3 text-sm">
          <span className="font-medium">ملاحظات:</span> {order.notes}
        </div>
      ) : null}

      <div className="mt-auto flex flex-col gap-2.5 pt-2.5">
        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          className="flex items-center justify-center gap-2 rounded-[9px] border border-admin-border bg-white p-[13px] text-sm font-semibold transition-colors hover:bg-admin-bg disabled:opacity-50"
        >
          <Printer className="h-4 w-4" />
          {printing ? "جاري الطباعة..." : "طباعة الآن"}
        </button>

        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="flex items-center justify-center gap-2 rounded-[9px] border border-admin-border bg-white p-[13px] text-sm font-semibold transition-colors hover:bg-admin-bg"
        >
          <Download className="h-4 w-4" />
          تحميل الفاتورة
        </button>

        <OrderPrintFeedback feedback={printFeedback} />

        {onSavePrinterIp && (showIpEdit ? (
          <div className="flex gap-2">
            <input
              type="text"
              defaultValue={printerIp}
              placeholder="192.168.100.205"
              dir="ltr"
              className="flex-1 rounded-lg bg-admin-bg px-3 py-1.5 text-sm focus:outline-none"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveIp((e.target as HTMLInputElement).value)
              }}
              id={`detail-printer-ip-${order.id}`}
            />
            <button
              type="button"
              onClick={() => {
                const input = document.getElementById(`detail-printer-ip-${order.id}`) as HTMLInputElement | null
                if (input) handleSaveIp(input.value)
              }}
              className="rounded-lg bg-admin-ink px-3 py-1.5 text-sm text-white"
            >
              حفظ
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowIpEdit(true)}
            className="font-admin-mono text-center text-[11px] text-admin-muted-3"
          >
            IP الطابعة: {printerIp}
          </button>
        ))}
      </div>
    </div>
  )

  if (inline) {
    return (
      <aside
        aria-label={`تفاصيل الطلب #${order.orderNumber}`}
        className="sticky top-40 max-h-[calc(100dvh-11rem)] min-w-0 overflow-y-auto rounded-2xl border border-admin-border bg-white p-5"
      >
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-admin-border-soft pb-2">
          <h2 className="text-sm font-bold">تفاصيل الطلب</h2>
          <button type="button" onClick={onClose} aria-label="إغلاق تفاصيل الطلب" className="grid size-11 place-items-center rounded-lg hover:bg-admin-bg">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        {details}
      </aside>
    )
  }

  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="left" aria-describedby={undefined} className="flex w-full flex-col gap-4 overflow-y-auto border-admin-border bg-white px-5 pb-6 pt-14 sm:max-w-[460px]" dir="rtl">
        <SheetTitle className="sr-only">تفاصيل الطلب #{order.orderNumber}</SheetTitle>
        {details}
      </SheetContent>
    </Sheet>
  )
}

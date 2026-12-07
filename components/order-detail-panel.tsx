"use client"

import { useState } from "react"
import { Check, Clock3, Download, MapPin, Phone, Printer, StickyNote, Store, X } from "lucide-react"
import { type Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { getTimeAgo, ORDER_STATUS_META, ORDER_STATUS_ORDER, OrderStatus } from "./order-card"
import { OrderPrintFeedback, type PrintFeedback } from "./order-print-feedback"

interface OrderDetailPanelProps {
  order: Order | null
  onClose: () => void
  inline: boolean
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  onStatusChange?: (orderId: string, status: Order["status"]) => void
  printFeedback?: PrintFeedback
  printerIp: string
  onSavePrinterIp?: (ip: string) => void
}

const TYPE_META: Record<Order["orderType"], { label: string; color: string; tint: string }> = {
  delivery: { label: "توصيل", color: "text-admin-delivery", tint: "bg-admin-delivery-tint" },
  pickup: { label: "استلام", color: "text-admin-pickup", tint: "bg-admin-pickup-tint" },
}

function parseSelectionLabels(selections: string[] = []): string[] {
  return selections
    .map((selection) => {
      const [arabic, english] = selection.split("||", 2)
      return arabic.trim() || english?.trim() || ""
    })
    .filter(Boolean)
}

export function OrderDetailPanel({
  order,
  onClose,
  inline,
  onPrint,
  onInvoice,
  onStatusChange,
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

  const headerMeta = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="font-admin-mono text-lg font-extrabold tracking-tight text-admin-ink tabular-nums" dir="ltr">
          #{order.orderNumber}
        </span>
        <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold", type.tint, type.color)}>
          {isPickup ? <Store aria-hidden="true" className="size-3.5" /> : <MapPin aria-hidden="true" className="size-3.5" />}
          <span className="text-xs">{type.label}</span>
        </span>
      </div>
      <OrderStatus status={order.status} />
    </div>
  )

  const body = (
    <div className="flex min-w-0 flex-col gap-3.5">
      <p className="text-xs font-semibold text-admin-muted-2">{getTimeAgo(order.createdAt)}</p>

      {/* Interactive Status Control */}
      {onStatusChange ? (
        <section aria-label="تغيير حالة الطلب" className="rounded-2xl border border-admin-border-soft bg-admin-bg/70 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold text-admin-muted">تغيير حالة الطلب</h3>
            <span className="text-[11px] font-semibold text-admin-muted-2">اضغط للتحديث الفوري</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {ORDER_STATUS_ORDER.map((status) => {
              const meta = ORDER_STATUS_META[status]
              const active = order.status === status
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onStatusChange(order.id, status)}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 text-xs font-bold transition-all active:scale-[0.98]",
                    active
                      ? meta.activePill
                      : "border-admin-border-soft bg-white text-admin-ink hover:bg-admin-bg",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 rounded-full", active ? "bg-white" : meta.dot)}
                    />
                    <span className="text-xs">{meta.label}</span>
                  </span>
                  {active ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
                </button>
              )
            })}
          </div>
        </section>
      ) : null}

      {/* Customer & Schedule Card */}
      <section aria-label="بيانات العميل والموعد" className="flex flex-col gap-2.5 rounded-2xl border border-admin-border-soft bg-admin-bg/60 p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[15px] font-extrabold text-admin-ink">{order.customerName}</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-admin-muted">
              {isPickup ? <Store aria-hidden="true" className="size-3.5 shrink-0" /> : <MapPin aria-hidden="true" className="size-3.5 shrink-0" />}
              <span className="text-xs">{isPickup ? "استلام من المحل" : order.customerAddress || "-"}</span>
            </div>
          </div>
          {order.customerPhone ? (
            <a
              href={`tel:${order.customerPhone}`}
              dir="ltr"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-admin-border bg-white px-2.5 font-admin-mono text-xs font-bold text-admin-ink no-underline shadow-sm hover:bg-admin-bg"
            >
              <Phone aria-hidden="true" className="size-3.5 text-admin-delivery" />
              <span className="text-xs">{order.customerPhone}</span>
            </a>
          ) : null}
        </div>

        {order.scheduledTime ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200/70 bg-admin-window-tint px-3 py-2 text-xs font-bold text-admin-window">
            <Clock3 aria-hidden="true" className="size-4 shrink-0" />
            <span className="text-xs">
              {isPickup ? "موعد الاستلام" : "موعد التوصيل"}: {order.scheduledTime}
            </span>
          </div>
        ) : null}
      </section>

      {/* Kitchen Notes Callout */}
      {order.notes ? (
        <section aria-label="ملاحظات الطلب" className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-admin-window-tint p-3 text-xs text-admin-window">
          <StickyNote aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0 text-xs">
            <span className="text-xs font-extrabold">ملاحظات: </span>
            <span className="text-xs font-semibold">{order.notes}</span>
          </div>
        </section>
      ) : null}

      {/* Items Breakdown */}
      <section aria-label="الأصناف" className="flex flex-col gap-2 rounded-2xl border border-admin-border-soft bg-white p-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-admin-muted">تفاصيل الطلب</h3>
          <span className="text-[11px] font-semibold text-admin-muted-2">عدد الأصناف: {order.items.length}</span>
        </div>

        <div className="divide-y divide-admin-border-soft">
          {order.items.map((item, index) => {
            const chips = parseSelectionLabels(item.selectedIngredients)
            const lineTotal = item.price * item.quantity
            return (
              <div key={index} className="py-2.5 first:pt-1 last:pb-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2">
                    <span className="mt-0.5 inline-flex min-w-7 shrink-0 items-center justify-center rounded-lg bg-admin-bg px-1.5 py-0.5 font-admin-mono text-xs font-extrabold text-admin-ink tabular-nums">
                      {item.quantity}x
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 text-sm font-bold text-admin-ink">{item.name}</p>
                      {item.nameEn ? (
                        <p className="m-0 mt-0.5 text-[11px] font-medium text-admin-muted-2" dir="ltr">
                          {item.nameEn}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  {lineTotal > 0 ? (
                    <span className="shrink-0 font-admin-mono text-xs font-bold text-admin-muted tabular-nums">
                      <PriceWithRiyalLogo value={lineTotal} className="text-xs" iconClassName="size-3" />
                    </span>
                  ) : null}
                </div>
                {chips.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5 ps-9">
                    {chips.map((label, chipIndex) => (
                      <span
                        key={chipIndex}
                        className="rounded-lg border border-admin-border-soft bg-admin-bg px-2 py-0.5 text-[11px] font-semibold text-admin-ink/85"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>

        <div className="flex items-baseline justify-between border-t border-admin-border-soft pt-3">
          <span className="text-sm font-bold text-admin-muted">الإجمالي</span>
          <span className="font-admin-mono text-lg font-extrabold text-admin-ink tabular-nums">
            <PriceWithRiyalLogo value={order.total} className="text-lg" iconClassName="size-4 text-admin-muted" />
            <span className="sr-only"> ر.س</span>
          </span>
        </div>
      </section>

      {onSavePrinterIp ? (
        <div className="pt-1">
          {showIpEdit ? (
            <div className="flex gap-2">
              <input
                type="text"
                defaultValue={printerIp}
                placeholder="192.168.100.205"
                dir="ltr"
                className="flex-1 rounded-xl border border-admin-border bg-admin-bg px-3 py-2 text-sm focus:outline-none"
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
                className="rounded-xl bg-admin-ink px-4 py-2 text-sm font-bold text-white"
              >
                حفظ
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowIpEdit(true)}
              className="w-full py-1 text-center font-admin-mono text-[11px] text-admin-muted-3 hover:text-admin-muted"
            >
              IP الطابعة: {printerIp}
            </button>
          )}
        </div>
      ) : null}
    </div>
  )

  const actionFooter = (
    <div className="flex flex-col gap-2">
      <OrderPrintFeedback feedback={printFeedback} />
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-admin-ink px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-admin-ink/90 active:scale-[0.99] disabled:opacity-50"
        >
          <Printer aria-hidden="true" className="size-4 shrink-0" />
          <span className="text-sm">{printing ? "جاري الطباعة..." : "طباعة الآن"}</span>
        </button>

        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-admin-border bg-white px-3.5 text-sm font-bold text-admin-ink transition-colors hover:bg-admin-bg active:scale-[0.99]"
        >
          <Download aria-hidden="true" className="size-4 shrink-0 text-admin-muted" />
          <span className="text-sm">تحميل الفاتورة</span>
        </button>
      </div>
    </div>
  )

  if (inline) {
    return (
      <aside
        aria-label={`تفاصيل الطلب #${order.orderNumber}`}
        className="sticky top-40 flex max-h-[calc(100dvh-11rem)] min-w-0 flex-col overflow-hidden rounded-2xl border border-admin-border bg-white shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 border-b border-admin-border-soft px-5 py-3.5">
          <h2 className="text-sm font-extrabold text-admin-ink">تفاصيل الطلب</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل الطلب"
            className="grid size-10 place-items-center rounded-xl text-admin-muted hover:bg-admin-bg hover:text-admin-ink"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div className="mb-3">{headerMeta}</div>
          {body}
        </div>
        <div className="border-t border-admin-border-soft bg-white px-5 py-3.5">{actionFooter}</div>
      </aside>
    )
  }

  return (
    <Sheet open onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent
        side="bottom"
        aria-describedby={undefined}
        dir="rtl"
        className="flex max-h-[90dvh] w-full flex-col gap-0 overflow-hidden rounded-t-[28px] border-t border-admin-border bg-white p-0 text-admin-ink shadow-2xl"
      >
        <SheetTitle className="sr-only">تفاصيل الطلب #{order.orderNumber}</SheetTitle>
        {/* Top Grabber + Sticky Sheet Header (pr-10 clears Radix Close button at right-4 top-4) */}
        <div className="shrink-0 border-b border-admin-border-soft bg-white px-5 pb-3 pt-2.5">
          <div aria-hidden="true" className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-admin-border" />
          <div className="pr-10">{headerMeta}</div>
        </div>

        {/* Scrollable Details */}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3.5">{body}</div>

        {/* Sticky Bottom Print + Invoice Bar with iPhone Safe Area */}
        <div className="shrink-0 border-t border-admin-border-soft bg-white/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md">
          {actionFooter}
        </div>
      </SheetContent>
    </Sheet>
  )
}

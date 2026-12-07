"use client"

import { ArrowLeft, ChevronLeft, Clock3, Download, MapPin, Printer, StickyNote, Store } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Order } from "@/lib/data"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { OrderPrintFeedback, type PrintFeedback } from "./order-print-feedback"

interface OrderCardProps {
  order: Order
  selected: boolean
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  onStatusChange?: (orderId: string, status: Order["status"]) => void
  printFeedback?: PrintFeedback
}

export const ORDER_STATUS_ORDER: Order["status"][] = ["pending", "preparing", "ready", "delivered"]

export const ORDER_STATUS_META: Record<
  Order["status"],
  {
    label: string
    badge: string
    dot: string
    accentBar: string
    cardTone: string
    nextStatus: Order["status"] | null
    nextActionLabel: string | null
    nextButtonTone: string
    activePill: string
  }
> = {
  pending: {
    label: "جديد",
    badge: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200/90",
    dot: "bg-primary",
    accentBar: "bg-primary",
    cardTone: "bg-gradient-to-b from-rose-50/40 to-white border-rose-200/85",
    nextStatus: "preparing",
    nextActionLabel: "بدء التحضير",
    nextButtonTone: "border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100/80",
    activePill: "border-primary bg-primary text-white shadow-sm",
  },
  preparing: {
    label: "قيد التحضير",
    badge: "bg-sky-50 text-sky-900 ring-1 ring-inset ring-sky-200/90",
    dot: "bg-sky-500",
    accentBar: "bg-sky-500",
    cardTone: "bg-white border-admin-border",
    nextStatus: "ready",
    nextActionLabel: "تجهيز الطلب",
    nextButtonTone: "border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100/80",
    activePill: "border-sky-600 bg-sky-600 text-white shadow-sm",
  },
  ready: {
    label: "جاهز",
    badge: "bg-emerald-50 text-emerald-900 ring-1 ring-inset ring-emerald-200/90",
    dot: "bg-emerald-500",
    accentBar: "bg-emerald-500",
    cardTone: "bg-white border-admin-border",
    nextStatus: "delivered",
    nextActionLabel: "تأكيد التسليم",
    nextButtonTone: "border-admin-border bg-admin-bg text-admin-ink hover:bg-admin-header",
    activePill: "border-emerald-600 bg-emerald-600 text-white shadow-sm",
  },
  delivered: {
    label: "تم التسليم",
    badge: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/80",
    dot: "bg-slate-400",
    accentBar: "bg-slate-300",
    cardTone: "bg-white/80 border-admin-border-soft",
    nextStatus: null,
    nextActionLabel: null,
    nextButtonTone: "",
    activePill: "border-admin-ink bg-admin-ink text-white shadow-sm",
  },
}

export function OrderStatus({ status, className }: { status: Order["status"]; className?: string }) {
  const meta = ORDER_STATUS_META[status] ?? {
    label: String(status) === "cancelled" ? "ملغي" : "حالة غير معروفة",
    badge: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
    dot: "bg-slate-400",
  }
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold", meta.badge, className)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", meta.dot)} />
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

export function OrderCard({
  order,
  selected,
  onOpen,
  onPrint,
  onInvoice,
  onStatusChange,
  printFeedback,
}: OrderCardProps) {
  const pickup = order.orderType === "pickup"
  const printing = printFeedback?.status === "printing"
  const statusMeta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
  const firstItem = order.items[0]
  const canAdvance = Boolean(onStatusChange && statusMeta.nextStatus && statusMeta.nextActionLabel)

  return (
    <article
      aria-label={`الطلب #${order.orderNumber}`}
      className={cn(
        "relative overflow-hidden rounded-2xl border text-admin-ink shadow-[0_1px_3px_rgba(17,24,39,0.04)] transition-all",
        statusMeta.cardTone,
        selected && "border-admin-ink ring-2 ring-admin-ink/15 shadow-sm",
        order.status === "delivered" && !selected && "opacity-85",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-y-0 start-0 w-1", statusMeta.accentBar)}
      />

      <div className="ps-1 lg:flex lg:items-center">
        <button
          type="button"
          onClick={() => onOpen(order)}
          aria-pressed={selected}
          className="group flex w-full min-w-0 flex-col gap-2 px-3.5 py-3 text-start transition-colors hover:bg-black/[0.015] active:bg-black/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 lg:flex-1"
        >
          {/* Row 1: Order Number + Fulfillment + Status + Chevron */}
          <span className="flex w-full items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="font-admin-mono text-[15px] font-extrabold tracking-tight text-admin-ink tabular-nums"
                dir="ltr"
              >
                #{order.orderNumber}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                  pickup ? "bg-admin-pickup-tint text-admin-pickup" : "bg-admin-delivery-tint text-admin-delivery",
                )}
              >
                {pickup ? (
                  <Store aria-hidden="true" className="size-3 shrink-0" />
                ) : (
                  <MapPin aria-hidden="true" className="size-3 shrink-0" />
                )}
                <span className="text-[11px]">{pickup ? "استلام" : "توصيل"}</span>
                {!pickup && order.customerAddress ? (
                  <span className="max-w-[7rem] truncate text-[11px] font-semibold opacity-90">· {order.customerAddress}</span>
                ) : null}
              </span>
            </span>

            <span className="flex shrink-0 items-center gap-1">
              <OrderStatus status={order.status} />
              <ChevronLeft
                aria-hidden="true"
                className="size-4 text-admin-muted-2 transition-transform group-hover:-translate-x-0.5"
              />
            </span>
          </span>

          {/* Row 2: Customer Name + Price */}
          <span className="flex w-full min-w-0 items-baseline justify-between gap-3">
            <span className="min-w-0 break-words text-[15px] font-extrabold leading-snug text-admin-ink">
              {order.customerName}
            </span>
            <span className="shrink-0 font-admin-mono text-[15px] font-extrabold text-admin-ink tabular-nums">
              <PriceWithRiyalLogo value={order.total} className="text-[15px]" iconClassName="size-3.5 text-admin-muted" />
              <span className="sr-only"> ر.س</span>
            </span>
          </span>

          {/* Row 3: Schedule + Concise Items Summary */}
          <span className="flex w-full min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-bold",
                order.scheduledTime
                  ? "bg-admin-window-tint text-admin-window"
                  : "bg-admin-bg text-admin-muted",
              )}
            >
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="text-xs">{order.scheduledTime || "بدون موعد محدد"}</span>
            </span>

            {firstItem ? (
              <span className="min-w-0 truncate text-xs font-medium text-admin-muted">
                <span className="font-admin-mono text-xs font-bold text-admin-ink/80">{firstItem.quantity}×</span>{" "}
                {firstItem.name}
                {order.items.length > 1 ? ` +${order.items.length - 1}` : ""}
              </span>
            ) : null}

            <span className="ms-auto text-[11px] font-semibold text-admin-muted-2">
              عدد الأصناف: {order.items.length}
            </span>
          </span>

          {/* Row 4: Kitchen Notes Callout (when present) */}
          {order.notes ? (
            <span className="flex w-full items-center gap-1.5 rounded-xl border border-amber-200/70 bg-admin-window-tint/80 px-2.5 py-1 text-xs font-semibold text-admin-window">
              <StickyNote aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="line-clamp-1 text-xs">{order.notes}</span>
            </span>
          ) : null}
        </button>

        {/* Action Strip: Print prominent, optional quick status advance, secondary Invoice */}
        <div
          className={cn(
            "flex items-center gap-2 border-t border-admin-border-soft bg-admin-bg/45 px-3.5 py-2 lg:shrink-0 lg:border-s lg:border-t-0 lg:bg-transparent lg:px-3",
          )}
        >
          <button
            type="button"
            onClick={() => onPrint(order)}
            disabled={printing}
            className="flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-admin-ink px-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-admin-ink/90 active:scale-[0.99] disabled:opacity-50 lg:flex-none"
          >
            <Printer aria-hidden="true" className="size-4 shrink-0" />
            <span className="text-xs">{printing ? "جاري الطباعة…" : "طباعة"}</span>
          </button>

          {canAdvance && statusMeta.nextStatus ? (
            <button
              type="button"
              onClick={() => onStatusChange?.(order.id, statusMeta.nextStatus!)}
              className={cn(
                "flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition-colors active:scale-[0.99] lg:flex-none",
                statusMeta.nextButtonTone,
              )}
            >
              <span className="truncate text-xs">{statusMeta.nextActionLabel}</span>
              <ArrowLeft aria-hidden="true" className="size-3.5 shrink-0" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onInvoice(order)}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-admin-border bg-white px-3 text-xs font-bold text-admin-ink transition-colors hover:bg-admin-bg active:scale-[0.99]",
              !canAdvance && "flex-1 lg:flex-none",
            )}
          >
            <Download aria-hidden="true" className="size-4 shrink-0 text-admin-muted" />
            <span className="text-xs">الفاتورة</span>
          </button>
        </div>
      </div>

      {printFeedback?.status === "sent" || printFeedback?.status === "error" ? (
        <div className="ps-4 pe-3.5 pb-2.5 pt-1">
          <OrderPrintFeedback feedback={printFeedback} />
        </div>
      ) : null}
    </article>
  )
}

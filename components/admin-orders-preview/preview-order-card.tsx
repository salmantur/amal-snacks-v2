"use client"

import {
  AlertCircle,
  Check,
  CheckCheck,
  ChevronLeft,
  Clock3,
  Flame,
  MapPin,
  Printer,
  StickyNote,
  Store,
  Truck,
} from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { PrintFeedback } from "@/components/order-print-feedback"
import {
  ORDER_STATUS_META,
  extractCompactScheduleLabel,
  formatRelativeArabicTime,
  parseStructuredSelections,
} from "./types"

interface PreviewOrderCardProps {
  order: Order
  selected: boolean
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  onStatusChange: (orderId: string, nextStatus: Order["status"]) => void
  printFeedback?: PrintFeedback
}

export function PreviewOrderStatusBadge({
  status,
  size = "sm",
}: {
  status: Order["status"]
  size?: "sm" | "md"
}) {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.pending
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-bold",
        size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        meta.badgeClass,
      )}
    >
      <span className="relative flex size-1.5 items-center justify-center">
        {status === "pending" ? (
          <span
            aria-hidden="true"
            className={cn("absolute inline-flex size-full rounded-full opacity-75 motion-safe:animate-ping", meta.dotClass)}
          />
        ) : null}
        <span aria-hidden="true" className={cn("relative inline-flex size-1.5 rounded-full", meta.dotClass)} />
      </span>
      {meta.label}
    </span>
  )
}

export function PreviewOrderCard({
  order,
  selected,
  onOpen,
  onPrint,
  onStatusChange,
  printFeedback,
}: PreviewOrderCardProps) {
  const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
  const isPickup = order.orderType === "pickup"
  const isDelivered = order.status === "delivered"
  const schedule = extractCompactScheduleLabel(order.scheduledTime)
  const printing = printFeedback?.status === "printing"
  const printed = printFeedback?.status === "sent"
  const printError = printFeedback?.status === "error"
  const previewItems = order.items.slice(0, 2)
  const remainingItems = Math.max(0, order.items.length - previewItems.length)

  return (
    <article
      aria-label={`الطلب #${order.orderNumber}`}
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-white text-admin-ink shadow-[0_1px_3px_rgba(17,24,39,0.04)] transition-all",
        selected
          ? "border-primary/60 ring-2 ring-primary/15"
          : order.status === "pending"
            ? "border-rose-200/80"
            : "border-admin-border",
        isDelivered && "bg-white/80 opacity-85",
      )}
    >
      {/* RTL Start-Side (Right) Color Status Rail */}
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 start-0 w-1", meta.railClass)}
      />

      {/* Tappable Card Body — Opens Order Detail Sheet */}
      <button
        type="button"
        onClick={() => onOpen(order)}
        aria-pressed={selected}
        className="flex w-full min-w-0 flex-col gap-2.5 pe-3.5 ps-4 pt-3.5 pb-3 text-start transition-colors hover:bg-admin-bg/40 active:bg-admin-bg/70 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        {/* Row 1: Order # + Status Pill + Scheduled Time / Elapsed */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              dir="ltr"
              className="font-admin-mono text-[17px] font-bold leading-none tabular-nums text-admin-ink"
            >
              #{order.orderNumber}
            </span>
            <PreviewOrderStatusBadge status={order.status} />
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {schedule ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-admin-window-tint px-2 py-1 text-[11px] font-bold text-admin-window">
                <Clock3 aria-hidden="true" className="size-3 shrink-0" />
                <span className="tabular-nums">{schedule.timePart}</span>
              </span>
            ) : (
              <span className="text-[11px] font-medium text-admin-muted">
                {formatRelativeArabicTime(order.createdAt)}
              </span>
            )}
            <ChevronLeft aria-hidden="true" className="size-4 text-admin-muted-2" />
          </div>
        </div>

        {/* Row 2: Customer Name + Fulfillment Badge + Price */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[15px] font-bold text-admin-ink">
              {order.customerName}
            </span>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold",
                isPickup
                  ? "bg-admin-pickup-tint text-admin-pickup"
                  : "bg-admin-delivery-tint text-admin-delivery",
              )}
            >
              {isPickup ? (
                <>
                  <Store aria-hidden="true" className="size-3" />
                  <span>استلام</span>
                </>
              ) : (
                <>
                  <Truck aria-hidden="true" className="size-3" />
                  <span>توصيل</span>
                  {order.customerAddress ? (
                    <>
                      <span aria-hidden="true" className="opacity-50">·</span>
                      <span className="inline-flex items-center gap-0.5 max-w-[100px] truncate">
                        <MapPin aria-hidden="true" className="size-2.5 shrink-0" />
                        {order.customerAddress}
                      </span>
                    </>
                  ) : null}
                </>
              )}
            </span>
          </div>

          <span className="shrink-0 font-admin-mono text-[15px] font-bold tabular-nums text-admin-ink">
            <PriceWithRiyalLogo value={order.total} iconClassName="text-admin-muted" />
          </span>
        </div>

        {/* Row 3: Quick Items Snapshot + Kitchen Note Callout */}
        <div className="flex w-full flex-col gap-1.5 rounded-xl bg-admin-bg/80 px-3 py-2">
          {previewItems.map((item, idx) => {
            const { tray } = parseStructuredSelections(item.selectedIngredients)
            return (
              <div key={idx} className="flex items-baseline justify-between gap-2 text-[13px]">
                <div className="flex min-w-0 items-baseline gap-1.5">
                  <span
                    dir="ltr"
                    className="inline-flex shrink-0 items-center justify-center rounded-md bg-white px-1.5 py-0.5 font-admin-mono text-[11px] font-bold tabular-nums text-admin-ink ring-1 ring-admin-border-soft"
                  >
                    {item.quantity}×
                  </span>
                  <span className="truncate font-semibold text-admin-ink/90">{item.name}</span>
                </div>
                {tray ? (
                  <span className="shrink-0 rounded-md bg-amal-pink-light/70 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                    {tray.sizeLabel}{tray.pieces ? ` · ${tray.pieces} قطعة` : ""}
                  </span>
                ) : null}
              </div>
            )
          })}

          {remainingItems > 0 ? (
            <p className="text-[11px] font-bold text-admin-muted">
              + {remainingItems} {remainingItems === 1 ? "صنف إضافي" : "أصناف إضافية"} — اضغط للتفاصيل
            </p>
          ) : null}

          {order.notes ? (
            <div className="mt-0.5 flex items-center gap-1.5 rounded-lg bg-admin-window-tint px-2 py-1 text-[11.5px] font-bold text-admin-window">
              <StickyNote aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">ملاحظة: {order.notes}</span>
            </div>
          ) : null}
        </div>
      </button>

      {/* Bottom Thumb-Friendly Action Bar: 1-Tap Status Advance + Prominent Print */}
      <div className="flex items-center gap-2 border-t border-admin-border-soft bg-[#faf9f7] pe-3.5 ps-4 py-2">
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className={cn(
              "inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-bold transition-all",
              meta.nextButtonClass,
            )}
          >
            {order.status === "pending" ? (
              <Flame aria-hidden="true" className="size-4 shrink-0" />
            ) : order.status === "preparing" ? (
              <Check aria-hidden="true" className="size-4 shrink-0" />
            ) : (
              <CheckCheck aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span>{meta.nextActionLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(order)}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-admin-border bg-white px-3 text-[13px] font-bold text-admin-muted transition-colors hover:bg-admin-bg"
          >
            <CheckCheck aria-hidden="true" className="size-4 text-emerald-600" />
            <span>مكتمل · عرض التفاصيل</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          aria-label={`طباعة الطلب #${order.orderNumber}`}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-4 text-[13px] font-bold transition-all active:scale-95 disabled:opacity-60",
            printError
              ? "border-rose-300 bg-rose-50 text-rose-700"
              : printed
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-admin-ink/20 bg-white text-admin-ink shadow-[0_1px_1px_rgba(17,24,39,0.04)] hover:bg-admin-bg",
          )}
        >
          {printError ? (
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" />
          ) : printed ? (
            <Check aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <Printer aria-hidden="true" className="size-4 shrink-0" />
          )}
          <span>
            {printing ? "جاري…" : printError ? "إعادة الطباعة" : printed ? "طُبع" : "طباعة"}
          </span>
        </button>
      </div>

      {/* Inline Print Error Alert (if failed) */}
      {printFeedback?.status === "error" ? (
        <div role="alert" className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700">
          {printFeedback.message}
        </div>
      ) : null}
    </article>
  )
}

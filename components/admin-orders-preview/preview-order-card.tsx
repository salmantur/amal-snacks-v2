"use client"

import {
  AlertCircle,
  Check,
  ChevronLeft,
  Clock3,
  Printer,
  Store,
  Truck,
} from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { PrintFeedback } from "@/components/order-print-feedback"
import {
  APPLE_TOKENS,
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
        "inline-flex items-center gap-1.5 rounded-full font-semibold",
        size === "sm" ? "px-2.5 py-0.5 text-[12px]" : "px-3 py-1 text-[12.5px]",
      )}
      style={{
        background: meta.tintBg,
        color: meta.textColor,
      }}
    >
      <span
        aria-hidden="true"
        className="size-[6px] rounded-full"
        style={{ background: meta.dotColor }}
      />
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
        "overflow-hidden rounded-[20px] bg-white transition-all",
        isDelivered && "opacity-75",
      )}
      style={{
        border: selected
          ? `1.5px solid ${APPLE_TOKENS.berry}`
          : "1.5px solid transparent",
        boxShadow: selected ? APPLE_TOKENS.cardShadowSelected : APPLE_TOKENS.cardShadow,
      }}
    >
      {/* Tappable Card Body — Pure Whitespace + Typography Hierarchy */}
      <button
        type="button"
        onClick={() => onOpen(order)}
        aria-pressed={selected}
        className="flex w-full min-w-0 flex-col px-5 pb-4 pt-4 text-start transition-colors active:bg-[#F5F5F7]/50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        {/* Row 1: Quiet Status Eyebrow + Time | Order # + Chevron */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <PreviewOrderStatusBadge status={order.status} />
            {schedule ? (
              <span
                className="inline-flex items-center gap-1 text-[12px] font-medium tabular-nums"
                style={{ color: APPLE_TOKENS.muted }}
              >
                <Clock3 aria-hidden="true" className="size-3 shrink-0" />
                <span>{schedule.timePart}</span>
              </span>
            ) : (
              <span className="text-[12px] font-normal" style={{ color: APPLE_TOKENS.mutedLight }}>
                {formatRelativeArabicTime(order.createdAt)}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <span
              dir="ltr"
              className="font-admin-mono text-[13px] font-semibold tabular-nums"
              style={{ color: APPLE_TOKENS.muted }}
            >
              #{order.orderNumber}
            </span>
            <ChevronLeft aria-hidden="true" className="size-4" style={{ color: APPLE_TOKENS.border }} />
          </div>
        </div>

        {/* Row 2: Customer Name (Start) + Price (End) */}
        <div className="mt-2.5 flex w-full items-baseline justify-between gap-3">
          <h2
            className="min-w-0 truncate font-sans text-[17px] font-semibold leading-snug"
            style={{ color: APPLE_TOKENS.ink }}
          >
            {order.customerName}
          </h2>
          <span
            className="shrink-0 text-[17px] font-semibold tabular-nums"
            style={{ color: APPLE_TOKENS.ink }}
          >
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-70" />
          </span>
        </div>

        {/* Row 3: Calm Logistics Line (No competing colored pills) */}
        <p
          className="mt-1 flex items-center gap-1.5 text-[13px] font-normal"
          style={{ color: APPLE_TOKENS.muted }}
        >
          {isPickup ? (
            <>
              <Store aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.8} />
              <span>استلام من المحل</span>
            </>
          ) : (
            <>
              <Truck aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.8} />
              <span className="truncate">
                توصيل{order.customerAddress ? ` · ${order.customerAddress}` : ""}
              </span>
            </>
          )}
        </p>

        {/* Row 4: Single Crisp Hairline + Clean Items Snapshot */}
        <div
          className="mt-3.5 flex w-full flex-col gap-1.5 border-t pt-3"
          style={{ borderColor: APPLE_TOKENS.line }}
        >
          {previewItems.map((item, idx) => {
            const { tray } = parseStructuredSelections(item.selectedIngredients)
            return (
              <div key={idx} className="flex items-baseline justify-between gap-3 text-[14px]">
                <div className="flex min-w-0 items-baseline gap-2">
                  <span
                    dir="ltr"
                    className="shrink-0 font-admin-mono text-[13px] font-semibold tabular-nums"
                    style={{ color: APPLE_TOKENS.muted }}
                  >
                    {item.quantity}×
                  </span>
                  <span className="truncate font-medium" style={{ color: APPLE_TOKENS.ink }}>
                    {item.name}
                  </span>
                </div>
                {tray ? (
                  <span
                    className="shrink-0 text-[12px] font-medium"
                    style={{ color: APPLE_TOKENS.muted }}
                  >
                    {tray.sizeLabel}{tray.pieces ? ` · ${tray.pieces} قطعة` : ""}
                  </span>
                ) : null}
              </div>
            )
          })}

          {remainingItems > 0 ? (
            <p className="text-[12px] font-medium" style={{ color: APPLE_TOKENS.muted }}>
              + {remainingItems} {remainingItems === 1 ? "صنف إضافي" : "أصناف إضافية"}
            </p>
          ) : null}

          {order.notes ? (
            <p
              className="mt-1 truncate text-[12.5px] font-medium"
              style={{ color: APPLE_TOKENS.orange }}
            >
              ملاحظة: {order.notes}
            </p>
          ) : null}
        </div>
      </button>

      {/* Clean Apple Dual-CTA Footer — No Separate Gray Box */}
      <div className="flex items-center gap-2.5 px-5 pb-4 pt-0.5">
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[12px] px-4 text-[14px] font-semibold transition-all hover:opacity-92 active:scale-[0.98]"
            style={{
              background: meta.nextButtonBg,
              color: meta.nextButtonText,
            }}
          >
            {meta.nextActionLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(order)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-[12px] px-4 text-[14px] font-semibold transition-opacity active:scale-[0.98]"
            style={{
              background: APPLE_TOKENS.surfaceSoft,
              color: APPLE_TOKENS.muted,
            }}
          >
            عرض التفاصيل
          </button>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          aria-label={`طباعة الطلب #${order.orderNumber}`}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[12px] px-4 text-[14px] font-semibold transition-all active:scale-95 disabled:opacity-55"
          style={{
            background: printError
              ? APPLE_TOKENS.berrySoft
              : printed
                ? APPLE_TOKENS.greenSoft
                : APPLE_TOKENS.surfaceSoft,
            color: printError
              ? APPLE_TOKENS.berry
              : printed
                ? APPLE_TOKENS.green
                : APPLE_TOKENS.ink,
          }}
        >
          {printError ? (
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" strokeWidth={2} />
          ) : printed ? (
            <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.2} />
          ) : (
            <Printer aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.9} />
          )}
          <span>
            {printing ? "جاري…" : printError ? "إعادة الطباعة" : printed ? "طُبع" : "طباعة"}
          </span>
        </button>
      </div>

      {/* Inline Print Error Notice */}
      {printFeedback?.status === "error" ? (
        <div
          role="alert"
          className="border-t px-5 py-2.5 text-[12.5px] font-medium"
          style={{
            borderColor: APPLE_TOKENS.line,
            background: APPLE_TOKENS.berrySoft,
            color: APPLE_TOKENS.berry,
          }}
        >
          {printFeedback.message}
        </div>
      ) : null}
    </article>
  )
}

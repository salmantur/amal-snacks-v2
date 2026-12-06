"use client"

import { AlertCircle, Check, ChevronLeft, Printer } from "lucide-react"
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

export function PreviewOrderStatusLabel({ status }: { status: Order["status"] }) {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.pending
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold"
      style={{ color: meta.textColor }}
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

  const leadItem = order.items[0]
  const extraItemsCount = Math.max(0, order.items.length - 1)
  const leadTray = leadItem ? parseStructuredSelections(leadItem.selectedIngredients).tray : null
  const areaShort = order.customerAddress?.split("·")[0]?.trim()

  return (
    <article
      aria-label={`الطلب #${order.orderNumber}`}
      className={cn(
        "overflow-hidden rounded-[18px] bg-white transition-all",
        isDelivered && "opacity-70",
      )}
      style={{
        border: selected ? `1.5px solid ${APPLE_TOKENS.ink}` : "1.5px solid transparent",
        boxShadow: selected ? APPLE_TOKENS.cardShadowSelected : APPLE_TOKENS.cardShadow,
      }}
    >
      {/* Tappable Card Body — Scannable in 0.5 Seconds */}
      <button
        type="button"
        onClick={() => onOpen(order)}
        aria-pressed={selected}
        className="flex w-full min-w-0 flex-col px-4 pb-3 pt-3.5 text-start transition-colors active:bg-[#F5F5F7]/50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        {/* Row 1: Quiet Status + Time | #OrderNumber + Chevron */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <PreviewOrderStatusLabel status={order.status} />
            <span aria-hidden="true" className="text-[11px]" style={{ color: APPLE_TOKENS.border }}>
              ·
            </span>
            <span
              className="truncate text-[12px] font-normal tabular-nums"
              style={{ color: APPLE_TOKENS.muted }}
            >
              {schedule ? schedule.timePart : formatRelativeArabicTime(order.createdAt)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <span
              dir="ltr"
              className="font-admin-mono text-[12.5px] font-medium tabular-nums"
              style={{ color: APPLE_TOKENS.mutedLight }}
            >
              #{order.orderNumber}
            </span>
            <ChevronLeft aria-hidden="true" className="size-3.5" style={{ color: APPLE_TOKENS.border }} />
          </div>
        </div>

        {/* Row 2: Customer Name + Price */}
        <div className="mt-1.5 flex w-full items-baseline justify-between gap-3">
          <h2
            className="min-w-0 truncate text-[16px] font-semibold leading-snug"
            style={{ color: APPLE_TOKENS.ink }}
          >
            {order.customerName}
          </h2>
          <span
            className="shrink-0 text-[16px] font-semibold tabular-nums"
            style={{ color: APPLE_TOKENS.ink }}
          >
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-65" />
          </span>
        </div>

        {/* Row 3: Single Calm Summary Line (Fulfillment + Lead Item) */}
        <p
          className="mt-1 truncate text-[13px] font-normal leading-normal"
          style={{ color: APPLE_TOKENS.muted }}
        >
          <span>{isPickup ? "استلام" : areaShort ? `توصيل · ${areaShort}` : "توصيل"}</span>
          {leadItem ? (
            <>
              <span aria-hidden="true" className="mx-1.5 opacity-45">—</span>
              <span style={{ color: APPLE_TOKENS.ink }}>
                {leadItem.quantity}× {leadItem.name}
              </span>
              {leadTray ? ` (${leadTray.sizeLabel})` : ""}
              {extraItemsCount > 0 ? ` +${extraItemsCount}` : ""}
            </>
          ) : null}
        </p>

        {/* Optional Note — Single Quiet Warm Line */}
        {order.notes ? (
          <p
            className="mt-1 truncate text-[12px] font-medium"
            style={{ color: APPLE_TOKENS.orange }}
          >
            ملاحظة: {order.notes}
          </p>
        ) : null}
      </button>

      {/* Whisper-Clean Action Strip */}
      <div
        className="flex items-center justify-between gap-2 border-t px-4 py-2"
        style={{ borderColor: APPLE_TOKENS.line }}
      >
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-[10px] px-3 text-[13.5px] font-semibold transition-opacity active:opacity-75"
            style={{
              background: meta.cardActionBg,
              color: meta.cardActionText,
            }}
          >
            {meta.nextActionLabel}
          </button>
        ) : (
          <span className="text-[12.5px] font-medium" style={{ color: APPLE_TOKENS.mutedLight }}>
            مكتمل
          </span>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          aria-label={`طباعة الطلب #${order.orderNumber}`}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[13.5px] font-medium transition-opacity active:opacity-65 disabled:opacity-50"
          style={{
            background: printError
              ? APPLE_TOKENS.berrySoft
              : printed
                ? APPLE_TOKENS.greenSoft
                : "transparent",
            color: printError
              ? APPLE_TOKENS.berry
              : printed
                ? APPLE_TOKENS.green
                : APPLE_TOKENS.ink,
          }}
        >
          {printError ? (
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.9} />
          ) : printed ? (
            <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.1} />
          ) : (
            <Printer aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
          )}
          <span>
            {printing ? "جاري…" : printError ? "إعادة" : printed ? "طُبع" : "طباعة"}
          </span>
        </button>
      </div>

      {printFeedback?.status === "error" ? (
        <div
          role="alert"
          className="border-t px-4 py-2 text-[12px] font-medium"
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

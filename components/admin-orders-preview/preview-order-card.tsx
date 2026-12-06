"use client"

import { AlertCircle, Check, ChevronLeft, Printer } from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { PrintFeedback } from "@/components/order-print-feedback"
import {
  ORDER_STATUS_META,
  extractCompactScheduleLabel,
  formatRelativeArabicTime,
  getThemedStatusColors,
  parseStructuredSelections,
} from "./types"
import { useAdminVariation } from "./variations"

interface PreviewOrderCardProps {
  order: Order
  selected: boolean
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  onStatusChange: (orderId: string, nextStatus: Order["status"]) => void
  printFeedback?: PrintFeedback
}

export function PreviewOrderStatusLabel({ status }: { status: Order["status"] }) {
  const { theme } = useAdminVariation()
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.pending
  const colors = getThemedStatusColors(status, theme)
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold"
      style={{ color: colors.textColor }}
    >
      <span
        aria-hidden="true"
        className="size-[6px] rounded-full"
        style={{ background: colors.dotColor }}
      />
      {meta.label}
    </span>
  )
}

/**
 * Variation 1 (Apple Minimal), Variation 3 (Amal Warm Editorial), Variation 4 (Apple Pro Dark)
 */
export function PreviewOrderCard({
  order,
  selected,
  onOpen,
  onPrint,
  onStatusChange,
  printFeedback,
}: PreviewOrderCardProps) {
  const { theme } = useAdminVariation()
  const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
  const colors = getThemedStatusColors(order.status, theme)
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
      className={cn("overflow-hidden transition-all", isDelivered && "opacity-70")}
      style={{
        background: theme.surface,
        borderRadius: theme.cardRadius,
        border: selected
          ? `1.5px solid ${theme.id === "warm" ? theme.accent : theme.ink}`
          : `1px solid ${theme.cardBorder}`,
        boxShadow: selected ? theme.cardShadowSelected : theme.cardShadow,
      }}
    >
      {/* Tappable Card Body */}
      <button
        type="button"
        onClick={() => onOpen(order)}
        aria-pressed={selected}
        className="flex w-full min-w-0 flex-col px-4 pb-3 pt-3.5 text-start transition-opacity active:opacity-80 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        {/* Row 1: Quiet Status + Time | #OrderNumber + Chevron */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <PreviewOrderStatusLabel status={order.status} />
            <span aria-hidden="true" className="text-[11px]" style={{ color: theme.border }}>
              ·
            </span>
            <span
              className="truncate text-[12px] font-normal tabular-nums"
              style={{ color: theme.muted }}
            >
              {schedule ? schedule.timePart : formatRelativeArabicTime(order.createdAt)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <span
              dir="ltr"
              className="font-admin-mono text-[12.5px] font-medium tabular-nums"
              style={{ color: theme.mutedLight }}
            >
              #{order.orderNumber}
            </span>
            <ChevronLeft aria-hidden="true" className="size-3.5" style={{ color: theme.border }} />
          </div>
        </div>

        {/* Row 2: Customer Name + Price */}
        <div className="mt-1.5 flex w-full items-baseline justify-between gap-3">
          <h2
            className="min-w-0 truncate text-[16px] font-semibold leading-snug"
            style={{
              color: theme.ink,
              fontFamily: theme.id === "warm" ? theme.headingFont : undefined,
            }}
          >
            {order.customerName}
          </h2>
          <span
            className="shrink-0 text-[16px] font-semibold tabular-nums"
            style={{ color: theme.ink }}
          >
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-65" />
          </span>
        </div>

        {/* Row 3: Single Calm Summary Line */}
        <p
          className="mt-1 truncate text-[13px] font-normal leading-normal"
          style={{ color: theme.muted }}
        >
          <span>{isPickup ? "استلام" : areaShort ? `توصيل · ${areaShort}` : "توصيل"}</span>
          {leadItem ? (
            <>
              <span aria-hidden="true" className="mx-1.5 opacity-45">—</span>
              <span style={{ color: theme.ink }}>
                {leadItem.quantity}× {leadItem.name}
              </span>
              {leadTray ? ` (${leadTray.sizeLabel})` : ""}
              {extraItemsCount > 0 ? ` +${extraItemsCount}` : ""}
            </>
          ) : null}
        </p>

        {/* Optional Note */}
        {order.notes ? (
          <p
            className="mt-1 truncate text-[12px] font-medium"
            style={{ color: theme.orange }}
          >
            ملاحظة: {order.notes}
          </p>
        ) : null}
      </button>

      {/* Whisper-Clean Action Strip */}
      <div
        className="flex items-center justify-between gap-2 border-t px-4 py-2"
        style={{ borderColor: theme.line }}
      >
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className={cn(
              "inline-flex min-h-[40px] flex-1 items-center justify-center px-3 text-[13.5px] font-semibold transition-opacity active:opacity-75",
              theme.id === "warm" ? "rounded-full" : "rounded-[10px]",
            )}
            style={{
              background: colors.cardActionBg,
              color: colors.cardActionText,
            }}
          >
            {meta.nextActionLabel}
          </button>
        ) : (
          <span className="text-[12.5px] font-medium" style={{ color: theme.mutedLight }}>
            مكتمل
          </span>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          aria-label={`طباعة الطلب #${order.orderNumber}`}
          className={cn(
            "inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 px-3.5 text-[13.5px] font-medium transition-opacity active:opacity-65 disabled:opacity-50",
            theme.id === "warm" ? "rounded-full" : "rounded-[10px]",
          )}
          style={{
            background: printError
              ? theme.accentSoft
              : printed
                ? theme.greenSoft
                : "transparent",
            color: printError
              ? theme.accent
              : printed
                ? theme.green
                : theme.ink,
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
            borderColor: theme.line,
            background: theme.accentSoft,
            color: theme.accent,
          }}
        >
          {printFeedback.message}
        </div>
      ) : null}
    </article>
  )
}

/**
 * Variation 2 (iOS Grouped Inset List) — Apple Mail / Wallet high-density minimal row
 * Shows 5–6 orders per iPhone screen with 1-tap open, 1-tap next status, and 1-tap Print.
 */
export function PreviewOrderInsetRow({
  order,
  selected,
  onOpen,
  onPrint,
  onStatusChange,
  printFeedback,
}: PreviewOrderCardProps) {
  const { theme } = useAdminVariation()
  const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
  const colors = getThemedStatusColors(order.status, theme)
  const isPickup = order.orderType === "pickup"
  const isDelivered = order.status === "delivered"
  const schedule = extractCompactScheduleLabel(order.scheduledTime)
  const printing = printFeedback?.status === "printing"
  const printed = printFeedback?.status === "sent"
  const printError = printFeedback?.status === "error"

  const leadItem = order.items[0]
  const extraItemsCount = Math.max(0, order.items.length - 1)
  const areaShort = order.customerAddress?.split("·")[0]?.trim()

  return (
    <article
      aria-label={`الطلب #${order.orderNumber}`}
      className={cn("transition-colors", isDelivered && "opacity-65")}
      style={{
        background: selected ? theme.accentSoft : theme.surface,
      }}
    >
      <div className="flex items-stretch">
        {/* Tappable Primary Row Area */}
        <button
          type="button"
          onClick={() => onOpen(order)}
          aria-pressed={selected}
          className="flex min-w-0 flex-1 flex-col justify-center gap-0.5 pe-2 ps-4 py-3 text-start transition-opacity active:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          {/* Top line: Status dot + Customer Name + Time */}
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full"
              style={{ background: colors.dotColor }}
            />
            <span
              className="min-w-0 truncate text-[15px] font-semibold leading-snug"
              style={{ color: theme.ink }}
            >
              {order.customerName}
            </span>
            <span
              dir="ltr"
              className="shrink-0 font-admin-mono text-[11.5px] tabular-nums"
              style={{ color: theme.mutedLight }}
            >
              #{order.orderNumber}
            </span>
          </div>

          {/* Second line: Item summary + logistics */}
          <p className="truncate ps-4 text-[12.5px]" style={{ color: theme.muted }}>
            {leadItem ? `${leadItem.quantity}× ${leadItem.name}` : ""}
            {extraItemsCount > 0 ? ` +${extraItemsCount}` : ""}
            {" · "}
            {isPickup ? "استلام" : areaShort || "توصيل"}
            {schedule ? ` · ${schedule.timePart}` : ""}
          </p>

          {/* Third line: Price + Note indicator (compact) */}
          <div className="mt-0.5 flex items-center gap-2.5 ps-4 text-[12px]">
            <span className="font-semibold tabular-nums" style={{ color: theme.ink }}>
              <PriceWithRiyalLogo value={order.total} iconClassName="opacity-65" />
            </span>
            <span style={{ color: colors.textColor }} className="font-medium">
              {meta.label}
            </span>
            {order.notes ? (
              <span className="truncate font-medium" style={{ color: theme.orange }}>
                · {order.notes}
              </span>
            ) : null}
          </div>
        </button>

        {/* Compact Trailing Actions (Status + Print) */}
        <div className="flex shrink-0 items-center gap-1.5 pe-3 ps-1">
          {meta.nextStatus && meta.nextActionLabel ? (
            <button
              type="button"
              onClick={() => onStatusChange(order.id, meta.nextStatus!)}
              className="inline-flex min-h-[36px] items-center justify-center rounded-full px-3 text-[12px] font-semibold transition-opacity active:opacity-70"
              style={{
                background: colors.cardActionBg,
                color: colors.cardActionText,
              }}
            >
              {meta.nextActionLabel}
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onPrint(order)}
            disabled={printing}
            aria-label={`طباعة الطلب #${order.orderNumber}`}
            className="grid size-10 place-items-center rounded-full transition-opacity active:opacity-65 disabled:opacity-50"
            style={{
              background: printError
                ? theme.accentSoft
                : printed
                  ? theme.greenSoft
                  : theme.surfaceSoft,
              color: printError
                ? theme.accent
                : printed
                  ? theme.green
                  : theme.ink,
            }}
          >
            {printError ? (
              <AlertCircle aria-hidden="true" className="size-4" strokeWidth={1.9} />
            ) : printed ? (
              <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
            ) : (
              <Printer aria-hidden="true" className="size-4" strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>

      {printFeedback?.status === "error" ? (
        <div
          role="alert"
          className="px-4 pb-2.5 text-[12px] font-medium"
          style={{ color: theme.accent }}
        >
          {printFeedback.message}
        </div>
      ) : null}
    </article>
  )
}

"use client"

import { AlertCircle, Calendar, Check, ChevronLeft, Clock3, Printer } from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { getOrderDayAndTime, parseStructuredSelections } from "./types"
import { useAdminVariation } from "./variations"

interface PreviewOrderCardProps {
  order: Order
  selected: boolean
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  printFeedback?: PrintFeedback
}

/**
 * Variation 1 (Apple Minimal), Variation 3 (Amal Warm Editorial), Variation 4 (Apple Pro Dark)
 * Pure focus on order time, day, customer, items, and 1-tap Print — zero status clutter.
 */
export function PreviewOrderCard({
  order,
  selected,
  onOpen,
  onPrint,
  printFeedback,
}: PreviewOrderCardProps) {
  const { theme } = useAdminVariation()
  const isPickup = order.orderType === "pickup"
  const { dayLabel, timeLabel } = getOrderDayAndTime(order.scheduledTime, order.createdAt)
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
      className="overflow-hidden transition-all"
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
        {/* Row 1: Order Time & Day | #OrderNumber + Chevron */}
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums"
              style={{ color: theme.id === "warm" ? theme.accent : theme.ink }}
            >
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0 opacity-75" strokeWidth={1.9} />
              <span>{timeLabel}</span>
            </span>
            <span aria-hidden="true" className="text-[11px]" style={{ color: theme.border }}>
              ·
            </span>
            <span
              className="inline-flex min-w-0 items-center gap-1 truncate text-[12.5px] font-normal"
              style={{ color: theme.muted }}
            >
              <Calendar aria-hidden="true" className="size-3 shrink-0 opacity-70" strokeWidth={1.8} />
              <span className="truncate">{dayLabel}</span>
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

        {/* Row 2: Customer Name + Total */}
        <div className="mt-2 flex w-full items-baseline justify-between gap-3">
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

        {/* Row 3: Single Calm Summary Line (Fulfillment + Lead Item) */}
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

        {/* Optional Kitchen Note */}
        {order.notes ? (
          <p
            className="mt-1 truncate text-[12px] font-medium"
            style={{ color: theme.orange }}
          >
            ملاحظة: {order.notes}
          </p>
        ) : null}
      </button>

      {/* Whisper-Clean Footer: Open Details + Print */}
      <div
        className="flex items-center justify-between gap-2 border-t px-4 py-2"
        style={{ borderColor: theme.line }}
      >
        <button
          type="button"
          onClick={() => onOpen(order)}
          className="inline-flex min-h-[38px] items-center text-[13px] font-medium transition-opacity active:opacity-60"
          style={{ color: theme.muted }}
        >
          عرض التفاصيل
        </button>

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          aria-label={`طباعة الطلب #${order.orderNumber}`}
          className={cn(
            "inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 px-3.5 text-[13.5px] font-semibold transition-opacity active:opacity-65 disabled:opacity-50",
            theme.id === "warm" ? "rounded-full" : "rounded-[10px]",
          )}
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
 * Variation 2 (iOS Grouped Inset List) — Apple Calendar / Wallet high-density minimal row
 * Spotlights order time & day with 1-tap open and 1-tap Print.
 */
export function PreviewOrderInsetRow({
  order,
  selected,
  onOpen,
  onPrint,
  printFeedback,
}: PreviewOrderCardProps) {
  const { theme } = useAdminVariation()
  const isPickup = order.orderType === "pickup"
  const { dayLabel, timeLabel } = getOrderDayAndTime(order.scheduledTime, order.createdAt)
  const printing = printFeedback?.status === "printing"
  const printed = printFeedback?.status === "sent"
  const printError = printFeedback?.status === "error"

  const leadItem = order.items[0]
  const extraItemsCount = Math.max(0, order.items.length - 1)
  const areaShort = order.customerAddress?.split("·")[0]?.trim()

  return (
    <article
      aria-label={`الطلب #${order.orderNumber}`}
      className="transition-colors"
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
          {/* Line 1: Time + Day + #Order */}
          <div className="flex items-center gap-2 text-[12px]">
            <span className="font-semibold tabular-nums" style={{ color: theme.accent }}>
              {timeLabel}
            </span>
            <span aria-hidden="true" style={{ color: theme.border }}>·</span>
            <span className="truncate" style={{ color: theme.muted }}>
              {dayLabel}
            </span>
            <span
              dir="ltr"
              className="ms-auto shrink-0 font-admin-mono text-[11.5px] tabular-nums"
              style={{ color: theme.mutedLight }}
            >
              #{order.orderNumber}
            </span>
          </div>

          {/* Line 2: Customer Name + Price */}
          <div className="mt-0.5 flex items-baseline justify-between gap-2">
            <span
              className="min-w-0 truncate text-[15px] font-semibold leading-snug"
              style={{ color: theme.ink }}
            >
              {order.customerName}
            </span>
            <span className="shrink-0 text-[14.5px] font-semibold tabular-nums" style={{ color: theme.ink }}>
              <PriceWithRiyalLogo value={order.total} iconClassName="opacity-65" />
            </span>
          </div>

          {/* Line 3: Item summary + logistics + optional note */}
          <p className="truncate text-[12.5px]" style={{ color: theme.muted }}>
            {leadItem ? `${leadItem.quantity}× ${leadItem.name}` : ""}
            {extraItemsCount > 0 ? ` +${extraItemsCount}` : ""}
            {" · "}
            {isPickup ? "استلام" : areaShort || "توصيل"}
            {order.notes ? ` · ${order.notes}` : ""}
          </p>
        </button>

        {/* Compact 1-Tap Print Action */}
        <div className="flex shrink-0 items-center pe-3 ps-1">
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

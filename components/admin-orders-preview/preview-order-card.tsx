"use client"

import { AlertCircle, Check, Download, Printer } from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { PrintFeedback } from "@/components/order-print-feedback"
import {
  formatRelativeArabicTime,
  formatSaudiPhone,
  getOrderDayAndTime,
  parseStructuredSelections,
} from "./types"
import { useAdminVariation } from "./variations"

interface PreviewOrderCardProps {
  order: Order
  selected: boolean
  onOpen: (order: Order) => void
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  printFeedback?: PrintFeedback
}

/**
 * Self-contained Apple Minimal Order Receipt Card:
 * Everything staff need is scannable directly on the card (#number, relative time,
 * delivery/pickup, customer + phone, location, scheduled day & time, full items list,
 * total, Print & Invoice) with zero status clutter. Tap card body for full sheet details.
 */
export function PreviewOrderCard({
  order,
  selected,
  onOpen,
  onPrint,
  onInvoice,
  printFeedback,
}: PreviewOrderCardProps) {
  const { theme } = useAdminVariation()
  const isCompact = theme.density === "compact"
  const isPickup = order.orderType === "pickup"
  const { fullLabel, isScheduled } = getOrderDayAndTime(order.scheduledTime, order.createdAt)
  const printing = printFeedback?.status === "printing"
  const printed = printFeedback?.status === "sent"
  const printError = printFeedback?.status === "error"
  const formattedPhone = order.customerPhone ? formatSaudiPhone(order.customerPhone) : ""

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
      {/* Tappable Receipt Body — Opens Full Detail Sheet */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(order)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            onOpen(order)
          }
        }}
        aria-pressed={selected}
        className={cn(
          "w-full cursor-pointer text-start transition-opacity active:opacity-85 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2",
          isCompact ? "px-4 pb-3 pt-3" : "px-5 pb-3.5 pt-4",
        )}
      >
        {/* Top Row: #Order + Relative Time (Start) | Pickup / Delivery Text (End) */}
        <div
          className={cn(
            "flex items-center justify-between gap-3 border-b",
            isCompact ? "pb-2.5" : "pb-3",
          )}
          style={{ borderColor: theme.line }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              dir="ltr"
              className={cn(
                "font-admin-mono font-bold tabular-nums",
                isCompact ? "text-[14.5px]" : "text-[15.5px]",
              )}
              style={{ color: theme.ink }}
            >
              #{order.orderNumber}
            </span>
            <span
              className="truncate text-[12px] font-normal"
              style={{ color: theme.mutedLight }}
            >
              {formatRelativeArabicTime(order.createdAt)}
            </span>
          </div>

          <span
            className="shrink-0 text-[13.5px] font-semibold"
            style={{ color: isPickup ? theme.pickup : theme.delivery }}
          >
            {isPickup ? "استلام" : "توصيل"}
          </span>
        </div>

        {/* Customer + Phone + Address + Scheduled Day & Time */}
        <div
          className={cn(
            "border-b",
            isCompact ? "space-y-1 py-2.5" : "space-y-1.5 py-3.5",
          )}
          style={{ borderColor: theme.line }}
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2
              className={cn(
                "min-w-0 truncate font-semibold leading-snug",
                isCompact ? "text-[15.5px]" : "text-[17px]",
              )}
              style={{
                color: theme.ink,
                fontFamily: theme.id === "warm" ? theme.headingFont : undefined,
              }}
            >
              {order.customerName}
            </h2>

            {formattedPhone ? (
              <a
                href={`tel:${order.customerPhone}`}
                onClick={(event) => event.stopPropagation()}
                dir="ltr"
                className="shrink-0 font-admin-mono text-[13px] font-normal tabular-nums transition-opacity hover:opacity-75"
                style={{ color: theme.muted }}
              >
                {formattedPhone}
              </a>
            ) : null}
          </div>

          <p className="text-[13.5px] font-normal" style={{ color: theme.muted }}>
            {isPickup ? "استلام من المحل" : order.customerAddress || "—"}
          </p>

          <p
            className={cn(
              "tabular-nums",
              isCompact ? "text-[13px]" : "text-[13.5px]",
            )}
            style={{ color: theme.muted }}
          >
            <span>
              {isScheduled
                ? isPickup
                  ? "موعد الاستلام: "
                  : "موعد التوصيل: "
                : "وقت الطلب: "}
            </span>
            <span className="font-medium" style={{ color: theme.ink }}>
              {fullLabel}
            </span>
          </p>

          {order.notes ? (
            <p className="pt-0.5 text-[12.5px] font-medium" style={{ color: theme.orange }}>
              ملاحظة: {order.notes}
            </p>
          ) : null}
        </div>

        {/* Full Items List — Arabic Name (Start) | Quantity (End) */}
        <div className={cn(isCompact ? "space-y-1.5 py-2.5" : "space-y-2 py-3.5")}>
          {order.items.map((item, idx) => {
            const { tray } = parseStructuredSelections(item.selectedIngredients)
            return (
              <div key={idx} className="flex items-baseline justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "font-medium leading-snug",
                      isCompact ? "text-[14.5px]" : "text-[15.5px]",
                    )}
                    style={{ color: theme.ink }}
                  >
                    {item.name}
                  </p>
                  {tray ? (
                    <p className="mt-0.5 text-[12px]" style={{ color: theme.muted }}>
                      {tray.sizeLabel}
                      {tray.pieces ? ` · ${tray.pieces} قطعة` : ""}
                      {" · اضغط لعرض الأصناف"}
                    </p>
                  ) : null}
                </div>
                <span
                  dir="ltr"
                  className={cn(
                    "shrink-0 font-admin-mono font-medium tabular-nums",
                    isCompact ? "text-[13px]" : "text-[14px]",
                  )}
                  style={{ color: theme.muted }}
                >
                  {item.quantity}x
                </span>
              </div>
            )
          })}
        </div>

        {/* Total Row */}
        <div
          className={cn(
            "flex items-baseline justify-between border-t",
            isCompact ? "pt-2.5" : "pt-3",
          )}
          style={{ borderColor: theme.line }}
        >
          <span className="text-[13.5px] font-normal" style={{ color: theme.muted }}>
            الإجمالي
          </span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              isCompact ? "text-[16px]" : "text-[17.5px]",
            )}
            style={{ color: theme.ink }}
          >
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-70" />
          </span>
        </div>
      </div>

      {/* Dual Action Buttons: Print + Invoice */}
      <div
        className={cn(
          "grid grid-cols-2 gap-2.5",
          isCompact ? "px-4 pb-3.5 pt-0.5" : "px-5 pb-4 pt-1",
        )}
      >
        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          aria-label={`طباعة الطلب #${order.orderNumber}`}
          className={cn(
            "inline-flex items-center justify-center gap-2 font-semibold transition-all active:scale-[0.98] disabled:opacity-50",
            isCompact ? "min-h-[42px] rounded-[12px] text-[13.5px]" : "min-h-[46px] rounded-[14px] text-[14.5px]",
          )}
          style={{
            background: printError
              ? theme.accentSoft
              : printed
                ? theme.greenSoft
                : theme.id === "warm"
                  ? theme.accentSoft
                  : theme.surfaceSoft,
            color: printError
              ? theme.accent
              : printed
                ? theme.green
                : theme.id === "warm"
                  ? theme.accent
                  : theme.ink,
          }}
        >
          {printError ? (
            <AlertCircle aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.9} />
          ) : printed ? (
            <Check aria-hidden="true" className="size-4 shrink-0" strokeWidth={2.1} />
          ) : (
            <Printer aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.8} />
          )}
          <span>
            {printing ? "جاري…" : printError ? "إعادة" : printed ? "طُبع" : "طباعة"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onInvoice(order)}
          aria-label={`فاتورة الطلب #${order.orderNumber}`}
          className={cn(
            "inline-flex items-center justify-center gap-2 font-medium transition-all active:scale-[0.98]",
            isCompact ? "min-h-[42px] rounded-[12px] text-[13.5px]" : "min-h-[46px] rounded-[14px] text-[14.5px]",
          )}
          style={{
            background: "transparent",
            color: theme.ink,
            border: `1px solid ${theme.line}`,
          }}
        >
          <Download aria-hidden="true" className="size-4 shrink-0 opacity-75" strokeWidth={1.8} />
          <span>الفاتورة</span>
        </button>
      </div>

      {printFeedback?.status === "error" ? (
        <div
          role="alert"
          className="border-t px-5 py-2.5 text-[12px] font-medium"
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

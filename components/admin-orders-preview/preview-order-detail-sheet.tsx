"use client"

import { useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Calendar, Check, Clock3, Copy, Download, Phone, Printer, X } from "lucide-react"
import type { Order } from "@/lib/data"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { OrderPrintFeedback, type PrintFeedback } from "@/components/order-print-feedback"
import { APPLE_FONT, getOrderDayAndTime, parseStructuredSelections } from "./types"
import { useAdminVariation } from "./variations"

interface PreviewOrderDetailSheetProps {
  order: Order | null
  inline: boolean
  onClose: () => void
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  printFeedback?: PrintFeedback
}

export function PreviewOrderDetailSheet({
  order,
  inline,
  onClose,
  onPrint,
  onInvoice,
  printFeedback,
}: PreviewOrderDetailSheetProps) {
  const { theme } = useAdminVariation()
  const [copiedPhone, setCopiedPhone] = useState(false)

  if (!order) return null

  const isPickup = order.orderType === "pickup"
  const { dayLabel, timeLabel, isScheduled } = getOrderDayAndTime(order.scheduledTime, order.createdAt)
  const printing = printFeedback?.status === "printing"
  const printed = printFeedback?.status === "sent"
  const hasPhone = Boolean(order.customerPhone?.trim())

  const handleCopyPhone = async () => {
    if (!hasPhone) return
    try {
      await navigator.clipboard.writeText(order.customerPhone)
      setCopiedPhone(true)
      window.setTimeout(() => setCopiedPhone(false), 1800)
    } catch {
      // Ignore clipboard denials in non-HTTPS contexts
    }
  }

  const headerContent = (
    <div
      className="shrink-0 border-b px-5 pb-3.5 pt-2.5"
      style={{
        background: theme.surface,
        borderColor: theme.line,
      }}
    >
      {!inline ? (
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-[4px] w-9 rounded-full"
          style={{ background: theme.border }}
        />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5">
            <span
              dir="ltr"
              className="font-admin-mono text-[20px] font-bold leading-none tabular-nums"
              style={{ color: theme.ink }}
            >
              #{order.orderNumber}
            </span>
            <span
              className="text-[13.5px] font-semibold tabular-nums"
              style={{ color: theme.id === "warm" ? theme.accent : theme.ink }}
            >
              {timeLabel}
            </span>
          </div>
          <p className="mt-1 text-[12px]" style={{ color: theme.muted }}>
            {dayLabel}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق تفاصيل الطلب"
          className="grid size-8 shrink-0 place-items-center rounded-full transition-opacity active:opacity-55"
          style={{ background: theme.surfaceSoft, color: theme.muted }}
        >
          <X aria-hidden="true" className="size-4" strokeWidth={2} />
        </button>
      </div>
    </div>
  )

  const bodyContent = (
    <div
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4"
      style={{ background: theme.surface }}
    >
      {/* 1. Prominent Day & Time Summary */}
      <section
        aria-label="وقت ويوم الطلب"
        className="grid grid-cols-2 gap-2.5"
      >
        <div
          className="rounded-[14px] px-3.5 py-3"
          style={{ background: theme.surfaceSoft }}
        >
          <p className="flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: theme.muted }}>
            <Calendar aria-hidden="true" className="size-3.5" />
            <span>اليوم</span>
          </p>
          <p className="mt-1 text-[14px] font-semibold" style={{ color: theme.ink }}>
            {dayLabel}
          </p>
        </div>

        <div
          className="rounded-[14px] px-3.5 py-3"
          style={{ background: theme.surfaceSoft }}
        >
          <p className="flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: theme.muted }}>
            <Clock3 aria-hidden="true" className="size-3.5" />
            <span>{isScheduled ? "وقت الطلب" : "وقت الاستقبال"}</span>
          </p>
          <p className="mt-1 text-[14px] font-semibold tabular-nums" style={{ color: theme.ink }}>
            {timeLabel}
          </p>
        </div>
      </section>

      {/* 2. Kitchen Note (if present) */}
      {order.notes ? (
        <div
          className="rounded-[14px] px-4 py-3"
          style={{ background: theme.orangeSoft }}
        >
          <p className="text-[11px] font-semibold" style={{ color: theme.orange }}>
            ملاحظة المطبخ
          </p>
          <p className="mt-0.5 text-[14px] font-medium leading-snug" style={{ color: theme.ink }}>
            {order.notes}
          </p>
        </div>
      ) : null}

      {/* 3. Grouped Customer & Delivery Block */}
      <section
        aria-label="بيانات العميل والتسليم"
        className="divide-y rounded-[16px] px-4"
        style={{
          background: theme.surfaceSoft,
          borderColor: theme.line,
        }}
      >
        <div className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p
              className="text-[15.5px] font-semibold"
              style={{
                color: theme.ink,
                fontFamily: theme.id === "warm" ? theme.headingFont : undefined,
              }}
            >
              {order.customerName}
            </p>
            {hasPhone ? (
              <p
                dir="ltr"
                className="mt-0.5 text-end font-admin-mono text-[12px] tabular-nums"
                style={{ color: theme.muted }}
              >
                {order.customerPhone}
              </p>
            ) : null}
          </div>

          {hasPhone ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <a
                href={`tel:${order.customerPhone}`}
                aria-label={`اتصال بـ ${order.customerName}`}
                className="grid size-9 place-items-center rounded-full transition-opacity active:opacity-60"
                style={{
                  background: theme.surface,
                  color: theme.ink,
                  boxShadow: theme.cardShadow,
                }}
              >
                <Phone aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                aria-label="نسخ رقم الجوال"
                className="grid size-9 place-items-center rounded-full transition-opacity active:opacity-60"
                style={{
                  background: theme.surface,
                  color: theme.muted,
                  boxShadow: theme.cardShadow,
                }}
              >
                {copiedPhone ? (
                  <Check aria-hidden="true" className="size-4" style={{ color: theme.green }} />
                ) : (
                  <Copy aria-hidden="true" className="size-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
          <span style={{ color: theme.muted }}>{isPickup ? "استلام من المحل" : "توصيل"}</span>
          <span className="truncate font-medium" style={{ color: theme.ink }}>
            {isPickup ? "فرع أمل سناك" : order.customerAddress || "—"}
          </span>
        </div>
      </section>

      {/* 4. Clean Hairline Receipt Items */}
      <section aria-label="أصناف الطلب">
        <div className="divide-y" style={{ borderColor: theme.line }}>
          {order.items.map((item, index) => {
            const { tray, options } = parseStructuredSelections(item.selectedIngredients)
            return (
              <div key={index} className="py-3 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 text-start">
                    <div className="flex items-baseline gap-2">
                      <span
                        dir="ltr"
                        className="shrink-0 font-admin-mono text-[13px] font-semibold tabular-nums"
                        style={{ color: theme.muted }}
                      >
                        {item.quantity}×
                      </span>
                      <p className="text-[15px] font-semibold leading-snug" style={{ color: theme.ink }}>
                        {item.name}
                      </p>
                    </div>
                    {item.nameEn ? (
                      <p
                        dir="ltr"
                        className="mt-0.5 text-end text-[12px]"
                        style={{ color: theme.mutedLight }}
                      >
                        {item.nameEn}
                      </p>
                    ) : null}
                  </div>

                  {item.price > 0 ? (
                    <span
                      className="shrink-0 text-[15px] font-medium tabular-nums"
                      style={{ color: theme.ink }}
                    >
                      <PriceWithRiyalLogo value={item.price * item.quantity} iconClassName="opacity-65" />
                    </span>
                  ) : null}
                </div>

                {tray ? (
                  <div
                    className="mt-2.5 rounded-[12px] px-3.5 py-2.5"
                    style={{ background: theme.surfaceSoft }}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[12px]">
                      <span className="font-semibold" style={{ color: theme.ink }}>
                        حجم الصينية: {tray.sizeLabel}
                        {tray.pieces ? ` (${tray.pieces} قطعة)` : ""}
                      </span>
                      {tray.perItem ? (
                        <span className="font-admin-mono text-[11px] tabular-nums" style={{ color: theme.muted }}>
                          {tray.perItem} / صنف
                        </span>
                      ) : null}
                    </div>
                    <ul className="divide-y text-[12.5px]" style={{ borderColor: theme.line }}>
                      {tray.items.map((snack, sIdx) => (
                        <li key={sIdx} className="flex items-center justify-between gap-2 py-1.5 first:pt-1 last:pb-0">
                          <span style={{ color: theme.ink }}>
                            {tray.perItem ? `${tray.perItem}× ` : ""}
                            {snack.ar}
                          </span>
                          {snack.en ? (
                            <span dir="ltr" className="truncate text-[11.5px]" style={{ color: theme.mutedLight }}>
                              {snack.en}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {options.length > 0 ? (
                  <p className="mt-1 text-[12px] leading-relaxed" style={{ color: theme.muted }}>
                    {options.map((opt) => (opt.en ? `${opt.ar} (${opt.en})` : opt.ar)).join(" · ")}
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>

        {/* Hairline Total */}
        <div
          className="mt-1 flex items-baseline justify-between border-t pt-3.5"
          style={{ borderColor: theme.line }}
        >
          <span className="text-[14px] font-medium" style={{ color: theme.muted }}>
            الإجمالي
          </span>
          <span className="text-[20px] font-bold tabular-nums" style={{ color: theme.ink }}>
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-70" />
          </span>
        </div>
      </section>

      <OrderPrintFeedback feedback={printFeedback} />
    </div>
  )

  /* Clean Apple Sticky Dual-CTA Footer: Primary Print + Secondary Invoice */
  const stickyFooter = (
    <div
      className="shrink-0 border-t px-5 pt-3 backdrop-blur-xl"
      style={{
        background: theme.surface,
        borderColor: theme.line,
        paddingBottom: inline ? "1rem" : "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 text-[15px] font-semibold transition-opacity active:opacity-80 disabled:opacity-50"
          style={{
            background: printed
              ? theme.green
              : theme.id === "warm"
                ? theme.accent
                : theme.isDark
                  ? "#F5F5F7"
                  : theme.ink,
            color:
              printed
                ? theme.isDark
                  ? "#000000"
                  : "#FFFFFF"
                : theme.id === "warm"
                  ? "#FFFFFF"
                  : theme.isDark
                    ? "#000000"
                    : "#FFFFFF",
          }}
        >
          {printed ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
          ) : (
            <Printer aria-hidden="true" className="size-4" strokeWidth={1.9} />
          )}
          <span>{printing ? "جاري الطباعة…" : printed ? "تمت الطباعة" : "طباعة"}</span>
        </button>

        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-[14px] px-4 text-[14.5px] font-semibold transition-opacity active:opacity-70"
          style={{
            background: theme.surfaceSoft,
            color: theme.ink,
          }}
        >
          <Download aria-hidden="true" className="size-4" strokeWidth={1.8} />
          <span>الفاتورة</span>
        </button>
      </div>
    </div>
  )

  if (inline) {
    return (
      <aside
        aria-label={`تفاصيل الطلب #${order.orderNumber}`}
        className="sticky top-[10rem] flex max-h-[calc(100dvh-11rem)] min-w-0 flex-col overflow-hidden"
        style={{
          background: theme.surface,
          borderRadius: theme.cardRadius,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        {headerContent}
        {bodyContent}
        {stickyFooter}
      </aside>
    )
  }

  return (
    <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          dir="rtl"
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] shadow-2xl focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
          style={{
            background: theme.surface,
            color: theme.ink,
            fontFamily: APPLE_FONT,
          }}
        >
          <DialogPrimitive.Title className="sr-only">
            تفاصيل الطلب #{order.orderNumber}
          </DialogPrimitive.Title>
          {headerContent}
          {bodyContent}
          {stickyFooter}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

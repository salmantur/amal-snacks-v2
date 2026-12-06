"use client"

import { useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import {
  Check,
  Clock3,
  Copy,
  Download,
  MapPin,
  Phone,
  Printer,
  RotateCcw,
  Store,
  Truck,
  X,
} from "lucide-react"
import type { Order } from "@/lib/data"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { OrderPrintFeedback, type PrintFeedback } from "@/components/order-print-feedback"
import { PreviewOrderStatusBadge } from "./preview-order-card"
import {
  APPLE_FONT,
  APPLE_TOKENS,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
  formatRelativeArabicTime,
  parseStructuredSelections,
} from "./types"

interface PreviewOrderDetailSheetProps {
  order: Order | null
  inline: boolean
  onClose: () => void
  onPrint: (order: Order) => void
  onInvoice: (order: Order) => void
  onStatusChange: (orderId: string, nextStatus: Order["status"]) => void
  undoState?: { previousStatus: Order["status"]; nextStatus: Order["status"] } | null
  onUndoStatus?: () => void
  printFeedback?: PrintFeedback
}

export function PreviewOrderDetailSheet({
  order,
  inline,
  onClose,
  onPrint,
  onInvoice,
  onStatusChange,
  undoState,
  onUndoStatus,
  printFeedback,
}: PreviewOrderDetailSheetProps) {
  const [copiedPhone, setCopiedPhone] = useState(false)

  if (!order) return null

  const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
  const isPickup = order.orderType === "pickup"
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
      // Ignore clipboard permission denials in non-HTTPS contexts
    }
  }

  const headerContent = (
    <div
      className="shrink-0 border-b bg-white px-5 pb-4 pt-3"
      style={{ borderColor: APPLE_TOKENS.line }}
    >
      {!inline ? (
        <div
          aria-hidden="true"
          className="mx-auto mb-3.5 h-[5px] w-9 rounded-full"
          style={{ background: APPLE_TOKENS.border }}
        />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            dir="ltr"
            className="font-admin-mono text-[22px] font-bold leading-none tabular-nums"
            style={{ color: APPLE_TOKENS.ink }}
          >
            #{order.orderNumber}
          </span>
          <PreviewOrderStatusBadge status={order.status} size="md" />
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[12px] font-normal" style={{ color: APPLE_TOKENS.muted }}>
            {formatRelativeArabicTime(order.createdAt)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل الطلب"
            className="grid size-9 place-items-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-opacity active:opacity-60"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  )

  const bodyContent = (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto bg-white px-5 py-5">
      {/* 1. Native iOS Segmented Status Control */}
      <section aria-label="حالة الطلب">
        <h3
          className="mb-2.5 text-[12px] font-semibold"
          style={{ color: APPLE_TOKENS.muted }}
        >
          حالة الطلب
        </h3>
        <div
          className="grid grid-cols-4 gap-1 rounded-[14px] p-1"
          style={{ background: APPLE_TOKENS.surfaceSoft }}
        >
          {ORDER_STATUS_FLOW.map((statusKey) => {
            const stepMeta = ORDER_STATUS_META[statusKey]
            const active = order.status === statusKey
            return (
              <button
                key={statusKey}
                type="button"
                aria-pressed={active}
                onClick={() => onStatusChange(order.id, statusKey)}
                className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[10px] px-1 text-[12px] transition-all active:scale-[0.97]"
                style={{
                  background: active ? APPLE_TOKENS.surface : "transparent",
                  color: active ? APPLE_TOKENS.ink : APPLE_TOKENS.muted,
                  fontWeight: active ? 600 : 500,
                  boxShadow: active ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                }}
              >
                <span
                  aria-hidden="true"
                  className="size-[6px] rounded-full"
                  style={{
                    background: stepMeta.dotColor,
                    opacity: active ? 1 : 0.45,
                  }}
                />
                <span className="leading-none">{stepMeta.shortLabel}</span>
              </button>
            )
          })}
        </div>

        {undoState && onUndoStatus ? (
          <div
            role="status"
            className="mt-2.5 flex items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium text-white"
            style={{ background: APPLE_TOKENS.ink }}
          >
            <span>تم التحديث إلى «{ORDER_STATUS_META[undoState.nextStatus].label}»</span>
            <button
              type="button"
              onClick={onUndoStatus}
              className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full bg-white/15 px-3 text-[12px] font-semibold text-white hover:bg-white/25"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>تراجع</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* 2. Calm Warm Kitchen Note Banner (if present) */}
      {order.notes ? (
        <div
          className="rounded-[16px] px-4 py-3.5"
          style={{ background: APPLE_TOKENS.orangeSoft }}
        >
          <p className="text-[11.5px] font-semibold" style={{ color: APPLE_TOKENS.orange }}>
            ملاحظة العميل للمطبخ
          </p>
          <p className="mt-1 text-[14.5px] font-semibold leading-snug" style={{ color: APPLE_TOKENS.ink }}>
            {order.notes}
          </p>
        </div>
      ) : null}

      {/* 3. Apple Grouped Inset Card: Customer & Fulfillment */}
      <section
        aria-label="بيانات العميل والتسليم"
        className="divide-y rounded-[18px] px-4"
        style={{
          background: APPLE_TOKENS.surfaceSoft,
          borderColor: APPLE_TOKENS.line,
        }}
      >
        {/* Customer + Quick Phone Actions */}
        <div className="flex items-center justify-between gap-3 py-3.5">
          <div className="min-w-0">
            <p className="text-[16px] font-semibold leading-snug" style={{ color: APPLE_TOKENS.ink }}>
              {order.customerName}
            </p>
            {hasPhone ? (
              <p
                dir="ltr"
                className="mt-0.5 text-end font-admin-mono text-[12.5px] tabular-nums"
                style={{ color: APPLE_TOKENS.muted }}
              >
                {order.customerPhone}
              </p>
            ) : (
              <p className="mt-0.5 text-[12px]" style={{ color: APPLE_TOKENS.mutedLight }}>
                بدون رقم جوال
              </p>
            )}
          </div>

          {hasPhone ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <a
                href={`tel:${order.customerPhone}`}
                aria-label={`اتصال بـ ${order.customerName}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-3.5 text-[13px] font-semibold transition-opacity active:opacity-70"
                style={{
                  color: APPLE_TOKENS.ink,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                }}
              >
                <Phone aria-hidden="true" className="size-3.5" style={{ color: APPLE_TOKENS.berry }} />
                <span>اتصال</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                aria-label="نسخ رقم الجوال"
                className="grid size-10 place-items-center rounded-full bg-white text-[#6E6E73] transition-opacity active:opacity-70"
                style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}
              >
                {copiedPhone ? (
                  <Check aria-hidden="true" className="size-4" style={{ color: APPLE_TOKENS.green }} />
                ) : (
                  <Copy aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
          ) : null}
        </div>

        {/* Fulfillment Method & Location */}
        <div className="flex items-center justify-between gap-3 py-3 text-[13.5px]">
          <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: APPLE_TOKENS.muted }}>
            {isPickup ? (
              <Store aria-hidden="true" className="size-4" strokeWidth={1.8} />
            ) : (
              <Truck aria-hidden="true" className="size-4" strokeWidth={1.8} />
            )}
            <span>{isPickup ? "استلام من المحل" : "توصيل"}</span>
          </span>
          <span className="inline-flex min-w-0 items-center gap-1 font-semibold" style={{ color: APPLE_TOKENS.ink }}>
            <MapPin aria-hidden="true" className="size-3.5 shrink-0" style={{ color: APPLE_TOKENS.muted }} />
            <span className="truncate">{isPickup ? "فرع أمل سناك" : order.customerAddress || "لم يُحدَّد الحي"}</span>
          </span>
        </div>

        {/* Scheduled Window */}
        <div className="flex items-center justify-between gap-3 py-3 text-[13.5px]">
          <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: APPLE_TOKENS.muted }}>
            <Clock3 aria-hidden="true" className="size-4" strokeWidth={1.8} />
            <span>الموعد</span>
          </span>
          <span className="font-semibold tabular-nums" style={{ color: APPLE_TOKENS.ink }}>
            {order.scheduledTime || "بدون موعد محدد"}
          </span>
        </div>
      </section>

      {/* 4. Apple Receipt-Style Items List (Start: Title, End: Price) */}
      <section aria-label="أصناف الطلب">
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="text-[12px] font-semibold" style={{ color: APPLE_TOKENS.muted }}>
            تفاصيل الأصناف
          </h3>
          <span className="text-[12px] font-medium tabular-nums" style={{ color: APPLE_TOKENS.mutedLight }}>
            {order.items.length} {order.items.length === 1 ? "صنف" : "أصناف"}
          </span>
        </div>

        <div className="divide-y" style={{ borderColor: APPLE_TOKENS.line }}>
          {order.items.map((item, index) => {
            const { tray, options } = parseStructuredSelections(item.selectedIngredients)
            return (
              <div key={index} className="py-3.5 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 text-start">
                    <div className="flex items-baseline gap-2">
                      <span
                        dir="ltr"
                        className="shrink-0 font-admin-mono text-[13px] font-semibold tabular-nums"
                        style={{ color: APPLE_TOKENS.berry }}
                      >
                        {item.quantity}×
                      </span>
                      <p className="text-[15px] font-semibold leading-snug" style={{ color: APPLE_TOKENS.ink }}>
                        {item.name}
                      </p>
                    </div>
                    {item.nameEn ? (
                      <p
                        dir="ltr"
                        className="mt-0.5 text-end text-[12px] font-normal"
                        style={{ color: APPLE_TOKENS.muted }}
                      >
                        {item.nameEn}
                      </p>
                    ) : null}
                  </div>

                  {item.price > 0 ? (
                    <span
                      className="shrink-0 text-[15px] font-semibold tabular-nums"
                      style={{ color: APPLE_TOKENS.ink }}
                    >
                      <PriceWithRiyalLogo value={item.price * item.quantity} iconClassName="opacity-70" />
                    </span>
                  ) : null}
                </div>

                {/* Structured Tray Contents — Calm Inset Card */}
                {tray ? (
                  <div
                    className="mt-3 rounded-[14px] p-3"
                    style={{ background: APPLE_TOKENS.surfaceSoft }}
                  >
                    <div
                      className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5 border-b pb-2 text-[12px]"
                      style={{ borderColor: APPLE_TOKENS.line }}
                    >
                      <span className="font-semibold" style={{ color: APPLE_TOKENS.ink }}>
                        حجم الصينية: {tray.sizeLabel}
                        {tray.pieces ? ` (${tray.pieces} قطعة)` : ""}
                      </span>
                      {tray.perItem ? (
                        <span
                          className="font-admin-mono text-[11.5px] font-medium tabular-nums"
                          style={{ color: APPLE_TOKENS.muted }}
                        >
                          {tray.perItem} قطعة / صنف
                        </span>
                      ) : null}
                    </div>
                    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {tray.items.map((snack, sIdx) => (
                        <li
                          key={sIdx}
                          className="flex items-center justify-between gap-2 rounded-[10px] bg-white px-2.5 py-1.5 text-[12.5px]"
                        >
                          <span className="font-medium" style={{ color: APPLE_TOKENS.ink }}>
                            {tray.perItem ? `${tray.perItem}× ` : ""}
                            {snack.ar}
                          </span>
                          {snack.en ? (
                            <span
                              dir="ltr"
                              className="truncate text-[11px] font-normal"
                              style={{ color: APPLE_TOKENS.muted }}
                            >
                              {snack.en}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {/* Non-tray Selections */}
                {options.length > 0 ? (
                  <p className="mt-1.5 text-[12.5px] leading-relaxed" style={{ color: APPLE_TOKENS.muted }}>
                    {options.map((opt) => (opt.en ? `${opt.ar} (${opt.en})` : opt.ar)).join(" · ")}
                  </p>
                ) : null}
              </div>
            )
          })}
        </div>

        {/* Clean Hairline Total Row on White */}
        <div
          className="mt-1 flex items-baseline justify-between border-t pt-4"
          style={{ borderColor: APPLE_TOKENS.line }}
        >
          <span className="text-[15px] font-semibold" style={{ color: APPLE_TOKENS.muted }}>
            الإجمالي
          </span>
          <span
            className="text-[22px] font-bold tabular-nums"
            style={{ color: APPLE_TOKENS.ink }}
          >
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-75" />
          </span>
        </div>
      </section>

      {/* 5. Quiet Secondary Utility: Invoice + Print Feedback */}
      <div className="flex flex-col gap-2.5 pb-1">
        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[12px] px-4 text-[13.5px] font-semibold transition-opacity hover:opacity-85 active:scale-[0.99]"
          style={{
            background: APPLE_TOKENS.surfaceSoft,
            color: APPLE_TOKENS.ink,
          }}
        >
          <Download aria-hidden="true" className="size-4" style={{ color: APPLE_TOKENS.muted }} />
          <span>إصدار وتحميل الفاتورة PDF</span>
        </button>

        <OrderPrintFeedback feedback={printFeedback} />
      </div>
    </div>
  )

  /* Apple White Dual-CTA Sticky Footer */
  const stickyFooter = (
    <div
      className="shrink-0 border-t bg-white/95 px-5 pt-3.5 backdrop-blur-xl"
      style={{
        borderColor: APPLE_TOKENS.line,
        paddingBottom: inline ? "1rem" : "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="flex items-center gap-2.5">
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center rounded-[14px] px-4 text-[15px] font-semibold transition-all hover:opacity-92 active:scale-[0.98]"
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
            onClick={() => onStatusChange(order.id, "pending")}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 text-[15px] font-semibold transition-opacity active:scale-[0.98]"
            style={{
              background: APPLE_TOKENS.surfaceSoft,
              color: APPLE_TOKENS.ink,
            }}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>إعادة فتح الطلب</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-[14px] px-5 text-[15px] font-semibold transition-all active:scale-95 disabled:opacity-55"
          style={{
            background: printed ? APPLE_TOKENS.greenSoft : APPLE_TOKENS.surfaceSoft,
            color: printed ? APPLE_TOKENS.green : APPLE_TOKENS.ink,
          }}
        >
          {printed ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={2.2} />
          ) : (
            <Printer aria-hidden="true" className="size-4" strokeWidth={1.9} />
          )}
          <span>{printing ? "جاري…" : printed ? "طُبع" : "طباعة"}</span>
        </button>
      </div>
    </div>
  )

  if (inline) {
    return (
      <aside
        aria-label={`تفاصيل الطلب #${order.orderNumber}`}
        className="sticky top-[11rem] flex max-h-[calc(100dvh-12rem)] min-w-0 flex-col overflow-hidden rounded-[20px] bg-white"
        style={{ boxShadow: APPLE_TOKENS.cardShadow }}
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
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          dir="rtl"
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
          style={{ color: APPLE_TOKENS.ink, fontFamily: APPLE_FONT }}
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

"use client"

import { useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { Check, Copy, Download, Phone, Printer, RotateCcw, X } from "lucide-react"
import type { Order } from "@/lib/data"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { OrderPrintFeedback, type PrintFeedback } from "@/components/order-print-feedback"
import { PreviewOrderStatusLabel } from "./preview-order-card"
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
      // Ignore clipboard denials in non-HTTPS contexts
    }
  }

  const headerContent = (
    <div
      className="shrink-0 border-b bg-white px-5 pb-3.5 pt-2.5"
      style={{ borderColor: APPLE_TOKENS.line }}
    >
      {!inline ? (
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-[4px] w-9 rounded-full"
          style={{ background: APPLE_TOKENS.border }}
        />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            dir="ltr"
            className="font-admin-mono text-[20px] font-bold leading-none tabular-nums"
            style={{ color: APPLE_TOKENS.ink }}
          >
            #{order.orderNumber}
          </span>
          <PreviewOrderStatusLabel status={order.status} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px]" style={{ color: APPLE_TOKENS.mutedLight }}>
            {formatRelativeArabicTime(order.createdAt)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل الطلب"
            className="grid size-8 place-items-center rounded-full bg-[#F5F5F7] text-[#6E6E73] transition-opacity active:opacity-55"
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  )

  const bodyContent = (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto bg-white px-5 py-4">
      {/* 1. Native iOS Segmented Status Control */}
      <section aria-label="حالة الطلب">
        <div
          className="grid grid-cols-4 gap-1 rounded-[12px] p-1"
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
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] px-1 text-[12.5px] transition-all active:scale-[0.97]"
                style={{
                  background: active ? APPLE_TOKENS.surface : "transparent",
                  color: active ? APPLE_TOKENS.ink : APPLE_TOKENS.muted,
                  fontWeight: active ? 600 : 500,
                  boxShadow: active ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                }}
              >
                <span
                  aria-hidden="true"
                  className="size-[5px] rounded-full"
                  style={{ background: stepMeta.dotColor, opacity: active ? 1 : 0.4 }}
                />
                <span>{stepMeta.shortLabel}</span>
              </button>
            )
          })}
        </div>

        {undoState && onUndoStatus ? (
          <div
            role="status"
            className="mt-2 flex items-center justify-between gap-2 rounded-[12px] px-3.5 py-2 text-[12.5px] font-medium text-white"
            style={{ background: APPLE_TOKENS.ink }}
          >
            <span>تم التحديث إلى {ORDER_STATUS_META[undoState.nextStatus].label}</span>
            <button
              type="button"
              onClick={onUndoStatus}
              className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full bg-white/15 px-2.5 text-[12px] font-semibold text-white"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>تراجع</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* 2. Kitchen Note — Calm Warm Line */}
      {order.notes ? (
        <div
          className="rounded-[14px] px-4 py-3"
          style={{ background: APPLE_TOKENS.orangeSoft }}
        >
          <p className="text-[11px] font-semibold" style={{ color: APPLE_TOKENS.orange }}>
            ملاحظة المطبخ
          </p>
          <p className="mt-0.5 text-[14px] font-medium leading-snug" style={{ color: APPLE_TOKENS.ink }}>
            {order.notes}
          </p>
        </div>
      ) : null}

      {/* 3. Minimal Grouped Customer & Delivery Block */}
      <section
        aria-label="بيانات العميل والتسليم"
        className="divide-y rounded-[16px] px-4"
        style={{
          background: APPLE_TOKENS.surfaceSoft,
          borderColor: APPLE_TOKENS.line,
        }}
      >
        <div className="flex items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="text-[15.5px] font-semibold" style={{ color: APPLE_TOKENS.ink }}>
              {order.customerName}
            </p>
            {hasPhone ? (
              <p
                dir="ltr"
                className="mt-0.5 text-end font-admin-mono text-[12px] tabular-nums"
                style={{ color: APPLE_TOKENS.muted }}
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
                className="grid size-9 place-items-center rounded-full bg-white text-[#1D1D1F] transition-opacity active:opacity-60"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
              >
                <Phone aria-hidden="true" className="size-4" strokeWidth={1.8} />
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                aria-label="نسخ رقم الجوال"
                className="grid size-9 place-items-center rounded-full bg-white text-[#6E6E73] transition-opacity active:opacity-60"
                style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
              >
                {copiedPhone ? (
                  <Check aria-hidden="true" className="size-4" style={{ color: APPLE_TOKENS.green }} />
                ) : (
                  <Copy aria-hidden="true" className="size-4" strokeWidth={1.8} />
                )}
              </button>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
          <span style={{ color: APPLE_TOKENS.muted }}>{isPickup ? "استلام من المحل" : "توصيل"}</span>
          <span className="truncate font-medium" style={{ color: APPLE_TOKENS.ink }}>
            {isPickup ? "فرع أمل سناك" : order.customerAddress || "—"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
          <span style={{ color: APPLE_TOKENS.muted }}>الموعد</span>
          <span className="font-medium tabular-nums" style={{ color: APPLE_TOKENS.ink }}>
            {order.scheduledTime || "بدون موعد محدد"}
          </span>
        </div>
      </section>

      {/* 4. Clean Hairline Receipt Items */}
      <section aria-label="أصناف الطلب">
        <div className="divide-y" style={{ borderColor: APPLE_TOKENS.line }}>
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
                        style={{ color: APPLE_TOKENS.muted }}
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
                        className="mt-0.5 text-end text-[12px]"
                        style={{ color: APPLE_TOKENS.mutedLight }}
                      >
                        {item.nameEn}
                      </p>
                    ) : null}
                  </div>

                  {item.price > 0 ? (
                    <span
                      className="shrink-0 text-[15px] font-medium tabular-nums"
                      style={{ color: APPLE_TOKENS.ink }}
                    >
                      <PriceWithRiyalLogo value={item.price * item.quantity} iconClassName="opacity-65" />
                    </span>
                  ) : null}
                </div>

                {/* Minimal Structured Tray Breakdown */}
                {tray ? (
                  <div
                    className="mt-2.5 rounded-[12px] px-3.5 py-2.5"
                    style={{ background: APPLE_TOKENS.surfaceSoft }}
                  >
                    <div className="mb-1.5 flex items-center justify-between text-[12px]">
                      <span className="font-semibold" style={{ color: APPLE_TOKENS.ink }}>
                        حجم الصينية: {tray.sizeLabel}
                        {tray.pieces ? ` (${tray.pieces} قطعة)` : ""}
                      </span>
                      {tray.perItem ? (
                        <span className="font-admin-mono text-[11px] tabular-nums" style={{ color: APPLE_TOKENS.muted }}>
                          {tray.perItem} / صنف
                        </span>
                      ) : null}
                    </div>
                    <ul className="divide-y text-[12.5px]" style={{ borderColor: APPLE_TOKENS.line }}>
                      {tray.items.map((snack, sIdx) => (
                        <li key={sIdx} className="flex items-center justify-between gap-2 py-1.5 first:pt-1 last:pb-0">
                          <span style={{ color: APPLE_TOKENS.ink }}>
                            {tray.perItem ? `${tray.perItem}× ` : ""}
                            {snack.ar}
                          </span>
                          {snack.en ? (
                            <span dir="ltr" className="truncate text-[11.5px]" style={{ color: APPLE_TOKENS.mutedLight }}>
                              {snack.en}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {options.length > 0 ? (
                  <p className="mt-1 text-[12px] leading-relaxed" style={{ color: APPLE_TOKENS.muted }}>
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
          style={{ borderColor: APPLE_TOKENS.line }}
        >
          <span className="text-[14px] font-medium" style={{ color: APPLE_TOKENS.muted }}>
            الإجمالي
          </span>
          <span className="text-[20px] font-bold tabular-nums" style={{ color: APPLE_TOKENS.ink }}>
            <PriceWithRiyalLogo value={order.total} iconClassName="opacity-70" />
          </span>
        </div>
      </section>

      {/* Quiet Secondary Link + Print Status */}
      <div className="flex flex-col gap-2">
        <OrderPrintFeedback feedback={printFeedback} />
        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 text-[13px] font-medium transition-opacity active:opacity-55"
          style={{ color: APPLE_TOKENS.muted }}
        >
          <Download aria-hidden="true" className="size-3.5" />
          <span>تحميل الفاتورة PDF</span>
        </button>
      </div>
    </div>
  )

  const stickyFooter = (
    <div
      className="shrink-0 border-t bg-white/95 px-5 pt-3 backdrop-blur-xl"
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
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-[14px] px-4 text-[15px] font-semibold transition-opacity active:opacity-80"
            style={{
              background: meta.sheetCtaBg,
              color: meta.sheetCtaText,
            }}
          >
            {meta.nextActionLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "pending")}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-[14px] px-4 text-[15px] font-semibold transition-opacity active:opacity-75"
            style={{
              background: APPLE_TOKENS.surfaceSoft,
              color: APPLE_TOKENS.ink,
            }}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>إعادة فتح</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-[14px] px-5 text-[15px] font-semibold transition-opacity active:opacity-70 disabled:opacity-50"
          style={{
            background: printed ? APPLE_TOKENS.greenSoft : APPLE_TOKENS.surfaceSoft,
            color: printed ? APPLE_TOKENS.green : APPLE_TOKENS.ink,
          }}
        >
          {printed ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={2.1} />
          ) : (
            <Printer aria-hidden="true" className="size-4" strokeWidth={1.8} />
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
        className="sticky top-[7.5rem] flex max-h-[calc(100dvh-8.5rem)] min-w-0 flex-col overflow-hidden rounded-[20px] bg-white"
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
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          dir="rtl"
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[26px] bg-white shadow-2xl focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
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

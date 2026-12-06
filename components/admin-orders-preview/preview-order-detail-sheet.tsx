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
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
  formatRelativeArabicTime,
  getThemedStatusColors,
  parseStructuredSelections,
} from "./types"
import { useAdminVariation } from "./variations"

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
  const { theme } = useAdminVariation()
  const [copiedPhone, setCopiedPhone] = useState(false)

  if (!order) return null

  const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending
  const colors = getThemedStatusColors(order.status, theme)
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
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            dir="ltr"
            className="font-admin-mono text-[20px] font-bold leading-none tabular-nums"
            style={{ color: theme.ink }}
          >
            #{order.orderNumber}
          </span>
          <PreviewOrderStatusLabel status={order.status} />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px]" style={{ color: theme.mutedLight }}>
            {formatRelativeArabicTime(order.createdAt)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل الطلب"
            className="grid size-8 place-items-center rounded-full transition-opacity active:opacity-55"
            style={{ background: theme.surfaceSoft, color: theme.muted }}
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2} />
          </button>
        </div>
      </div>
    </div>
  )

  const bodyContent = (
    <div
      className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-5 py-4"
      style={{ background: theme.surface }}
    >
      {/* 1. Native iOS Segmented Status Control */}
      <section aria-label="حالة الطلب">
        <div
          className="grid grid-cols-4 gap-1 rounded-[12px] p-1"
          style={{ background: theme.surfaceSoft }}
        >
          {ORDER_STATUS_FLOW.map((statusKey) => {
            const stepMeta = ORDER_STATUS_META[statusKey]
            const stepColors = getThemedStatusColors(statusKey, theme)
            const active = order.status === statusKey
            return (
              <button
                key={statusKey}
                type="button"
                aria-pressed={active}
                onClick={() => onStatusChange(order.id, statusKey)}
                className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-[9px] px-1 text-[12.5px] transition-all active:scale-[0.97]"
                style={{
                  background: active
                    ? theme.isDark
                      ? "#3A3A3C"
                      : "#FFFFFF"
                    : "transparent",
                  color: active ? theme.ink : theme.muted,
                  fontWeight: active ? 600 : 500,
                  boxShadow: active && !theme.isDark ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
                }}
              >
                <span
                  aria-hidden="true"
                  className="size-[5px] rounded-full"
                  style={{ background: stepColors.dotColor, opacity: active ? 1 : 0.45 }}
                />
                <span>{stepMeta.shortLabel}</span>
              </button>
            )
          })}
        </div>

        {undoState && onUndoStatus ? (
          <div
            role="status"
            className="mt-2 flex items-center justify-between gap-2 rounded-[12px] px-3.5 py-2 text-[12.5px] font-medium"
            style={{
              background: theme.isDark ? "#F5F5F7" : theme.ink,
              color: theme.isDark ? "#000000" : "#FFFFFF",
            }}
          >
            <span>تم التحديث إلى {ORDER_STATUS_META[undoState.nextStatus].label}</span>
            <button
              type="button"
              onClick={onUndoStatus}
              className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold"
              style={{
                background: theme.isDark ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.16)",
              }}
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>تراجع</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* 2. Kitchen Note */}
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

        <div className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
          <span style={{ color: theme.muted }}>الموعد</span>
          <span className="font-medium tabular-nums" style={{ color: theme.ink }}>
            {order.scheduledTime || "بدون موعد محدد"}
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

      {/* Quiet Secondary Link + Print Status */}
      <div className="flex flex-col gap-2">
        <OrderPrintFeedback feedback={printFeedback} />
        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 text-[13px] font-medium transition-opacity active:opacity-55"
          style={{ color: theme.muted }}
        >
          <Download aria-hidden="true" className="size-3.5" />
          <span>تحميل الفاتورة PDF</span>
        </button>
      </div>
    </div>
  )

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
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-[14px] px-4 text-[15px] font-semibold transition-opacity active:opacity-80"
            style={{
              background: colors.sheetCtaBg,
              color: colors.sheetCtaText,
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
              background: theme.surfaceSoft,
              color: theme.ink,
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
            background: printed ? theme.greenSoft : theme.surfaceSoft,
            color: printed ? theme.green : theme.ink,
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

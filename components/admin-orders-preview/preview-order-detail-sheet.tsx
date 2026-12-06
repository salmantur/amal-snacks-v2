"use client"

import { useState } from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import {
  Check,
  CheckCheck,
  Clock3,
  Copy,
  Download,
  Flame,
  MapPin,
  Phone,
  Printer,
  RotateCcw,
  StickyNote,
  Store,
  Truck,
  X,
} from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { OrderPrintFeedback, type PrintFeedback } from "@/components/order-print-feedback"
import { PreviewOrderStatusBadge } from "./preview-order-card"
import {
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
      // Clipboard may be blocked in non-HTTPS contexts; ignore silently.
    }
  }

  const headerContent = (
    <div className="shrink-0 border-b border-admin-border-soft bg-white px-5 pb-3.5 pt-2.5">
      {!inline ? (
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-200"
        />
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            dir="ltr"
            className="font-admin-mono text-2xl font-extrabold leading-none tabular-nums text-admin-ink"
          >
            #{order.orderNumber}
          </span>
          <PreviewOrderStatusBadge status={order.status} size="md" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-admin-muted">
            {formatRelativeArabicTime(order.createdAt)}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تفاصيل الطلب"
            className="grid size-10 place-items-center rounded-full bg-admin-bg text-admin-ink transition-colors hover:bg-admin-header active:scale-95"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )

  const bodyContent = (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
      {/* 1. Interactive 4-Step Status Control */}
      <section aria-label="حالة الطلب">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-admin-muted">تغيير حالة الطلب</h3>
          <span className="text-[11px] font-semibold text-admin-muted-2">اضغط لتحديث الحالة</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 rounded-2xl bg-admin-bg p-1.5">
          {ORDER_STATUS_FLOW.map((statusKey) => {
            const stepMeta = ORDER_STATUS_META[statusKey]
            const active = order.status === statusKey
            return (
              <button
                key={statusKey}
                type="button"
                aria-pressed={active}
                onClick={() => onStatusChange(order.id, statusKey)}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11.5px] font-bold transition-all active:scale-95",
                  active
                    ? "bg-white text-admin-ink shadow-sm ring-1 ring-admin-border"
                    : "text-admin-muted hover:text-admin-ink",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-full transition-transform",
                    stepMeta.dotClass,
                    active ? "scale-110" : "opacity-55",
                  )}
                />
                <span className="leading-none">{stepMeta.shortLabel}</span>
              </button>
            )
          })}
        </div>
        {undoState && onUndoStatus ? (
          <div
            role="status"
            className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-admin-ink px-3 py-2 text-xs font-bold text-white"
          >
            <span>تم التحديث إلى «{ORDER_STATUS_META[undoState.nextStatus].label}»</span>
            <button
              type="button"
              onClick={onUndoStatus}
              className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 text-xs font-bold text-white hover:bg-white/25"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              <span>تراجع</span>
            </button>
          </div>
        ) : null}
      </section>

      {/* 2. Prominent Kitchen Notes (above items so staff never miss them) */}
      {order.notes ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-admin-window-tint px-3.5 py-3 text-admin-window">
          <StickyNote aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <div className="min-w-0 text-sm">
            <p className="text-xs font-extrabold opacity-80">ملاحظة العميل للمطبخ</p>
            <p className="mt-0.5 font-bold leading-snug text-admin-ink">{order.notes}</p>
          </div>
        </div>
      ) : null}

      {/* 3. Logistics & Customer Card */}
      <section aria-label="بيانات العميل والتسليم" className="rounded-2xl border border-admin-border-soft bg-admin-bg/75 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
              isPickup
                ? "bg-admin-pickup-tint text-admin-pickup"
                : "bg-admin-delivery-tint text-admin-delivery",
            )}
          >
            {isPickup ? (
              <>
                <Store aria-hidden="true" className="size-3.5" />
                <span>استلام من المحل</span>
              </>
            ) : (
              <>
                <Truck aria-hidden="true" className="size-3.5" />
                <span>توصيل</span>
              </>
            )}
          </span>

          {order.scheduledTime ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-admin-window-tint px-2.5 py-1 text-xs font-bold text-admin-window">
              <Clock3 aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{order.scheduledTime}</span>
            </span>
          ) : (
            <span className="text-xs font-semibold text-admin-muted">بدون موعد محدد</span>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-3 border-t border-admin-border-soft pt-3">
          <div className="min-w-0">
            <p className="text-[15px] font-extrabold text-admin-ink">{order.customerName}</p>
            <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-admin-muted">
              <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{isPickup ? "فرع أمل سناك" : order.customerAddress || "لم يُحدَّد الحي"}</span>
            </p>
          </div>

          {hasPhone ? (
            <div className="flex shrink-0 items-center gap-1.5">
              <a
                href={`tel:${order.customerPhone}`}
                aria-label={`اتصال بـ ${order.customerName}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-admin-border bg-white px-3 text-xs font-bold text-admin-ink transition-colors hover:bg-admin-header active:scale-95"
              >
                <Phone aria-hidden="true" className="size-3.5 text-primary" />
                <span>اتصال</span>
              </a>
              <button
                type="button"
                onClick={() => void handleCopyPhone()}
                aria-label="نسخ رقم الجوال"
                className="grid size-10 place-items-center rounded-xl border border-admin-border bg-white text-admin-muted transition-colors hover:text-admin-ink active:scale-95"
              >
                {copiedPhone ? (
                  <Check aria-hidden="true" className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy aria-hidden="true" className="size-3.5" />
                )}
              </button>
            </div>
          ) : (
            <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-admin-muted">
              بدون رقم جوال
            </span>
          )}
        </div>

        {hasPhone ? (
          <p dir="ltr" className="mt-2 text-end font-admin-mono text-xs font-semibold text-admin-muted">
            {order.customerPhone}
          </p>
        ) : null}
      </section>

      {/* 4. Bilingual Items Breakdown */}
      <section aria-label="أصناف الطلب" className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-admin-muted">تفاصيل الأصناف</h3>
          <span className="rounded-full bg-admin-bg px-2.5 py-0.5 text-[11px] font-bold text-admin-muted">
            {order.items.length} {order.items.length === 1 ? "صنف" : "أصناف"}
          </span>
        </div>

        <div className="space-y-2.5">
          {order.items.map((item, index) => {
            const { tray, options } = parseStructuredSelections(item.selectedIngredients)
            return (
              <div
                key={index}
                className="rounded-2xl border border-admin-border-soft bg-white p-3.5 shadow-[0_1px_2px_rgba(17,24,39,0.03)]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      dir="ltr"
                      className="inline-flex h-7 min-w-8 shrink-0 items-center justify-center rounded-lg bg-amal-pink-light px-2 font-admin-mono text-xs font-extrabold tabular-nums text-primary"
                    >
                      {item.quantity}×
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold leading-snug text-admin-ink">{item.name}</p>
                      {item.nameEn ? (
                        <p dir="ltr" className="mt-0.5 text-end font-sans text-xs font-medium text-admin-muted">
                          {item.nameEn}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {item.price > 0 ? (
                    <span className="shrink-0 font-admin-mono text-xs font-bold tabular-nums text-admin-muted">
                      <PriceWithRiyalLogo value={item.price * item.quantity} />
                    </span>
                  ) : null}
                </div>

                {/* Structured Tray Contents */}
                {tray ? (
                  <div className="mt-3 rounded-xl bg-admin-bg/80 p-2.5">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 border-b border-admin-border-soft pb-2 text-xs">
                      <span className="font-extrabold text-admin-ink">
                        حجم الصينية: {tray.sizeLabel}
                        {tray.pieces ? ` (${tray.pieces} قطعة)` : ""}
                      </span>
                      {tray.perItem ? (
                        <span className="rounded-md bg-white px-2 py-0.5 font-admin-mono text-[11px] font-bold text-admin-muted ring-1 ring-admin-border-soft">
                          {tray.perItem} قطعة / صنف
                        </span>
                      ) : null}
                    </div>
                    <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {tray.items.map((snack, sIdx) => (
                        <li
                          key={sIdx}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-admin-border-soft"
                        >
                          <span className="font-bold text-admin-ink">
                            {tray.perItem ? `${tray.perItem}× ` : ""}
                            {snack.ar}
                          </span>
                          {snack.en ? (
                            <span dir="ltr" className="truncate text-[11px] font-medium text-admin-muted">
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
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {options.map((opt, oIdx) => (
                      <span
                        key={oIdx}
                        className="rounded-lg bg-admin-bg px-2.5 py-1 text-xs font-semibold text-admin-ink/85"
                      >
                        {opt.ar}
                        {opt.en ? <span className="ms-1 text-admin-muted">({opt.en})</span> : null}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>

        {/* Total Summary Row */}
        <div className="flex items-center justify-between rounded-2xl bg-admin-ink px-4 py-3 text-white">
          <span className="text-sm font-bold text-white/80">الإجمالي</span>
          <span className="font-admin-mono text-xl font-extrabold tabular-nums">
            <PriceWithRiyalLogo value={order.total} iconClassName="text-amal-pink" />
          </span>
        </div>
      </section>

      {/* 5. Secondary Utility: Invoice + Print Feedback */}
      <div className="flex flex-col gap-2 pb-1">
        <button
          type="button"
          onClick={() => onInvoice(order)}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-admin-border bg-white px-4 text-xs font-bold text-admin-ink transition-colors hover:bg-admin-bg active:scale-[0.99]"
        >
          <Download aria-hidden="true" className="size-4 text-admin-muted" />
          <span>إصدار وتحميل الفاتورة PDF</span>
        </button>

        <OrderPrintFeedback feedback={printFeedback} />
      </div>
    </div>
  )

  const stickyFooter = (
    <div
      className="shrink-0 border-t border-admin-border bg-white/95 px-5 pt-3 backdrop-blur-md"
      style={{
        paddingBottom: inline ? "1rem" : "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="flex items-center gap-2.5">
        {meta.nextStatus && meta.nextActionLabel ? (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, meta.nextStatus!)}
            className={cn(
              "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-extrabold shadow-sm transition-all",
              meta.nextButtonClass,
            )}
          >
            {order.status === "pending" ? (
              <Flame aria-hidden="true" className="size-4" />
            ) : order.status === "preparing" ? (
              <Check aria-hidden="true" className="size-4" />
            ) : (
              <CheckCheck aria-hidden="true" className="size-4" />
            )}
            <span>{meta.nextActionLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onStatusChange(order.id, "pending")}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-admin-border bg-admin-bg px-4 text-sm font-bold text-admin-ink transition-colors hover:bg-admin-header"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            <span>إعادة فتح الطلب</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onPrint(order)}
          disabled={printing}
          className={cn(
            "inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl border-2 px-5 text-sm font-extrabold transition-all active:scale-95 disabled:opacity-60",
            printed
              ? "border-emerald-600 bg-emerald-50 text-emerald-800"
              : "border-admin-ink bg-white text-admin-ink hover:bg-admin-bg",
          )}
        >
          {printed ? (
            <Check aria-hidden="true" className="size-4" />
          ) : (
            <Printer aria-hidden="true" className="size-4" />
          )}
          <span>{printing ? "جاري…" : printed ? "طُبع ✓" : "طباعة"}</span>
        </button>
      </div>
    </div>
  )

  if (inline) {
    return (
      <aside
        aria-label={`تفاصيل الطلب #${order.orderNumber}`}
        className="sticky top-[10.5rem] flex max-h-[calc(100dvh-11.5rem)] min-w-0 flex-col overflow-hidden rounded-2xl border border-admin-border bg-white shadow-sm"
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
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          dir="rtl"
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-white text-admin-ink shadow-2xl focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom data-[state=closed]:duration-200 data-[state=open]:duration-300"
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

"use client"

import { useState, useSyncExternalStore } from "react"
import { Inbox, Receipt } from "lucide-react"
import type { Order } from "@/lib/data"
import { InvoiceModal } from "@/components/invoice-modal"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { PreviewOrderCard } from "./preview-order-card"
import { PreviewOrderDetailSheet } from "./preview-order-detail-sheet"
import { APPLE_TOKENS } from "./types"

const DESKTOP_QUERY = "(min-width: 1024px)"

function subscribeToDesktopSize(onChange: () => void) {
  const query = window.matchMedia?.(DESKTOP_QUERY)
  query?.addEventListener("change", onChange)
  return () => query?.removeEventListener("change", onChange)
}

function isDesktopSize() {
  return window.matchMedia?.(DESKTOP_QUERY).matches ?? false
}

interface PreviewOrdersWorkspaceProps {
  orders: Order[]
  selectedOrderId: string | null
  onSelectOrder: (order: Order | null) => void
  onPrint: (order: Order) => void
  onStatusChange: (orderId: string, nextStatus: Order["status"]) => void
  undoToast?: { orderId: string; previousStatus: Order["status"]; nextStatus: Order["status"] } | null
  onUndoStatus?: () => void
  printFeedback: Partial<Record<string, PrintFeedback>>
  splitCompleted?: boolean
  emptyMessage?: string
  onResetFilters?: () => void
}

export function PreviewOrdersWorkspace({
  orders,
  selectedOrderId,
  onSelectOrder,
  onPrint,
  onStatusChange,
  undoToast,
  onUndoStatus,
  printFeedback,
  splitCompleted = true,
  emptyMessage = "لا توجد طلبات مطابقة",
  onResetFilters,
}: PreviewOrdersWorkspaceProps) {
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null)
  const desktop = useSyncExternalStore(subscribeToDesktopSize, isDesktopSize, () => false)

  const selectedOrder = selectedOrderId
    ? orders.find((order) => order.id === selectedOrderId) ?? null
    : null

  function openInvoice(order: Order) {
    if (!desktop) onSelectOrder(null)
    setInvoiceOrder(order)
  }

  const activeOrders = splitCompleted ? orders.filter((o) => o.status !== "delivered") : orders
  const deliveredOrders = splitCompleted ? orders.filter((o) => o.status === "delivered") : []

  if (orders.length === 0) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-[20px] bg-white px-6 py-16 text-center"
        style={{ boxShadow: APPLE_TOKENS.cardShadow }}
      >
        <span
          className="mb-3 flex size-12 items-center justify-center rounded-full"
          style={{ background: APPLE_TOKENS.surfaceSoft, color: APPLE_TOKENS.muted }}
        >
          <Inbox aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </span>
        <p className="text-[15px] font-semibold" style={{ color: APPLE_TOKENS.ink }}>
          {emptyMessage}
        </p>
        {onResetFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: APPLE_TOKENS.ink }}
          >
            عرض جميع الطلبات
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-label="قائمة الطلبات" className="min-w-0 space-y-3.5">
        {activeOrders.map((order) => (
          <PreviewOrderCard
            key={order.id}
            order={order}
            selected={selectedOrder?.id === order.id}
            onOpen={onSelectOrder}
            onPrint={onPrint}
            onStatusChange={onStatusChange}
            printFeedback={printFeedback[order.id]}
          />
        ))}

        {deliveredOrders.length > 0 ? (
          <div className="pt-3">
            <div className="mb-3 flex items-center gap-3 px-1">
              <span
                className="text-[12px] font-semibold"
                style={{ color: APPLE_TOKENS.muted }}
              >
                مكتملة ({deliveredOrders.length})
              </span>
              <span
                aria-hidden="true"
                className="h-px flex-1"
                style={{ background: APPLE_TOKENS.line }}
              />
            </div>
            <div className="space-y-3.5">
              {deliveredOrders.map((order) => (
                <PreviewOrderCard
                  key={order.id}
                  order={order}
                  selected={selectedOrder?.id === order.id}
                  onOpen={onSelectOrder}
                  onPrint={onPrint}
                  onStatusChange={onStatusChange}
                  printFeedback={printFeedback[order.id]}
                />
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {selectedOrder ? (
        <PreviewOrderDetailSheet
          key={selectedOrder.id}
          order={selectedOrder}
          inline={desktop}
          onClose={() => onSelectOrder(null)}
          onPrint={onPrint}
          onInvoice={openInvoice}
          onStatusChange={onStatusChange}
          undoState={
            undoToast && undoToast.orderId === selectedOrder.id
              ? { previousStatus: undoToast.previousStatus, nextStatus: undoToast.nextStatus }
              : null
          }
          onUndoStatus={onUndoStatus}
          printFeedback={printFeedback[selectedOrder.id]}
        />
      ) : (
        <aside
          className="sticky top-[11rem] hidden min-h-64 flex-col items-center justify-center gap-2.5 rounded-[20px] bg-white p-8 text-center lg:flex"
          style={{ boxShadow: APPLE_TOKENS.cardShadow }}
        >
          <span
            className="grid size-12 place-items-center rounded-full"
            style={{ background: APPLE_TOKENS.surfaceSoft, color: APPLE_TOKENS.muted }}
          >
            <Receipt aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <p className="text-[15px] font-semibold" style={{ color: APPLE_TOKENS.ink }}>
            اختر طلبًا لعرض تفاصيله
          </p>
          <p className="text-[13px]" style={{ color: APPLE_TOKENS.muted }}>
            لتغيير الحالة أو طباعة تذكرة المطبخ مباشرة
          </p>
        </aside>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  )
}

"use client"

import { useState, useSyncExternalStore } from "react"
import { Inbox, Receipt } from "lucide-react"
import type { Order } from "@/lib/data"
import { InvoiceModal } from "@/components/invoice-modal"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { PreviewOrderCard } from "./preview-order-card"
import { PreviewOrderDetailSheet } from "./preview-order-detail-sheet"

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
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-admin-border bg-white/70 px-6 py-14 text-center">
        <span className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-admin-bg text-admin-muted">
          <Inbox aria-hidden="true" className="size-6" />
        </span>
        <p className="text-sm font-bold text-admin-ink">{emptyMessage}</p>
        {onResetFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-admin-ink px-4 text-xs font-bold text-white transition-opacity hover:opacity-90"
          >
            عرض جميع الطلبات
          </button>
        ) : null}
      </div>
    )
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-label="قائمة الطلبات" className="min-w-0 space-y-3">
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
          <div className="pt-2">
            <div className="mb-2.5 flex items-center gap-2">
              <span className="text-xs font-extrabold text-admin-muted">
                مكتملة ({deliveredOrders.length})
              </span>
              <span aria-hidden="true" className="h-px flex-1 bg-admin-border-soft" />
            </div>
            <div className="space-y-3">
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
        <aside className="sticky top-[10.5rem] hidden min-h-60 flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-admin-border bg-white/60 p-6 text-center text-admin-muted lg:flex">
          <span className="grid size-11 place-items-center rounded-2xl bg-admin-bg text-admin-muted">
            <Receipt aria-hidden="true" className="size-5" />
          </span>
          <p className="text-sm font-bold text-admin-ink">اختر طلبًا لعرض تفاصيله</p>
          <p className="text-xs text-admin-muted">يمكنك تغيير الحالة أو طباعة التذكرة مباشرة</p>
        </aside>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  )
}

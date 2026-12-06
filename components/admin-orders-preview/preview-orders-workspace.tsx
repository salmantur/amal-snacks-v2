"use client"

import { useState, useSyncExternalStore } from "react"
import { Inbox, Receipt } from "lucide-react"
import type { Order } from "@/lib/data"
import { InvoiceModal } from "@/components/invoice-modal"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { PreviewOrderCard, PreviewOrderInsetRow } from "./preview-order-card"
import { PreviewOrderDetailSheet } from "./preview-order-detail-sheet"
import { useAdminVariation } from "./variations"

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
  const { theme } = useAdminVariation()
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
        className="flex flex-col items-center justify-center px-6 py-16 text-center"
        style={{
          background: theme.surface,
          borderRadius: theme.cardRadius,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <span
          className="mb-3 flex size-12 items-center justify-center rounded-full"
          style={{ background: theme.surfaceSoft, color: theme.muted }}
        >
          <Inbox aria-hidden="true" className="size-5" strokeWidth={1.8} />
        </span>
        <p className="text-[15px] font-semibold" style={{ color: theme.ink }}>
          {emptyMessage}
        </p>
        {onResetFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-[13px] font-semibold transition-opacity hover:opacity-90"
            style={{
              background: theme.isDark ? "#F5F5F7" : theme.ink,
              color: theme.isDark ? "#000000" : "#FFFFFF",
            }}
          >
            عرض جميع الطلبات
          </button>
        ) : null}
      </div>
    )
  }

  const renderOrdersGroup = (group: Order[]) => {
    if (theme.layout === "inset-list") {
      return (
        <div
          className="divide-y overflow-hidden"
          style={{
            background: theme.surface,
            borderRadius: theme.cardRadius,
            borderColor: theme.line,
            boxShadow: theme.cardShadow,
          }}
        >
          {group.map((order) => (
            <PreviewOrderInsetRow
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
      )
    }

    return (
      <div className="space-y-3">
        {group.map((order) => (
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
    )
  }

  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-label="قائمة الطلبات" className="min-w-0 space-y-4">
        {activeOrders.length > 0 ? renderOrdersGroup(activeOrders) : null}

        {deliveredOrders.length > 0 ? (
          <div className="pt-2">
            <div className="mb-2.5 flex items-center gap-3 px-1">
              <span className="text-[12px] font-semibold" style={{ color: theme.muted }}>
                مكتملة ({deliveredOrders.length})
              </span>
              <span aria-hidden="true" className="h-px flex-1" style={{ background: theme.line }} />
            </div>
            {renderOrdersGroup(deliveredOrders)}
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
          className="sticky top-[10rem] hidden min-h-64 flex-col items-center justify-center gap-2.5 p-8 text-center lg:flex"
          style={{
            background: theme.surface,
            borderRadius: theme.cardRadius,
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: theme.cardShadow,
          }}
        >
          <span
            className="grid size-12 place-items-center rounded-full"
            style={{ background: theme.surfaceSoft, color: theme.muted }}
          >
            <Receipt aria-hidden="true" className="size-5" strokeWidth={1.8} />
          </span>
          <p className="text-[15px] font-semibold" style={{ color: theme.ink }}>
            اختر طلبًا لعرض تفاصيله
          </p>
          <p className="text-[13px]" style={{ color: theme.muted }}>
            لتغيير الحالة أو طباعة تذكرة المطبخ مباشرة
          </p>
        </aside>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  )
}

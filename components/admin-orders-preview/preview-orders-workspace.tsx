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
  printFeedback: Partial<Record<string, PrintFeedback>>
  emptyMessage?: string
  onResetFilters?: () => void
}

export function PreviewOrdersWorkspace({
  orders,
  selectedOrderId,
  onSelectOrder,
  onPrint,
  printFeedback,
  emptyMessage = "لا توجد طلبات في هذا اليوم",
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

  return (
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <section aria-label="قائمة الطلبات" className="min-w-0">
        {theme.layout === "inset-list" ? (
          <div
            className="divide-y overflow-hidden"
            style={{
              background: theme.surface,
              borderRadius: theme.cardRadius,
              borderColor: theme.line,
              boxShadow: theme.cardShadow,
            }}
          >
            {orders.map((order) => (
              <PreviewOrderInsetRow
                key={order.id}
                order={order}
                selected={selectedOrder?.id === order.id}
                onOpen={onSelectOrder}
                onPrint={onPrint}
                printFeedback={printFeedback[order.id]}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <PreviewOrderCard
                key={order.id}
                order={order}
                selected={selectedOrder?.id === order.id}
                onOpen={onSelectOrder}
                onPrint={onPrint}
                printFeedback={printFeedback[order.id]}
              />
            ))}
          </div>
        )}
      </section>

      {selectedOrder ? (
        <PreviewOrderDetailSheet
          key={selectedOrder.id}
          order={selectedOrder}
          inline={desktop}
          onClose={() => onSelectOrder(null)}
          onPrint={onPrint}
          onInvoice={openInvoice}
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
            لعرض الأصناف أو طباعة تذكرة المطبخ
          </p>
        </aside>
      )}

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  )
}

"use client"

import { useState, useSyncExternalStore, type ReactNode } from "react"
import { Receipt } from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { OrderCard } from "./order-card"
import { OrderDetailPanel } from "./order-detail-panel"
import { InvoiceModal } from "./invoice-modal"
import type { PrintFeedback } from "./order-print-feedback"

const DESKTOP_QUERY = "(min-width: 1024px)"

function subscribeToDesktopSize(onChange: () => void) {
  const query = window.matchMedia?.(DESKTOP_QUERY)
  query?.addEventListener("change", onChange)
  return () => query?.removeEventListener("change", onChange)
}

function isDesktopSize() {
  return window.matchMedia?.(DESKTOP_QUERY).matches ?? false
}

export function AdminOrdersHeader({ tabs, day, onSelectDay, count, menu }: {
  tabs: { key: string; label: string }[]
  day: string
  onSelectDay: (day: string) => void
  count?: number
  menu?: ReactNode
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-admin-border bg-white">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="flex min-h-16 items-center justify-between gap-3 pt-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-admin-ink">الطلبات</h1>
            {count !== undefined ? <span className="text-xs font-semibold text-admin-muted">{count} طلب</span> : null}
          </div>
          {menu}
        </div>
        <nav aria-label="أيام الطلبات" className="flex gap-2 overflow-x-auto pb-3">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={day === tab.key}
              onClick={() => onSelectDay(tab.key)}
              className={cn(
                "min-h-11 shrink-0 rounded-lg px-3 text-sm font-bold transition-colors",
                day === tab.key ? "bg-admin-ink text-white" : "bg-admin-bg text-admin-ink hover:bg-admin-header",
              )}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}

export function AdminOrdersWorkspace({ orders, onPrint, printFeedback, printerIp = "", onSavePrinterIp, pagination }: {
  orders: Order[]
  onPrint: (order: Order) => void
  printFeedback: Partial<Record<string, PrintFeedback>>
  printerIp?: string
  onSavePrinterIp?: (ip: string) => void
  pagination?: ReactNode
}) {
  const [selection, setSelection] = useState<Order | null>(null)
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null)
  const desktop = useSyncExternalStore(subscribeToDesktopSize, isDesktopSize, () => false)
  const selectedOrder = selection && (orders.find((order) => order.id === selection.id) ?? selection)

  function openInvoice(order: Order) {
    if (!desktop) setSelection(null)
    setInvoiceOrder(order)
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-label="قائمة الطلبات" className="min-w-0 space-y-3">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            selected={selectedOrder?.id === order.id}
            onOpen={setSelection}
            onPrint={onPrint}
            onInvoice={openInvoice}
            printFeedback={printFeedback[order.id]}
          />
        ))}
        {pagination}
      </section>
      {selectedOrder ? (
        <OrderDetailPanel
          key={selectedOrder.id}
          order={selectedOrder}
          inline={desktop}
          onClose={() => setSelection(null)}
          onPrint={onPrint}
          onInvoice={openInvoice}
          printFeedback={printFeedback[selectedOrder.id]}
          printerIp={printerIp}
          onSavePrinterIp={onSavePrinterIp}
        />
      ) : (
        <aside className="sticky top-40 hidden min-h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-admin-border p-6 text-center text-admin-muted lg:flex">
          <Receipt aria-hidden="true" className="size-6" />
          <p className="text-sm font-semibold">اختر طلبًا لعرض تفاصيله</p>
        </aside>
      )}
      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  )
}

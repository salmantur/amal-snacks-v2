"use client"

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react"
import { Receipt } from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { ORDER_STATUS_META, ORDER_STATUS_ORDER, OrderCard } from "./order-card"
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

export function AdminOrdersHeader({ tabs, day, onSelectDay, count, pendingCount, menu }: {
  tabs: { key: string; label: string }[]
  day: string
  onSelectDay: (day: string) => void
  count?: number
  pendingCount?: number
  menu?: ReactNode
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-admin-border bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-8">
        <div className="flex min-h-[3.5rem] items-center justify-between gap-3 pt-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 font-serif-text text-sm font-black text-primary xl:hidden"
            >
              أ
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="font-serif-text text-xl font-extrabold tracking-tight text-admin-ink sm:text-2xl">
                  الطلبات
                </h1>
                {count !== undefined ? (
                  <span className="rounded-full bg-admin-bg px-2 py-0.5 font-admin-mono text-xs font-bold text-admin-muted tabular-nums">
                    {count} طلب
                  </span>
                ) : null}
                {pendingCount && pendingCount > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800 ring-1 ring-inset ring-rose-200/80">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse" />
                    {pendingCount} جديد
                  </span>
                ) : null}
              </div>
              <p className="text-[11px] font-semibold text-admin-muted xl:hidden">أمل سناكس · إدارة الطلبات</p>
            </div>
          </div>
          {menu}
        </div>

        <nav aria-label="أيام الطلبات" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-2.5 pt-1 sm:mx-0 sm:px-0">
          {tabs.map((tab) => {
            const active = day === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDay(tab.key)}
                className={cn(
                  "min-h-10 shrink-0 rounded-xl px-3 text-xs font-bold transition-all active:scale-[0.98] sm:min-h-11 sm:px-3.5 sm:text-sm",
                  active
                    ? "bg-admin-ink text-white shadow-sm"
                    : "border border-admin-border-soft bg-admin-bg text-admin-ink/85 hover:bg-admin-header",
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}

export function AdminOrdersWorkspace({
  orders,
  onPrint,
  printFeedback,
  printerIp = "",
  onSavePrinterIp,
  onStatusChange,
  pagination,
}: {
  orders: Order[]
  onPrint: (order: Order) => void
  printFeedback: Partial<Record<string, PrintFeedback>>
  printerIp?: string
  onSavePrinterIp?: (ip: string) => void
  onStatusChange?: (orderId: string, status: Order["status"]) => void
  pagination?: ReactNode
}) {
  const [selection, setSelection] = useState<Order | null>(null)
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null)
  const [statusFilter, setStatusFilter] = useState<"all" | Order["status"]>("all")
  const desktop = useSyncExternalStore(subscribeToDesktopSize, isDesktopSize, () => false)
  const selectedOrder = selection && (orders.find((order) => order.id === selection.id) ?? selection)

  const statusCounts = useMemo(() => {
    const counts: Record<Order["status"], number> = {
      pending: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
    }
    for (const order of orders) {
      if (order.status in counts) counts[order.status] += 1
    }
    return counts
  }, [orders])

  const visibleOrders = useMemo(
    () => (statusFilter === "all" ? orders : orders.filter((order) => order.status === statusFilter)),
    [orders, statusFilter],
  )

  function openInvoice(order: Order) {
    if (!desktop) setSelection(null)
    setInvoiceOrder(order)
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label="قائمة الطلبات" className="min-w-0 space-y-2.5">
        {orders.length > 1 ? (
          <div
            role="group"
            aria-label="تصفية حسب الحالة"
            className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:px-0"
          >
            <button
              type="button"
              aria-pressed={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              className={cn(
                "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors",
                statusFilter === "all"
                  ? "border-admin-ink bg-admin-ink text-white"
                  : "border-admin-border-soft bg-white text-admin-muted hover:text-admin-ink",
              )}
            >
              <span className="text-xs">الكل</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 font-admin-mono text-[11px] tabular-nums",
                  statusFilter === "all" ? "bg-white/20 text-white" : "bg-admin-bg text-admin-muted",
                )}
              >
                {orders.length}
              </span>
            </button>
            {ORDER_STATUS_ORDER.map((status) => {
              const meta = ORDER_STATUS_META[status]
              const count = statusCounts[status]
              const active = statusFilter === status
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(active ? "all" : status)}
                  className={cn(
                    "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-colors",
                    active
                      ? meta.activePill
                      : count > 0 && status === "pending"
                        ? "border-rose-200/90 bg-rose-50/70 text-rose-900 hover:bg-rose-50"
                        : "border-admin-border-soft bg-white text-admin-muted hover:text-admin-ink",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn("size-1.5 rounded-full", active ? "bg-white" : meta.dot)}
                  />
                  <span className="text-xs">{meta.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 font-admin-mono text-[11px] tabular-nums",
                      active ? "bg-white/20 text-white" : "bg-black/[0.04] text-current",
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>
        ) : null}

        {visibleOrders.length > 0 ? (
          visibleOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              selected={selectedOrder?.id === order.id}
              onOpen={setSelection}
              onPrint={onPrint}
              onInvoice={openInvoice}
              onStatusChange={onStatusChange}
              printFeedback={printFeedback[order.id]}
            />
          ))
        ) : (
          <div className="rounded-2xl border border-dashed border-admin-border bg-white/70 px-6 py-10 text-center">
            <p className="text-sm font-bold text-admin-ink">لا توجد طلبات بهذه الحالة حاليًا</p>
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-admin-ink px-4 text-xs font-bold text-white hover:bg-admin-ink/90"
            >
              عرض كل الطلبات
            </button>
          </div>
        )}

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
          onStatusChange={onStatusChange}
          printFeedback={printFeedback[selectedOrder.id]}
          printerIp={printerIp}
          onSavePrinterIp={onSavePrinterIp}
        />
      ) : (
        <aside className="sticky top-40 hidden min-h-60 flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-admin-border bg-white/60 p-6 text-center text-admin-muted lg:flex">
          <div className="grid size-11 place-items-center rounded-2xl bg-admin-bg text-admin-muted">
            <Receipt aria-hidden="true" className="size-5" />
          </div>
          <p className="text-sm font-bold text-admin-ink">اختر طلبًا لعرض تفاصيله</p>
          <p className="text-xs text-admin-muted">يمكنك تغيير الحالة، مراجعة الأصناف، أو طباعة تذكرة المطبخ.</p>
        </aside>
      )}
      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </div>
  )
}

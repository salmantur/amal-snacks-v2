"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import { BellRing, FlaskConical, Printer, WifiOff } from "lucide-react"
import { AdminOrderQueueStatus } from "@/components/admin-order-queue-status"
import { useAdminOrderQueue } from "@/hooks/use-admin-order-queue"
import { AdminMenuButton } from "@/app/admin/admin-shell"
import { AdminOrdersHeader, AdminOrdersWorkspace } from "@/components/admin-orders-workspace"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { getOrderDayTabs } from "@/lib/admin-order-queue"
import type { Order } from "@/lib/data"
import { buildLines } from "@/lib/print-ticket"
import { TRAY_ITEMS, TRAY_REQUIRED } from "@/lib/tray-configurator"

const sampleDate = new Date("2026-12-06T10:00:00Z")
const tabs = getOrderDayTabs(sampleDate)

const samples: { day: string; order: Order }[] = [
  {
    day: "0",
    order: {
      id: "demo-2403",
      orderNumber: 2403,
      customerName: "طلب تجريبي · صينية تقديمات",
      customerPhone: "0500002403",
      customerAddress: "الخبر",
      orderType: "delivery",
      items: [{
        name: "صينية تقديمات فاخرة",
        nameEn: "Premium Serving Tray",
        quantity: 1,
        price: 300,
        selectedIngredients: ["صغير (84 قطعة)", ...TRAY_ITEMS.slice(0, TRAY_REQUIRED).map(({ ar, en }) => `${ar}||${en}`)],
      }],
      total: 345,
      status: "pending",
      notes: "تغليف منفصل",
      scheduledTime: `${tabs[0].label} - 4:30 م`,
      createdAt: sampleDate,
    },
  },
  {
    day: "0",
    order: {
      id: "demo-2402",
      orderNumber: 2402,
      customerName: "طلب تجريبي · استلام",
      customerPhone: "0500002402",
      customerAddress: "",
      orderType: "pickup",
      items: [{ name: "سمبوسة جبن", nameEn: "Cheese Samosa", quantity: 12, price: 5 }],
      total: 60,
      status: "preparing",
      notes: "",
      scheduledTime: `${tabs[0].label} - 5:00 م`,
      createdAt: sampleDate,
    },
  },
  {
    day: "0",
    order: {
      id: "demo-2401",
      orderNumber: 2401,
      customerName: "طلب تجريبي · تمر محشي",
      customerPhone: "0500002401",
      customerAddress: "الدمام",
      orderType: "delivery",
      items: [{ name: "تمر محشى فاخر", nameEn: "Stuffed Dates", quantity: 1, price: 420 }],
      total: 465,
      status: "ready",
      notes: "",
      scheduledTime: null,
      createdAt: sampleDate,
    },
  },
  {
    day: "1",
    order: {
      id: "demo-2400",
      orderNumber: 2400,
      customerName: "طلب تجريبي · غدًا",
      customerPhone: "0500002400",
      customerAddress: "",
      orderType: "pickup",
      items: [{ name: "ميني شاورما", nameEn: "Mini Shawarma", quantity: 20, price: 5 }],
      total: 100,
      status: "pending",
      notes: "",
      scheduledTime: `${tabs[1].label} - 2:00 م`,
      createdAt: sampleDate,
    },
  },
]

export default function AdminOrdersPreview() {
  const sampleOrders = useRef(samples)
  const failNextRefresh = useRef(false)
  const onInsert = useRef<((order: Order) => void) | null>(null)
  const [added, setAdded] = useState(false)
  const [statusOverrides, setStatusOverrides] = useState<Partial<Record<string, Order["status"]>>>({})
  const [ticket, setTicket] = useState<Order | null>(null)
  const [feedback, setFeedback] = useState<Partial<Record<string, PrintFeedback>>>({})

  const source = useMemo(() => ({
    async fetchPage(date: Date | null) {
      if (failNextRefresh.current) {
        failNextRefresh.current = false
        throw new Error("Simulated connection failure")
      }
      const day = date ? tabs.find((tab) => tab.date?.getTime() === date.getTime())?.key : "all"
      const orders = sampleOrders.current
        .filter((sample) => day === "all" || sample.day === day)
        .map(({ order }) => order)
      return { orders, count: orders.length }
    },
    subscribe(insert: (order: Order) => void) {
      onInsert.current = insert
      return () => { onInsert.current = null }
    },
  }), [])

  const queue = useAdminOrderQueue({ source, initialDate: sampleDate })
  const { dayFilter, selectDay } = queue

  const orders = useMemo(
    () =>
      queue.orders.map((order) => {
        const nextStatus = statusOverrides[order.id]
        return nextStatus ? { ...order, status: nextStatus } : order
      }),
    [queue.orders, statusOverrides],
  )

  const pendingCount = useMemo(
    () => orders.filter((order) => order.status === "pending").length,
    [orders],
  )

  const handleStatusChange = useCallback((orderId: string, nextStatus: Order["status"]) => {
    sampleOrders.current = sampleOrders.current.map((entry) =>
      entry.order.id === orderId ? { ...entry, order: { ...entry.order, status: nextStatus } } : entry,
    )
    setStatusOverrides((previous) => ({ ...previous, [orderId]: nextStatus }))
  }, [])

  function addSampleOrder() {
    const order: Order = {
      ...samples[1].order,
      id: "demo-2404",
      orderNumber: 2404,
      status: "pending",
      customerName: "طلب تجريبي جديد",
      customerPhone: "0500002404",
      notes: "توصيل سريع عند الوصول",
    }
    sampleOrders.current = [{ day: "0", order }, ...sampleOrders.current]
    setAdded(true)
    onInsert.current?.(order)
  }

  function simulateFailure() {
    failNextRefresh.current = true
    queue.refresh()
  }

  return (
    <div dir="rtl" className="min-h-dvh bg-admin-bg text-admin-ink">
      <AdminOrdersHeader
        tabs={queue.filterTabs}
        day={dayFilter}
        onSelectDay={selectDay}
        count={queue.loading ? undefined : queue.count}
        pendingCount={queue.loading ? undefined : pendingCount}
        menu={<AdminMenuButton />}
      />

      <main className="mx-auto max-w-[1280px] px-4 pb-16 pt-3.5 sm:px-8 sm:pt-5">
        {/* Compact preview simulation toolbar — keeps real orders above the fold on iPhone */}
        <div className="mb-2.5 flex flex-col gap-2 rounded-2xl border border-admin-border-soft bg-admin-header/60 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-admin-muted">
            <FlaskConical aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            <span className="text-[11px]">معاينة بطلبات تجريبية · الطباعة للمراجعة فقط</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:flex sm:items-center">
            <button
              type="button"
              onClick={addSampleOrder}
              disabled={added}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-admin-border bg-white px-2.5 text-xs font-bold text-admin-ink shadow-sm transition-colors hover:bg-admin-bg disabled:opacity-50"
            >
              <BellRing aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              <span className="truncate text-xs">محاكاة وصول طلب</span>
            </button>
            <button
              type="button"
              onClick={simulateFailure}
              disabled={queue.refreshing}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl border border-admin-border bg-white px-2.5 text-xs font-bold text-admin-ink shadow-sm transition-colors hover:bg-admin-bg disabled:opacity-50"
            >
              <WifiOff aria-hidden="true" className="size-3.5 shrink-0 text-amber-600" />
              <span className="truncate text-xs">محاكاة انقطاع الاتصال</span>
            </button>
          </div>
        </div>

        <AdminOrderQueueStatus
          updatedAt={queue.updatedAt}
          error={queue.loadError}
          refreshing={queue.refreshing}
          onRefresh={queue.refresh}
        />

        {queue.loading ? (
          <p className="py-16 text-center text-sm font-semibold text-admin-muted">جاري تحميل الطلبات…</p>
        ) : orders.length ? (
          <AdminOrdersWorkspace
            key={dayFilter}
            orders={orders}
            onPrint={setTicket}
            onStatusChange={handleStatusChange}
            printFeedback={feedback}
          />
        ) : (
          <p className="py-16 text-center text-sm font-semibold text-admin-muted">لا توجد طلبات</p>
        )}
      </main>

      {/* Bilingual Arabic + English Kitchen Ticket Preview */}
      <Dialog open={Boolean(ticket)} onOpenChange={(open) => { if (!open) setTicket(null) }}>
        {ticket ? (
          <DialogContent
            dir="rtl"
            className="flex max-h-[88dvh] max-w-sm flex-col gap-3 rounded-3xl border-admin-border bg-admin-bg p-5 pt-11 text-admin-ink shadow-2xl"
          >
            <div>
              <DialogTitle className="font-serif-text text-lg font-extrabold text-admin-ink">
                معاينة الطباعة #{ticket.orderNumber}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs font-medium text-admin-muted">
                تذكرة المطبخ بالعربية والإنجليزية (80mm). لن يتم الاتصال بالطابعة.
              </DialogDescription>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-dashed border-admin-border bg-white px-4 py-3.5 shadow-inner">
              {buildLines(ticket).map((line, index) => (
                <p
                  key={index}
                  dir={line.dir}
                  style={{ textAlign: line.align, fontWeight: line.bold ? 700 : 400 }}
                  className="min-h-2 break-words py-0.5 text-xs leading-relaxed text-admin-ink"
                >
                  {line.text}
                </p>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setFeedback((previous) => ({ ...previous, [ticket.id]: { status: "sent" } }))
                setTicket(null)
              }}
              className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-admin-ink px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-admin-ink/90 active:scale-[0.99]"
            >
              <Printer aria-hidden="true" className="size-4" />
              <span className="text-sm">محاكاة الطباعة</span>
            </button>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  )
}

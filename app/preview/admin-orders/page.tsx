"use client"

import { useMemo, useRef, useState } from "react"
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
      customerPhone: "",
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
      customerPhone: "",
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
      customerPhone: "",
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
      customerPhone: "",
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
  const source = useMemo(() => ({
    async fetchPage(date: Date | null) {
      if (failNextRefresh.current) {
        failNextRefresh.current = false
        throw new Error("Simulated connection failure")
      }
      const day = date ? tabs.find((tab) => tab.date?.getTime() === date.getTime())?.key : "all"
      const orders = sampleOrders.current.filter((sample) => day === "all" || sample.day === day).map(({ order }) => order)
      return { orders, count: orders.length }
    },
    subscribe(insert: (order: Order) => void) {
      onInsert.current = insert
      return () => { onInsert.current = null }
    },
  }), [])
  const queue = useAdminOrderQueue({ source, initialDate: sampleDate })
  const { orders, dayFilter, selectDay } = queue
  const [ticket, setTicket] = useState<Order | null>(null)
  const [feedback, setFeedback] = useState<Partial<Record<string, PrintFeedback>>>({})
  function addSampleOrder() {
    const order: Order = { ...samples[1].order, id: "demo-2404", orderNumber: 2404, status: "pending", customerName: "طلب تجريبي جديد" }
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
      <AdminOrdersHeader tabs={queue.filterTabs} day={dayFilter} onSelectDay={selectDay} count={queue.loading ? undefined : queue.count} menu={<AdminMenuButton />} />
      <main className="mx-auto max-w-[1280px] px-4 pb-16 pt-5 sm:px-8">
        <p className="mb-4 rounded-xl border border-admin-border bg-white px-4 py-2 text-sm text-admin-muted">
          معاينة بطلبات تجريبية. الطباعة هنا للمراجعة فقط.
        </p>
        <div className="mb-4 flex flex-wrap gap-2">
          <button type="button" onClick={addSampleOrder} disabled={added} className="min-h-11 rounded-lg border border-admin-border bg-white px-3 text-sm font-bold disabled:opacity-60">
            محاكاة وصول طلب
          </button>
          <button type="button" onClick={simulateFailure} disabled={queue.refreshing} className="min-h-11 rounded-lg border border-admin-border bg-white px-3 text-sm font-bold disabled:opacity-60">
            محاكاة انقطاع الاتصال
          </button>
        </div>
        <AdminOrderQueueStatus updatedAt={queue.updatedAt} error={queue.loadError} refreshing={queue.refreshing} onRefresh={queue.refresh} />
        {queue.loading ? (
          <p className="py-16 text-center text-admin-muted">جاري تحميل الطلبات…</p>
        ) : orders.length ? (
          <AdminOrdersWorkspace key={dayFilter} orders={orders} onPrint={setTicket} printFeedback={feedback} />
        ) : (
          <p className="py-16 text-center text-admin-muted">لا توجد طلبات</p>
        )}
      </main>
      <Dialog open={Boolean(ticket)} onOpenChange={(open) => { if (!open) setTicket(null) }}>
        {ticket ? (
          <DialogContent dir="rtl" className="flex max-w-sm flex-col gap-3 bg-white pt-11 text-admin-ink">
            <DialogTitle>معاينة الطباعة #{ticket.orderNumber}</DialogTitle>
            <DialogDescription>تذكرة المطبخ بالعربية والإنجليزية. لن يتم الاتصال بالطابعة.</DialogDescription>
            <div className="min-h-0 overflow-y-auto rounded-lg border border-dashed border-admin-border bg-admin-bg px-3 py-2">
              {buildLines(ticket).map((line, index) => (
                <p
                  key={index}
                  dir={line.dir}
                  style={{ textAlign: line.align, fontWeight: line.bold ? 700 : 400 }}
                  className="min-h-2 break-words py-0.5 text-xs"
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
              className="min-h-11 shrink-0 rounded-lg bg-admin-ink px-4 text-sm font-bold text-white"
            >
              محاكاة الطباعة
            </button>
          </DialogContent>
        ) : null}
      </Dialog>
    </div>
  )
}

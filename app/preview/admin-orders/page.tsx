"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Bell, CheckCircle2, Undo2 } from "lucide-react"
import { useAdminOrderQueue } from "@/hooks/use-admin-order-queue"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { getOrderDayTabs } from "@/lib/admin-order-queue"
import type { Order } from "@/lib/data"
import { TRAY_ITEMS, TRAY_REQUIRED } from "@/lib/tray-configurator"
import { PreviewAdminMenuButton } from "@/components/admin-orders-preview/preview-admin-shell"
import {
  PreviewOrdersHeader,
  PreviewStatusFilterBar,
  type StatusFilter,
} from "@/components/admin-orders-preview/preview-orders-header"
import { PreviewOrdersWorkspace } from "@/components/admin-orders-preview/preview-orders-workspace"
import { PreviewPrintTicketDialog } from "@/components/admin-orders-preview/preview-print-ticket-dialog"
import { ORDER_STATUS_META } from "@/components/admin-orders-preview/types"
import { useAdminVariation } from "@/components/admin-orders-preview/variations"

const sampleDate = new Date("2026-12-06T10:00:00Z")
const tabs = getOrderDayTabs(sampleDate)

const initialSamples: { day: string; order: Order }[] = [
  {
    day: "0",
    order: {
      id: "demo-2403",
      orderNumber: 2403,
      customerName: "نورة القحطاني",
      customerPhone: "0552403102",
      customerAddress: "الخبر · حي الحزام الذهبي",
      orderType: "delivery",
      items: [
        {
          name: "صينية تقديمات فاخرة",
          nameEn: "Premium Serving Tray",
          quantity: 1,
          price: 300,
          selectedIngredients: [
            "صغير (84 قطعة)",
            ...TRAY_ITEMS.slice(0, TRAY_REQUIRED).map(({ ar, en }) => `${ar}||${en}`),
          ],
        },
      ],
      total: 345,
      status: "pending",
      notes: "تغليف منفصل بدون صوص حار",
      scheduledTime: `${tabs[0].label} - 4:30 م`,
      createdAt: new Date(sampleDate.getTime() - 4 * 60_000),
    },
  },
  {
    day: "0",
    order: {
      id: "demo-2402",
      orderNumber: 2402,
      customerName: "فيصل الدوسري",
      customerPhone: "0508192241",
      customerAddress: "",
      orderType: "pickup",
      items: [
        { name: "سمبوسة جبن", nameEn: "Cheese Samosa", quantity: 12, price: 5 },
        { name: "كبة دجاج مقرمشة", nameEn: "Crispy Chicken Kibbeh", quantity: 12, price: 5 },
      ],
      total: 120,
      status: "preparing",
      notes: "",
      scheduledTime: `${tabs[0].label} - 5:00 م`,
      createdAt: new Date(sampleDate.getTime() - 18 * 60_000),
    },
  },
  {
    day: "0",
    order: {
      id: "demo-2401",
      orderNumber: 2401,
      customerName: "مها السبيعي",
      customerPhone: "0543301874",
      customerAddress: "الدمام · حي الشاطئ",
      orderType: "delivery",
      items: [
        { name: "تمر محشى فاخر", nameEn: "Stuffed Dates", quantity: 1, price: 420 },
      ],
      total: 465,
      status: "ready",
      notes: "الاتصال قبل الوصول بـ 10 دقائق",
      scheduledTime: null,
      createdAt: new Date(sampleDate.getTime() - 42 * 60_000),
    },
  },
  {
    day: "0",
    order: {
      id: "demo-2399",
      orderNumber: 2399,
      customerName: "سارة العتيبي",
      customerPhone: "0559014420",
      customerAddress: "",
      orderType: "pickup",
      items: [
        { name: "ورق عنب بالرمان", nameEn: "Pomegranate Grape Leaves", quantity: 2, price: 75 },
      ],
      total: 150,
      status: "delivered",
      notes: "",
      scheduledTime: `${tabs[0].label} - 1:30 م`,
      createdAt: new Date(sampleDate.getTime() - 125 * 60_000),
    },
  },
  {
    day: "1",
    order: {
      id: "demo-2400",
      orderNumber: 2400,
      customerName: "خالد الغامدي",
      customerPhone: "0567741290",
      customerAddress: "",
      orderType: "pickup",
      items: [
        { name: "ميني شاورما", nameEn: "Mini Shawarma", quantity: 20, price: 5 },
      ],
      total: 100,
      status: "pending",
      notes: "تجهيز قبل الموعد بربع ساعة",
      scheduledTime: `${tabs[1].label} - 2:00 م`,
      createdAt: sampleDate,
    },
  },
]

interface StatusToast {
  orderId: string
  orderNumber: number
  previousStatus: Order["status"]
  nextStatus: Order["status"]
}

export default function AdminOrdersPreview() {
  const { theme } = useAdminVariation()
  const sampleOrders = useRef(initialSamples)
  const failNextRefresh = useRef(false)
  const onInsert = useRef<((order: Order) => void) | null>(null)
  const [simulatedCount, setSimulatedCount] = useState(0)
  const [statusOverrides, setStatusOverrides] = useState<Record<string, Order["status"]>>({})
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [ticket, setTicket] = useState<Order | null>(null)
  const [feedback, setFeedback] = useState<Partial<Record<string, PrintFeedback>>>({})
  const [statusToast, setStatusToast] = useState<StatusToast | null>(null)
  const [incomingOrderToast, setIncomingOrderToast] = useState<Order | null>(null)
  const statusToastTimer = useRef<number | undefined>(undefined)
  const incomingToastTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => {
      window.clearTimeout(statusToastTimer.current)
      window.clearTimeout(incomingToastTimer.current)
    }
  }, [])

  const source = useMemo(
    () => ({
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
        return () => {
          onInsert.current = null
        }
      },
    }),
    [],
  )

  const handleNewOrderAlert = useCallback((order: Order) => {
    setIncomingOrderToast(order)
    window.clearTimeout(incomingToastTimer.current)
    incomingToastTimer.current = window.setTimeout(() => setIncomingOrderToast(null), 5000)
  }, [])

  const queue = useAdminOrderQueue({
    source,
    initialDate: sampleDate,
    onNewOrder: handleNewOrderAlert,
  })
  const { dayFilter, selectDay } = queue

  // Apply optimistic status changes so staff see instant feedback without flicker
  const hydratedOrders = useMemo(
    () =>
      queue.orders.map((order) =>
        statusOverrides[order.id] ? { ...order, status: statusOverrides[order.id] } : order,
      ),
    [queue.orders, statusOverrides],
  )

  const statusCounts = useMemo<Record<StatusFilter, number>>(() => {
    const counts: Record<StatusFilter, number> = {
      all: hydratedOrders.length,
      pending: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
    }
    for (const order of hydratedOrders) {
      counts[order.status] = (counts[order.status] ?? 0) + 1
    }
    return counts
  }, [hydratedOrders])

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return hydratedOrders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false
      if (!q) return true
      const numberMatch = String(order.orderNumber).includes(q.replace(/^#/, ""))
      const nameMatch = order.customerName.toLowerCase().includes(q)
      const areaMatch = order.customerAddress.toLowerCase().includes(q)
      const itemMatch = order.items.some(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          (item.nameEn?.toLowerCase().includes(q) ?? false),
      )
      return numberMatch || nameMatch || areaMatch || itemMatch
    })
  }, [hydratedOrders, statusFilter, searchQuery])

  const handleStatusChange = useCallback(
    (orderId: string, nextStatus: Order["status"]) => {
      const target = hydratedOrders.find((order) => order.id === orderId)
      if (!target || target.status === nextStatus) return

      const previousStatus = target.status
      sampleOrders.current = sampleOrders.current.map((entry) =>
        entry.order.id === orderId
          ? { ...entry, order: { ...entry.order, status: nextStatus } }
          : entry,
      )
      setStatusOverrides((prev) => ({ ...prev, [orderId]: nextStatus }))

      setStatusToast({
        orderId,
        orderNumber: target.orderNumber,
        previousStatus,
        nextStatus,
      })
      window.clearTimeout(statusToastTimer.current)
      statusToastTimer.current = window.setTimeout(() => setStatusToast(null), 4000)
    },
    [hydratedOrders],
  )

  const handleUndoStatus = () => {
    if (!statusToast) return
    const { orderId, previousStatus } = statusToast
    sampleOrders.current = sampleOrders.current.map((entry) =>
      entry.order.id === orderId
        ? { ...entry, order: { ...entry.order, status: previousStatus } }
        : entry,
    )
    setStatusOverrides((prev) => ({ ...prev, [orderId]: previousStatus }))
    setStatusToast(null)
    window.clearTimeout(statusToastTimer.current)
  }

  function addSampleOrder() {
    const nextIdx = simulatedCount + 1
    const nextNumber = 2403 + nextIdx
    const order: Order = {
      id: `demo-${nextNumber}`,
      orderNumber: nextNumber,
      customerName: nextIdx === 1 ? "ريم الشمري" : `عميل تجريبي ${nextIdx}`,
      customerPhone: "0531189042",
      customerAddress: "الظهران · حي الدوحة",
      orderType: nextIdx % 2 === 1 ? "delivery" : "pickup",
      items: [
        { name: "بوكس سمبوسة مشكل", nameEn: "Mixed Samosa Box", quantity: 2, price: 65 },
        { name: "ميني شاورما", nameEn: "Mini Shawarma", quantity: 10, price: 5 },
      ],
      total: 180,
      status: "pending",
      notes: "توصيل سريع للمجلس",
      scheduledTime: `${tabs[0].label} - 5:30 م`,
      createdAt: new Date(),
    }
    sampleOrders.current = [{ day: "0", order }, ...sampleOrders.current]
    setSimulatedCount(nextIdx)
    if (dayFilter !== "0" && dayFilter !== "all") {
      selectDay("0")
    }
    onInsert.current?.(order)
  }

  function simulateFailure() {
    failNextRefresh.current = true
    queue.refresh()
  }

  return (
    <div dir="rtl" className="min-h-dvh transition-colors duration-200" style={{ background: theme.canvas, color: theme.ink }}>
      {/* Incoming New Order Dynamic-Island-Style Alert Pill */}
      {incomingOrderToast ? (
        <div
          role="status"
          className="fixed inset-x-4 top-3 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-full px-4 py-2.5 shadow-2xl motion-safe:animate-drop-in"
          style={{
            background: theme.isDark ? "#F5F5F7" : theme.ink,
            color: theme.isDark ? "#000000" : "#FFFFFF",
            marginTop: "env(safe-area-inset-top)",
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-full text-white"
              style={{ background: theme.accent }}
            >
              <Bell aria-hidden="true" className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold leading-tight">
                وصل طلب جديد <span dir="ltr" className="font-admin-mono">#{incomingOrderToast.orderNumber}</span>
              </p>
              <p className="truncate text-[12px] opacity-75">{incomingOrderToast.customerName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedOrderId(incomingOrderToast.id)
              setIncomingOrderToast(null)
            }}
            className="min-h-[36px] shrink-0 rounded-full px-3.5 text-[12.5px] font-semibold transition-opacity hover:opacity-90"
            style={{
              background: theme.isDark ? "#000000" : "#FFFFFF",
              color: theme.isDark ? "#FFFFFF" : theme.ink,
            }}
          >
            فتح الطلب
          </button>
        </div>
      ) : null}

      {/* Ultra-Minimal Sticky Header */}
      <PreviewOrdersHeader
        tabs={queue.filterTabs}
        day={dayFilter}
        onSelectDay={(nextDay) => {
          selectDay(nextDay)
          setSelectedOrderId(null)
        }}
        count={queue.loading ? undefined : queue.count}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        refreshing={queue.refreshing}
        updatedAt={queue.updatedAt}
        loadError={queue.loadError}
        onRefresh={queue.refresh}
        onSimulateNewOrder={addSampleOrder}
        onSimulateFailure={simulateFailure}
        simulatedOrdersAdded={simulatedCount}
        menu={<PreviewAdminMenuButton />}
      />

      {/* Main Orders Feed */}
      <main className="mx-auto max-w-[1160px] px-4 pb-12 pt-3.5 sm:px-8">
        <PreviewStatusFilterBar
          statusFilter={statusFilter}
          onSelectStatusFilter={setStatusFilter}
          statusCounts={statusCounts}
        />
        {queue.loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="جاري تحميل الطلبات">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-36 animate-pulse p-4"
                style={{
                  background: theme.surface,
                  borderRadius: theme.cardRadius,
                  boxShadow: theme.cardShadow,
                }}
              >
                <div className="flex justify-between">
                  <div className="h-4 w-20 rounded-full" style={{ background: theme.surfaceSoft }} />
                  <div className="h-4 w-12 rounded-full" style={{ background: theme.surfaceSoft }} />
                </div>
                <div className="mt-3 h-5 w-40 rounded-lg" style={{ background: theme.surfaceSoft }} />
                <div className="mt-3 h-9 w-full rounded-xl" style={{ background: theme.surfaceSoft }} />
              </div>
            ))}
          </div>
        ) : (
          <PreviewOrdersWorkspace
            orders={filteredOrders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={(order) => setSelectedOrderId(order?.id ?? null)}
            onPrint={setTicket}
            onStatusChange={handleStatusChange}
            undoToast={statusToast}
            onUndoStatus={handleUndoStatus}
            printFeedback={feedback}
            splitCompleted={statusFilter === "all"}
            emptyMessage={
              searchQuery.trim()
                ? `لا توجد نتائج للبحث "${searchQuery.trim()}"`
                : statusFilter !== "all"
                  ? `لا توجد طلبات بحالة "${ORDER_STATUS_META[statusFilter].label}"`
                  : "لا توجد طلبات في هذا اليوم"
            }
            onResetFilters={
              statusFilter !== "all" || searchQuery.trim()
                ? () => {
                    setStatusFilter("all")
                    setSearchQuery("")
                  }
                : undefined
            }
          />
        )}
      </main>

      {/* Status Update Confirmation Pill with 1-Tap Undo (list view) */}
      {statusToast && !selectedOrderId ? (
        <div
          role="status"
          className="fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-full px-4 py-2.5 shadow-xl sm:bottom-6"
          style={{
            background: theme.isDark ? "#F5F5F7" : theme.ink,
            color: theme.isDark ? "#000000" : "#FFFFFF",
          }}
        >
          <div className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" style={{ color: theme.green }} />
            <span className="truncate">
              تم تحديث <span dir="ltr" className="font-admin-mono">#{statusToast.orderNumber}</span> إلى{" "}
              {ORDER_STATUS_META[statusToast.nextStatus].label}
            </span>
          </div>
          <button
            type="button"
            onClick={handleUndoStatus}
            className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-3 text-[12px] font-semibold transition-opacity active:opacity-70"
            style={{
              background: theme.isDark ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.16)",
            }}
          >
            <Undo2 aria-hidden="true" className="size-3.5" />
            <span>تراجع</span>
          </button>
        </div>
      ) : null}

      {/* Bilingual Arabic + English Kitchen Ticket Print Preview */}
      <PreviewPrintTicketDialog
        order={ticket}
        onClose={() => setTicket(null)}
        onConfirmPrint={(printedOrder) => {
          setFeedback((previous) => ({ ...previous, [printedOrder.id]: { status: "sent" } }))
          setTicket(null)
        }}
      />
    </div>
  )
}

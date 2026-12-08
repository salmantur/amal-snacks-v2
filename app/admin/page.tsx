"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { AlertTriangle, ChevronDown } from "lucide-react"
import { type Order } from "@/lib/data"
import { fetchFailedOrders, resolveFailedOrder, type FailedOrder } from "@/lib/orders"
import { ORDERS_POLL_INTERVAL_MS, useAdminOrderQueue } from "@/hooks/use-admin-order-queue"
import { AdminOrderQueueStatus } from "@/components/admin-order-queue-status"
import { printOrder } from "@/lib/print-order-client"
import { usePrinterConfig } from "@/hooks/use-printer-config"
import { OrderCard } from "@/components/order-card"
import { OrderDetailPanel } from "@/components/order-detail-panel"
import type { PrintFeedback } from "@/components/order-print-feedback"
import { InvoiceModal } from "@/components/invoice-modal"
import { AdminMenuButton } from "./admin-shell"
import { cn } from "@/lib/utils"
import { ORDER_PAGE_SIZE } from "@/lib/admin-order-queue"

function failedOrderReasonLabel(reason: string): string {
  if (reason === "rate_limited") return "تم رفض الطلب مؤقتًا (عدد كبير من الطلبات في وقت قصير)"
  if (reason === "invalid_payload") return "بيانات الطلب غير مكتملة أو غير صحيحة"
  if (reason.startsWith("unknown_menu_item")) return "أحد الأصناف لم يعد متوفرًا في القائمة"
  if (reason === "invalid_delivery_area") return "منطقة التوصيل لم تعد صالحة"
  if (reason === "menu_load_failed") return "تعذر تحميل أسعار القائمة"
  if (reason.startsWith("db_insert_failed")) return "خطأ في حفظ الطلب في قاعدة البيانات"
  return reason
}

export default function AdminOrdersPage() {
  const [newOrderAlert, setNewOrderAlert] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const alertTimer = useRef<number | undefined>(undefined)

  const handleNewOrder = useCallback(() => {
    setNewOrderAlert(true)
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => {})
    }
    window.clearTimeout(alertTimer.current)
    alertTimer.current = window.setTimeout(() => setNewOrderAlert(false), 2500)
  }, [])

  useEffect(() => () => window.clearTimeout(alertTimer.current), [])

  const {
    orders, loading, refreshing, loadError, updatedAt, count,
    dayFilter, selectDay, page, setPage, filterTabs, refresh,
  } = useAdminOrderQueue({ onNewOrder: handleNewOrder })

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [printFeedback, setPrintFeedback] = useState<Partial<Record<string, PrintFeedback>>>({})
  const printingOrders = useRef(new Set<string>())
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null)
  const { config: printerConfig, saveConfig: savePrinterConfig } = usePrinterConfig()

  const [failedOrders, setFailedOrders] = useState<FailedOrder[]>([])
  const [failedOrdersPanelOpen, setFailedOrdersPanelOpen] = useState(false)
  const unresolvedFailedOrders = useMemo(
    () => failedOrders.filter((f) => !f.resolved),
    [failedOrders]
  )

  const refreshFailedOrders = useCallback(async () => {
    try {
      const data = await fetchFailedOrders()
      setFailedOrders(data)
    } catch (error) {
      console.error("Failed to load failed-orders log", error)
    }
  }, [])

  useEffect(() => {
    void refreshFailedOrders()
    const refreshWhenVisible = () => { if (!document.hidden) void refreshFailedOrders() }
    const intervalId = window.setInterval(refreshWhenVisible, ORDERS_POLL_INTERVAL_MS)
    document.addEventListener("visibilitychange", refreshWhenVisible)
    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener("visibilitychange", refreshWhenVisible)
    }
  }, [refreshFailedOrders])

  const handleResolveFailedOrder = async (id: string) => {
    setFailedOrders((prev) => prev.map((f) => (f.id === id ? { ...f, resolved: true } : f)))
    const { error } = await resolveFailedOrder(id)
    if (error) {
      setFailedOrders((prev) => prev.map((f) => (f.id === id ? { ...f, resolved: false } : f)))
      window.alert(`تعذر تعليم الطلب كمُعالَج، حاول مرة أخرى (${error})`)
    }
  }

  const handlePrint = useCallback(async (order: Order) => {
    const inFlight = printingOrders.current
    if (inFlight.has(order.id)) return
    inFlight.add(order.id)
    setPrintFeedback((previous) => ({ ...previous, [order.id]: { status: "printing" } }))

    try {
      await printOrder(order, { ip: printerConfig.ip })
      setPrintFeedback((previous) => ({ ...previous, [order.id]: { status: "sent" } }))
    } catch (err) {
      const message = err instanceof Error && err.message ? err.message : "فشل الاتصال بالطابعة"
      setPrintFeedback((previous) => ({ ...previous, [order.id]: { status: "error", message } }))
    } finally {
      inFlight.delete(order.id)
    }
  }, [printerConfig.ip])

  return (
    <>
      <audio ref={audioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2teleGZwzOrl0LFwRD9iq+Xx8duSQAYvh9vw+/zhok4bG33Q6Pn/+eapV0M+cLzg8P/+9u64cTg5eMDg8f7+9O++fUMvZ7be9P/96fLMj0MjV6rc8v7+5u3SlGFDM2Cp4fH++OTt2aFzTSlbqNvx/vjh7d+rfFwyU57W7v/64+zisYRkNUSRzun//eDq5buPc0Y+hMPl/v3c5ufAmoJXOHi72/v92uLnyqKPZTtqr9P4/trg5tGtm3REXaLK8v7Z3eTYuKh/ST5rr9Ly/tjb4tzDtJNfPmau0PD+1tnf4M3AoHhEP2iv0PD91dbd5NXJq4JMPWWt0PD91NTb5trQtI1UPWSuzfD909Pa5+DXv5xiP2Ss0O/809HX5+Te0MJzQl2ny+/9z87U6Ojl2s2CRlihxu390c3S6Ovq4NiXTFCXvOz8z8vQ5+3v6eTglVdLkbbm+szIzePv8+7s6apkR4OqrOrIxcne8fb07u+7dUx3l6bjxcPF2fP6+PT11od0Wmahz8XBwdXy/v338N2dg29SYJLCwb+/0fP///nz5q+Wf2xXYo64v7+/y+/////579+7pI53ZmV3qLm9vsPQ7P7///zz6se4rJaEeHNxlam2ur7E0On6///68+nXyrq0ppqMg3t3fZamsbW6wMnX6vr//fXp3NPJwbuwpZuQh4F+gI6cpq+2vcTM1eLy/v3x5NvTzca/ubKroZiPiIWDhouXoqq0vMPKz9bh7vj89uvf19HOyMS+t7GsppyTi4eFhomSmqSvuMDIzdLZ4+v2+/Pn3dXPy8bBvLazrKiflo+KhoaIjZainrG7w8rQ1t3l7vf78ePZ0szIw7+6trKuqaOdlo+LiYmMkJmjrri/xs3T2eHo8Pn67+TZ0s7Jxb+7t7OvrqqmoJqUj4uKi42SnKewtb3EytHX3+bt9vnu49nSzMnFwLy4tK+sqKSfm5aPjYuLjZGYoKmyusDGzNLZ4Ofs9frw5dzVz8vGwr66trKuqqainJeRjo2MjpGXn6iwuL/Gys/W3eTo8Pf67OLa1M/Lxr+8uLSwr6ynop2YlJCOjY6RlZyjq7O6wcfN0djf5u3z+PHn39nTz8rFwLy4tLCsqaWgnZiUkI6Oj5KYn6ess7q/xs3P1dri5+3y9O7m4NjSzcnFv7u3sq6rp6OgnZmVkpCPkJOXnaOqsLe9xMrP1Nrf5u3y9O/n4dvVz8rFwLq3s6+rp6OgnJiVkpCQkZSZnqSqsLe+w8nO09je5Ors8/Tu5+Hb1c/KxL65tLCsqKSgnZmVko+QkZSYnqSqs7e+w8jO0tfe5Ors8vPu5+Hb1c/KxL65tLCsqKSgnZmVkpCQkZSYnqSqsLe9w8jO0tfe5Onr8vPu5+Dc1tDKxL65tLCsqKSgnJmVkpCQkZSYnqSqsLe9w8jN0tfe5Onr8fLu5+Dc1tDKxL65tLCsp6SgnJmVkpCQkZSYnqOqsLa9w8jN0tbd5Onr8fLu5uDc1tDKxL65tK+sp6SgnJmVkpCQkZSYnqOpsLa9wsjN0tXd5Onr8fHu5uDb1tDKxL64tK+sp6OgnJmVko+PkZSYnqOpsLa8wsjN0tXc5Ojr8fHu5uDb1c/JxL64s6+sp6OgnJiVko+PkZSYnaOpsLa8wsfM0dXc5Ojr8PHt5uDb1c/JxL64s6+rp6OgnJiVko+PkZOYnaOpsLW8wsfM0dXc4+jr8PHt5d/a1c/JxL64s6+rpqKfnJiVko+PkJOXnaOosbW8wsfM0dXc4+jr8PHt5d/a1c/Jw764s6+rpqKfnJiUkY+OkJOXnaOosLW7wsfL0NXc4+jr7/Ht5d/a1M/Jw724sq6rpqKenJiUkY+OkJOXnKOosLW7wsbL0NTc4ujq7/Ds5d/a1M/Jw724sq6rpqKenJiUkY6OkJOXnKKnsLW7wsbL0NTb4ujq7/Ds5N/Z1M7Iw724sq6qpqGenJeUkY6NkJOWnKKnr7W7wsbK0NTb4ujq7+/s5N/Z1M7Iwr24sq6qpqGenJeUkY6NkJOWnKKnr7S7wMbKz9Pb4efp7+/s5N7Z1M7Iwr24sa6qpaGenJeUkI6NkJOWm6Knr7S6wMbKz9Pa4efp7+/r5N7Y087Hwr24sa6qpaGenJeUkI6NkJOWm6GnrrS6wMXKz9Pa4Ofp7u7r5N7Y087Hwr24sa6qpaGenJeUkI6NkJOWm6GnrrS6wMXJztPa4Ofp7u7r49/YD87Hwr24sa6qpaGenJeUkI6NkJOWm6GnrrS5wMXJztLZ4Obp7u3r493Xz8zGwby3sa6ppaCdm5eUkI6NkJOWm6CmrrO5wMXJztLZ3+bo7e3r493Xz8zGwLy3sa6ppaCdm5eUkI2NkJKVm6CmrrO5v8XJzdLZ3+bo7e3q493X0MzGwLy3sa2ppaCdm5aUkI2Nj5KVm6CmrbO5v8TJzdLY3+bo7ezq493X0MvGwLy3sK2po5+dm5aUkI2Nj5KVmqClrbO4v8TIzNHY3uXn7ezq4t3X0MvFwLy2sK2po5+dmpaTkI2Nj5KVmqClrbK4v8TIzNHY3uXn7ezq4t3W0MvFv7u2sK2oo5+dmpaTkI2Mj5KVmqClrLK4vsPI" type="audio/wav" />
      </audio>

      {newOrderAlert ? (
        <div className="fixed left-4 right-4 top-4 z-50 rounded-2xl bg-admin-ink p-4 text-white shadow-xl md:left-auto md:w-96">
          <p className="font-bold">طلب جديد</p>
          <p className="text-sm opacity-90">تم استقبال طلب جديد في لوحة الطلبات</p>
        </div>
      ) : null}

      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-admin-border-soft bg-admin-header px-4 py-3 sm:px-8">
        <div className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={dayFilter === tab.key}
              onClick={() => selectDay(tab.key)}
              className={cn(
                "flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-3.5 py-2 font-sans text-[13px] font-semibold transition-colors",
                dayFilter === tab.key ? "bg-admin-ink text-white" : "text-admin-muted hover:bg-black/5"
              )}
            >
              {tab.label}
              {dayFilter === tab.key && !loading && !loadError && <span className="font-admin-mono text-[11px] opacity-60">{count}</span>}
            </button>
          ))}
        </div>
        <AdminMenuButton />
      </div>

      <div className="mx-auto max-w-[1600px] px-4 pb-16 pt-7 sm:px-8">
        {unresolvedFailedOrders.length > 0 ? (
          <div className="mb-4 overflow-hidden rounded-2xl border border-red-200 bg-red-50">
            <button
              type="button"
              onClick={() => setFailedOrdersPanelOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-right"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-500" />
                <span className="text-sm font-bold text-red-700">
                  {unresolvedFailedOrders.length} طلب لم يتم حفظه — راجع واتساب للتأكد منه
                </span>
              </div>
              <ChevronDown
                className={cn("h-4 w-4 text-red-500 transition-transform", failedOrdersPanelOpen && "rotate-180")}
              />
            </button>
            {failedOrdersPanelOpen ? (
              <div className="divide-y divide-red-100 border-t border-red-200">
                {unresolvedFailedOrders.map((f) => (
                  <div key={f.id} className="flex items-start justify-between gap-3 px-4 py-3 text-right text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900">
                        {f.customerName || "بدون اسم"}
                        {f.customerPhone ? ` · ${f.customerPhone}` : ""}
                      </p>
                      <p className="mt-0.5 text-gray-500">{failedOrderReasonLabel(f.reason)}</p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {f.createdAt.toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleResolveFailedOrder(f.id)}
                      className="shrink-0 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-100"
                    >
                      تم الحل
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <AdminOrderQueueStatus updatedAt={updatedAt} error={loadError} refreshing={refreshing} onRefresh={refresh} />
        {loading ? (
          <div className="py-16 text-center">
            <p className="text-admin-muted">جاري تحميل الطلبات...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-admin-muted">{loadError && !updatedAt ? "قائمة الطلبات غير متاحة حاليًا" : "لا توجد طلبات"}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,320px),1fr))] gap-5">
              {orders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onOpen={setSelectedOrder}
                  onPrint={handlePrint}
                  onInvoice={setInvoiceOrder}
                  printFeedback={printFeedback[order.id]}
                />
              ))}
            </div>
          </>
        )}
        {!loading && count > ORDER_PAGE_SIZE && (
          <nav aria-label="صفحات الطلبات" className="mt-6 flex items-center justify-center gap-4 text-sm">
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">السابق</button>
            <span>{page + 1} / {Math.ceil(count / ORDER_PAGE_SIZE)}</span>
            <button type="button" disabled={(page + 1) * ORDER_PAGE_SIZE >= count} onClick={() => setPage(page + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">التالي</button>
          </nav>
        )}
      </div>

      <OrderDetailPanel
        order={selectedOrder}
        onOpenChange={(open) => {
          if (!open) setSelectedOrder(null)
        }}
        onPrint={handlePrint}
        onInvoice={setInvoiceOrder}
        printFeedback={selectedOrder ? printFeedback[selectedOrder.id] : undefined}
        printerIp={printerConfig.ip}
        onSavePrinterIp={(ip) => void savePrinterConfig({ ip })}
      />

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />
    </>
  )
}

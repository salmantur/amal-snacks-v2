import { createClient } from "@/lib/supabase/client"
import type { Order } from "@/lib/data"
import { getOrderDayFilter, ORDER_PAGE_SIZE } from "@/lib/admin-order-queue"

interface FetchOrdersOptions {
  days?: number
  maxRecords?: number
}

type OrderItemRow = {
  name?: string
  nameEn?: string
  name_en?: string
  quantity?: number
  price?: number
  selectedIngredients?: string[]
}

export interface NewOrderPayload {
  customerName: string
  customerPhone: string
  customerArea: string
  orderType: "delivery" | "pickup"
  items: { name: string; nameEn?: string; quantity: number; price: number; selectedIngredients?: string[] }[]
  subtotal: number
  deliveryFee: number
  total: number
  notes: string
  scheduledTime: string | null
}

// Save a new order to Supabase and return the order number
export async function saveOrder(payload: NewOrderPayload): Promise<{ orderNumber: number; id: string } | null> {
  const supabase = createClient()

  const { data, error } = await supabase
    .from("orders")
    .insert({
      customer_name: payload.customerName,
      customer_phone: payload.customerPhone,
      customer_area: payload.customerArea,
      order_type: payload.orderType,
      items: payload.items,
      subtotal: payload.subtotal,
      delivery_fee: payload.deliveryFee,
      total: payload.total,
      notes: payload.notes,
      scheduled_time: payload.scheduledTime,
      status: "pending",
    })
    .select("id, order_number")
    .single()

  if (error) {
    console.error("Failed to save order:", error)
    return null
  }

  return { orderNumber: data.order_number, id: data.id }
}

// Log a checkout attempt that failed to save, so staff can see it
// in the dashboard and cross-check WhatsApp for that order.
export async function logFailedOrder(entry: {
  reason: string
  statusCode?: number
  customerName?: string
  customerPhone?: string
  customerArea?: string
  orderType?: string
  items?: unknown
  rawPayload?: unknown
}): Promise<void> {
  try {
    const supabase = createClient()
    await supabase.from("failed_orders").insert({
      reason: entry.reason,
      status_code: entry.statusCode ?? null,
      customer_name: entry.customerName ?? null,
      customer_phone: entry.customerPhone ?? null,
      customer_area: entry.customerArea ?? null,
      order_type: entry.orderType ?? null,
      items: entry.items ?? null,
      raw_payload: entry.rawPayload ?? null,
    })
  } catch (error) {
    console.error("Failed to log failed order:", error)
  }
}

export interface FailedOrder {
  id: string
  createdAt: Date
  reason: string
  statusCode: number | null
  customerName: string | null
  customerPhone: string | null
  customerArea: string | null
  orderType: string | null
  items: unknown
  rawPayload: unknown
  resolved: boolean
}

export async function fetchFailedOrders(limit = 100): Promise<FailedOrder[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("failed_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) {
    throw new Error(`Unable to load failed orders: ${error.message}`)
  }

  return (data ?? []).map((row: any) => ({
    id: row.id,
    createdAt: new Date(row.created_at),
    reason: row.reason,
    statusCode: row.status_code ?? null,
    customerName: row.customer_name ?? null,
    customerPhone: row.customer_phone ?? null,
    customerArea: row.customer_area ?? null,
    orderType: row.order_type ?? null,
    items: row.items ?? null,
    rawPayload: row.raw_payload ?? null,
    resolved: Boolean(row.resolved),
  }))
}

export async function resolveFailedOrder(id: string): Promise<{ error: string | null }> {
  const supabase = createClient()
  const { error } = await supabase.from("failed_orders").update({ resolved: true }).eq("id", id)
  return { error: error ? error.message : null }
}

// Fetch recent orders with a configurable history window.
export async function fetchRecentOrders(options: FetchOrdersOptions = {}): Promise<Order[]> {
  const supabase = createClient()
  const days = options.days ?? 30
  const maxRecords = Math.max(1, options.maxRecords ?? 500)
  const pageSize = Math.min(1000, maxRecords)
  const rows: any[] = []
  const since = Number.isFinite(days)
    ? new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
    : null

  for (let from = 0; from < maxRecords; from += pageSize) {
    let query = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, Math.min(from + pageSize - 1, maxRecords - 1))

    if (since) {
      query = query.gte("created_at", since)
    }

    const { data, error } = await query

    if (error) {
      throw new Error(`Unable to load orders: ${error.message}`)
    }

    if (!data?.length) {
      break
    }

    rows.push(...data)

    if (data.length < pageSize) {
      break
    }
  }

  const orders: Order[] = []
  for (const row of rows) {
    const order = dbRowToOrder(row)
    if (order) {
      orders.push(order)
      continue
    }

    console.warn("Skipping malformed order row", row)
  }

  return orders
}

export async function fetchAdminOrderPage(date: Date | null, includeUnscheduled: boolean, page: number, orderNumber: number | null = null) {
  let query = createClient().from("orders").select("*", { count: "exact" })
  if (orderNumber !== null) {
    query = query.eq("order_number", orderNumber)
  } else {
    const since = new Date(Date.now() - 365 * 86_400_000).toISOString()
    query = query.gte("created_at", since)
    if (date) query = query.or(getOrderDayFilter(date, includeUnscheduled))
  }

  const start = page * ORDER_PAGE_SIZE
  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(start, start + ORDER_PAGE_SIZE - 1)
  if (error) throw new Error(error.message)
  return { orders: (data ?? []).map(dbRowToOrder).filter((order): order is Order => order !== null), count: count ?? 0 }
}

// Subscribe to new orders in real-time
export function subscribeToOrders(
  onNewOrder: (order: Order) => void,
  onStatusUpdate: (id: string, status: Order["status"]) => void
) {
  const supabase = createClient()

  const channel = supabase
    .channel("orders-realtime")
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "orders" },
      (payload) => {
        const order = dbRowToOrder(payload.new)
        if (order) {
          onNewOrder(order)
          return
        }

        console.warn("Skipping malformed realtime order payload", payload.new)
      }
    )
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "orders" },
      (payload) => {
        onStatusUpdate(payload.new.id, payload.new.status)
      }
    )
    .subscribe()

  return () => { supabase.removeChannel(channel) }
}

export function dbRowToOrder(row: any): Order | null {
  if (!row || typeof row !== "object") return null

  const rawItems: unknown[] = Array.isArray(row.items) ? row.items : []
  const createdAt = new Date(row.created_at)
  if (!row.id || !Number.isFinite(Number(row.order_number)) || Number.isNaN(createdAt.getTime())) {
    return null
  }

  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerPhone: row.customer_phone ?? "",
    customerAddress: row.customer_area ?? "",
    orderType: row.order_type === "pickup" ? "pickup" : "delivery",
    items: rawItems
      .filter((item: unknown): item is OrderItemRow => Boolean(item && typeof item === "object"))
      .map((item: OrderItemRow) => ({
        name: String(item.name ?? ""),
        quantity: Number(item.quantity) || 0,
        price: Number(item.price) || 0,
        nameEn: item.nameEn || item.name_en || "",
        selectedIngredients: Array.isArray(item.selectedIngredients) ? item.selectedIngredients : [],
      }))
      .filter((item: { name: string; quantity: number }) => item.name && item.quantity > 0),
    total: Number(row.total) || 0,
    status: row.status === "preparing" || row.status === "ready" || row.status === "delivered" ? row.status : "pending",
    notes: row.notes ?? "",
    scheduledTime: row.scheduled_time ?? null,
    createdAt,
  }
}

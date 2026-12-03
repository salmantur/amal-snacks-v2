import { createClient } from "@/lib/supabase/server"
import { buildOrderHistoryCsv, type ExportOrderRow } from "@/lib/order-history-csv"

import { buildOrderHistorySummary } from "@/lib/order-history-summary"

const PAGE_SIZE = 500
const COLUMNS = "id,order_number,created_at,status,order_type,subtotal,delivery_fee,total,items"
const PRIVATE_RESPONSE = { "Cache-Control": "private, no-store" }

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return new Response("سجّل الدخول لتحميل سجل الطلبات.", { status: 401, headers: PRIVATE_RESPONSE })
  }

  const rows: ExportOrderRow[] = []
  const ids = new Set<string>()
  let expected = 0
  do {
    const start = rows.length
    const { data, count, error } = await supabase.from("orders")
      .select(COLUMNS, start === 0 ? { count: "exact" } : undefined)
      .order("order_number", { ascending: true })
      .order("id", { ascending: true })
      .range(start, start + PAGE_SIZE - 1)

    if (start === 0) expected = count ?? -1
    if (error || !data || expected < 0 || (data.length === 0 && start < expected)) {
      return new Response("تعذر تحميل سجل الطلبات. حاول مرة أخرى.", { status: 503, headers: PRIVATE_RESPONSE })
    }

    for (const row of (data as ExportOrderRow[]).slice(0, expected - start)) {
      ids.add(row.id)
      rows.push(row)
    }
  } while (rows.length < expected)

  if (ids.size !== expected) {
    return new Response("تغيّر سجل الطلبات أثناء التحميل. حاول مرة أخرى.", { status: 503, headers: PRIVATE_RESPONSE })
  }

  if (new URL(request.url).searchParams.get("format") === "summary") {
    return new Response(buildOrderHistorySummary(rows), {
      headers: { ...PRIVATE_RESPONSE, "Content-Type": "text/plain; charset=utf-8" },
    })
  }

  return new Response(buildOrderHistoryCsv(rows), {
    headers: {
      ...PRIVATE_RESPONSE,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="amal-order-history.csv"',
    },
  })
}

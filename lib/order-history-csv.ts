export interface ExportOrderRow {
  id: string
  order_number: number
  created_at: string
  status: string | null
  order_type: string | null
  subtotal: number | null
  delivery_fee: number | null
  total: number | null
  items: unknown
}

const HEADERS = [
  "order_number", "created_at", "status", "order_type", "subtotal_sar",
  "delivery_fee_sar", "order_total_sar", "items", "total_rows_in_database",
]

function csvCell(value: string | number | null): string {
  const text = String(value ?? "")
  const safeText = typeof value === "string" && /^[\s]*[=+\-@]/.test(text) ? "'" + text : text
  return '"' + safeText.replaceAll('"', '""') + '"'
}

function exportItems(raw: unknown): string {
  if (!Array.isArray(raw)) return "[]"
  return JSON.stringify(raw.flatMap((item: unknown) => {
    if (!item || typeof item !== "object") return []
    const { id, name, quantity, price } = item as Record<string, unknown>
    return [{
      id: typeof id === "string" || typeof id === "number" ? String(id) : null,
      name: typeof name === "string" ? name : null,
      quantity: typeof quantity === "number" || typeof quantity === "string" ? quantity : null,
      unit_price_sar: typeof price === "number" || typeof price === "string" ? price : null,
    }]
  }))
}

export function buildOrderHistoryCsv(rows: ExportOrderRow[]): string {
  const records = rows.map((row) => [
    row.order_number, row.created_at, row.status, row.order_type,
    row.subtotal, row.delivery_fee, row.total, exportItems(row.items), rows.length,
  ].map(csvCell).join(","))
  return "\uFEFF" + [HEADERS.join(","), ...records].join("\r\n") + "\r\n"
}

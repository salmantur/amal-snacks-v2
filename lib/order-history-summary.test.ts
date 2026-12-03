import { expect, it } from "vitest"
import type { ExportOrderRow } from "./order-history-csv"
import { buildOrderHistorySummary } from "./order-history-summary"

it("summarizes saved orders in Riyadh time and separates cancellation and delivery status", () => {
  const order: ExportOrderRow = {
    id: "private-id", order_number: 999999, created_at: "2026-11-30T21:10:00Z",
    status: "delivered", order_type: "delivery", subtotal: 470, delivery_fee: 50, total: 520,
    items: [{ name: "تمر", quantity: "2", customer_name: "Private name" }],
  }
  const summary = buildOrderHistorySummary([
    order,
    { ...order, status: "pending", order_type: "pickup", total: 100, delivery_fee: 0, items: [] },
    { ...order, status: "cancelled", total: 999, items: [{ name: "Cancelled item", quantity: 40 }] },
  ])
  expect(summary).toContain("Date range: 2026-12-01 to 2026-12-01")
  expect(summary).toContain("All saved orders: 3")
  expect(summary).toContain("Non-cancelled orders: 2")
  expect(summary).toContain("Recorded order value: SAR 620.00")
  expect(summary).toContain("Delivered order value: SAR 520.00")
  expect(summary).toContain("Peak ordering hours: 00:00: 2")
  expect(summary).toContain("تمر: 2")
  expect(summary).not.toMatch(/Cancelled item|Private name|private-id|999999/)
})

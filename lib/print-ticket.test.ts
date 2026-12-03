import { describe, expect, it } from "vitest"
import { dbRowToOrder } from "@/lib/orders"
import { buildLines } from "@/lib/print-ticket"
import { TRAY_ITEMS } from "@/lib/tray-configurator"

const traySelections = TRAY_ITEMS.slice(0, 7).map(({ ar, en }) => `${ar}||${en}`)

function ticket(selections: string[]) {
  const order = dbRowToOrder({
    id: "test",
    order_number: 42,
    customer_name: "طلب تجريبي",
    order_type: "pickup",
    created_at: "2026-12-03T09:00:00Z",
    items: [{ name: "صينية تقديمات فاخرة", nameEn: "Mixed Tray", quantity: 2, price: 300, selectedIngredients: selections }],
  })
  expect(order).not.toBeNull()
  return buildLines(order!).map(({ text }) => text)
}

describe("kitchen ticket", () => {
  it.each([
    ["صغير (84 قطعة - 12 من كل صنف)", 12],
    ["وسط (١٠٥ قطعة - ١٥ من كل صنف)", 15],
    ["كبير (140 قطعة - 20 من كل صنف)", 20],
  ])("prints each ingredient and its per-tray count for %s", (size, count) => {
    const lines = ticket([size, ...traySelections])
    expect(lines).toContain("2x  Mixed Tray")
    expect(lines).toContain("صينية تقديمات فاخرة")
    expect(lines).toContain("Items / الأصناف")
    expect(lines).toContain("Time: 12:00 PM / الوقت")
    expect(lines).toContain(`${count} × Potato Samosa`)
    expect(lines).toContain(`${count} × سمبوسة بطاطس`)
    expect(lines.filter((line) => line.startsWith(`${count} × `))).toHaveLength(14)
  })

  it("prints saved options in both languages when the tray size is missing", () => {
    expect(ticket([...traySelections, "صلصة إضافية"])).toEqual(expect.arrayContaining([
      "Potato Samosa", "سمبوسة بطاطس", "صلصة إضافية",
    ]))
  })

  it("uses the menu's English names when legacy tray choices only contain Arabic", () => {
    const lines = ticket(["صغير (84 قطعة)", ...TRAY_ITEMS.slice(0, 7).map(({ ar }) => ar)])
    expect(lines).toContain("12 × Potato Samosa")
  })
})

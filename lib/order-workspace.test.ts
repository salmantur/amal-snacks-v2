import { describe, expect, it } from "vitest"
import { getOrderWorkDate, matchesOrderSearch } from "./order-workspace"

describe("order work date", () => {
  it("uses the Saudi creation date when there is no appointment", () => {
    expect(getOrderWorkDate({ createdAt: new Date("2026-12-02T22:00:00Z"), scheduledTime: null, notes: "" })).toBe("2026-12-03")
  })

  it("places catering on the event date and appointments across the year boundary", () => {
    const createdAt = new Date("2026-12-31T12:00:00Z")
    expect(getOrderWorkDate({ createdAt, scheduledTime: null, notes: "🎉 طلب كاتيرينج\nتاريخ المناسبة: 2027-01-05\nوقت التوصيل: 18:00" })).toBe("2027-01-05")
    expect(getOrderWorkDate({ createdAt, scheduledTime: "غدًا ١ يناير - 4:00 م", notes: "" })).toBe("2027-01-01")
  })
})

it("finds an order by name, number or formatted phone", () => {
  const order = { orderNumber: 1234, customerName: "عميل تجريبي", customerPhone: "050 111 2222" }
  expect(matchesOrderSearch(order, "#١٢٣٤")).toBe(true)
  expect(matchesOrderSearch(order, "تجريبي")).toBe(true)
  expect(matchesOrderSearch(order, "050-111-2222")).toBe(true)
  expect(matchesOrderSearch(order, "9999")).toBe(false)
})

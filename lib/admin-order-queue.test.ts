import { describe, expect, it, vi } from "vitest"
import { getOrderDayFilter, getOrderDayTabs, ORDER_PAGE_SIZE, parseOrderNumber } from "./admin-order-queue"
import { fetchAdminOrderPage } from "./orders"
import { createClient } from "./supabase/client"

vi.mock("./supabase/client", () => ({ createClient: vi.fn() }))

describe("admin order queue", () => {
  const tabs = getOrderDayTabs(new Date("2026-12-31T21:05:00Z"))

  it("builds the next three Saudi calendar dates across midnight", () => {
    expect(tabs.map((tab) => tab.date?.toISOString().slice(0, 10))).toEqual([
      "2027-01-01", "2027-01-02", "2027-01-03", undefined,
    ])
  })

  it("includes null and unrecognized labels only in today's filter", () => {
    const today = getOrderDayFilter(tabs[0].date!, true)
    const tomorrow = getOrderDayFilter(tabs[1].date!, false)
    // Translate the POSIX space class for evaluation by JavaScript's regex engine.
    const patterns = [...today.matchAll(/match\."([^"]+)"/g)].map(([, pattern]) =>
      new RegExp(pattern.replaceAll("[:space:]", "\\s"))
    )
    const matchesToday = (label: string) => patterns[0].test(label) || !patterns[1].test(label)
    expect(today).toContain("scheduled_time.is.null")
    expect(matchesToday("غدًا 1 يناير - مساء")).toBe(true)
    expect(matchesToday("  غدًا   01   يناير  ")).toBe(true)
    expect(matchesToday("اليوم 31 ديسمبر - مساء")).toBe(false)
    expect(matchesToday("بدون موعد")).toBe(true)
    expect(matchesToday("")).toBe(true)
    expect(tomorrow).not.toContain("is.null")
    expect(tomorrow).not.toContain("not.match")
  })

  it("accepts printed order numbers in Western, Arabic, and Persian digits", () => {
    for (const input of ["1234", " #١٢٣٤ ", "۱۲۳۴"]) {
      expect(parseOrderNumber(input)).toBe(1234)
    }
    for (const input of ["", "1234abc", "-1234", "0", "999999999999999999"]) {
      expect(parseOrderNumber(input)).toBeNull()
    }
  })

  it("finds an exact order number across dates without loading the history", async () => {
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      gte: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({
        data: [{ id: "old", order_number: 1234, created_at: "2022-10-01T10:00:00Z", items: [] }],
        count: 1,
        error: null,
      }),
    }
    vi.mocked(createClient).mockReturnValue({ from: () => query } as unknown as ReturnType<typeof createClient>)
    const result = await fetchAdminOrderPage(tabs[0].date, true, 0, 1234)
    expect(result).toMatchObject({ count: 1, orders: [{ id: "old", orderNumber: 1234 }] })
    expect(query.eq).toHaveBeenCalledWith("order_number", 1234)
    expect(query.gte).not.toHaveBeenCalled()
    expect(query.or).not.toHaveBeenCalled()
  })

  it("pages on the server with a stable order, including the history view", async () => {
    const query = {
      select: vi.fn().mockReturnThis(), gte: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(), order: vi.fn().mockReturnThis(),
      range: vi.fn().mockResolvedValue({ data: [], count: 90, error: null }),
    }
    vi.mocked(createClient).mockReturnValue({ from: () => query } as unknown as ReturnType<typeof createClient>)
    expect(await fetchAdminOrderPage(tabs[0].date, true, 0)).toEqual({ orders: [], count: 90 })
    expect(query.or).toHaveBeenCalledOnce()
    expect(query.range).toHaveBeenCalledWith(0, ORDER_PAGE_SIZE - 1)
    await fetchAdminOrderPage(null, false, 2)
    expect(query.or).toHaveBeenCalledOnce()
    expect(query.order.mock.calls.slice(-2)).toEqual([
      ["created_at", { ascending: false }], ["id", { ascending: false }],
    ])
    expect(query.range).toHaveBeenLastCalledWith(2 * ORDER_PAGE_SIZE, 3 * ORDER_PAGE_SIZE - 1)
  })
})

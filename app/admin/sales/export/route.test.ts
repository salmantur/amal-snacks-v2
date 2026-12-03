// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest"
import { createClient } from "@/lib/supabase/server"
import { GET } from "./route"

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }))

describe("admin order history export", () => {
  const exportRequest = new Request("https://example.test/admin/sales/export")
  const getUser = vi.fn()
  const from = vi.fn()

  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(createClient).mockResolvedValue({ auth: { getUser }, from } as unknown as Awaited<ReturnType<typeof createClient>>)
  })

  it("requires sign-in before touching the order table", async () => {
    getUser.mockResolvedValue({ data: { user: null } })
    expect((await GET(exportRequest)).status).toBe(401)
    expect(from).not.toHaveBeenCalled()
  })

  it("exports every page while omitting customer and free-text fields", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "test-user" } } })
    const rows = Array.from({ length: 501 }, (_, i) => ({
      id: "order-" + i,
      order_number: 1000 + i, created_at: "2026-12-03T10:00:00Z",
      order_type: "pickup", status: "delivered", subtotal: 50, delivery_fee: 0, total: 50,
      customer_name: "private fixture",
      items: [{ id: 82, name: 'طبق "تجريبي"', quantity: 1, price: 50, selectedIngredients: ["private note"] }],
    }))
    const query = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn().mockImplementation((start, end) => ({ data: rows.slice(start, end + 1), count: rows.length })),
    }
    from.mockReturnValue(query)
    const response = await GET(exportRequest)
    const body = await response.text()
    expect(response.status).toBe(200)
    expect(response.headers.get("Content-Disposition")).toContain("amal-order-history.csv")
    expect(response.headers.get("Cache-Control")).toBe("private, no-store")
    expect(query.range.mock.calls).toEqual([[0, 499], [500, 999]])
    expect(query.select.mock.calls[0][0]).not.toMatch(/customer|notes/)
    expect(body.trim().split("\r\n")).toHaveLength(502)
    expect(body).toContain('"1500","2026-12-03T10:00:00Z"')
    expect(body).toContain("طبق")
    expect(body).not.toContain("private")

    const summaryRequest = new Request(exportRequest.url + "?format=summary")
    const summaryResponse = await GET(summaryRequest)
    expect(summaryResponse.headers.get("Content-Type")).toContain("text/plain")
    expect(summaryResponse.headers.get("Cache-Control")).toBe("private, no-store")
    const summary = await summaryResponse.text()
    expect(summary).toContain("All saved orders: 501")
    expect(summary).toContain('طبق "تجريبي": 501')
    expect(summary).not.toContain("private")
    expect(summary).not.toContain("1500")
  })

  it("returns an error rather than a partial download when the second query fails", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "test-user" } } })
    const query = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnThis(),
      range: vi.fn()
        .mockResolvedValueOnce({ count: 2, data: [{ id: "one" }], error: null })
        .mockResolvedValueOnce({ data: null, error: { message: "Unavailable" } }),
    }
    from.mockReturnValue(query)
    const response = await GET(exportRequest)
    expect(response.status).toBe(503)
    expect(response.headers.get("Content-Disposition")).toBeNull()
  })
})

import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, expect, it, vi } from "vitest"
import type { Order } from "@/lib/data"
import AdminOrdersPage from "./page"

const { fetchRecentOrders } = vi.hoisted(() => ({ fetchRecentOrders: vi.fn() }))
vi.mock("@/lib/orders", () => ({
  fetchRecentOrders,
  fetchFailedOrders: vi.fn(async () => []),
  subscribeToOrders: vi.fn(() => () => {}),
  resolveFailedOrder: vi.fn(),
}))
vi.mock("./admin-shell", () => ({ AdminMenuButton: () => null }))
vi.mock("@/hooks/use-printer-config", () => ({ usePrinterConfig: () => ({ config: {}, saveConfig: vi.fn() }) }))
vi.mock("@/components/invoice-modal", () => ({ InvoiceModal: () => null }))
vi.mock("@/components/order-detail-panel", () => ({ OrderDetailPanel: () => null }))

afterEach(() => vi.useRealTimers())

it("shows today's work first and lets staff filter by status and find past orders", async () => {
  vi.setSystemTime(new Date("2026-12-02T10:00:00Z"))
  const base = { orderType: "pickup", items: [{ name: "شاي", quantity: 1, price: 10 }], total: 10, customerPhone: "0501112222", customerAddress: "", scheduledTime: null, notes: "" } satisfies Partial<Order>
  fetchRecentOrders.mockResolvedValue([
    { ...base, id: "today-new", orderNumber: 100, customerName: "عميل اليوم", status: "pending", createdAt: new Date("2026-12-02T08:00:00Z") },
    { ...base, id: "today-ready", orderNumber: 99, customerName: "طلب جاهز", status: "ready", createdAt: new Date("2026-12-02T07:00:00Z") },
    { ...base, id: "old", orderNumber: 88, customerName: "عميل سابق", status: "pending", createdAt: new Date("2026-12-01T10:00:00Z") },
  ] satisfies Order[])
  render(<AdminOrdersPage />)
  const user = userEvent.setup()

  expect(await screen.findByText("عميل اليوم")).toBeVisible()
  expect(screen.queryByText("عميل سابق")).toBeNull()
  const summary = screen.getByRole("region", { name: "طلبات اليوم" })
  await user.click(within(summary).getByRole("button", { name: /جاهز/ }))
  expect(screen.getByText("طلب جاهز")).toBeVisible()
  expect(screen.queryByText("عميل اليوم")).toBeNull()

  await user.selectOptions(screen.getByRole("combobox", { name: "حالة الطلب" }), "all")
  await user.click(screen.getByRole("button", { name: /كل الطلبات/ }))
  await user.type(screen.getByRole("searchbox", { name: "البحث في الطلبات" }), "#٨٨")
  await waitFor(() => expect(screen.getByText("عميل سابق")).toBeVisible())
  expect(screen.queryByText("عميل اليوم")).toBeNull()
})

import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import AdminOrdersPage from "./page"
import type { Order } from "@/lib/data"
import { fetchAdminOrderPage, fetchFailedOrders, subscribeToOrders } from "@/lib/orders"
import { printOrder } from "@/lib/print-order-client"

vi.mock("@/lib/orders", () => ({
  fetchAdminOrderPage: vi.fn(),
  fetchFailedOrders: vi.fn(),
  resolveFailedOrder: vi.fn(),
  subscribeToOrders: vi.fn(),
}))
vi.mock("@/lib/print-order-client", () => ({ printOrder: vi.fn() }))
vi.mock("@/hooks/use-printer-config", () => ({
  usePrinterConfig: () => ({ config: { ip: "192.168.1.55" }, saveConfig: vi.fn() }),
}))
vi.mock("./admin-shell", () => ({ AdminMenuButton: () => null }))

const first: Order = {
  id: "first",
  orderNumber: 101,
  customerName: "العميل الأول",
  customerPhone: "",
  customerAddress: "",
  orderType: "pickup",
  items: [],
  total: 100,
  status: "pending",
  notes: "",
  scheduledTime: null,
  createdAt: new Date(),
}
const second = { ...first, id: "second", orderNumber: 102, customerName: "العميل الثاني" }

describe("order print feedback", () => {
  beforeEach(() => {
    vi.mocked(printOrder).mockReset()
    vi.mocked(subscribeToOrders).mockReset()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it("prints each new foreground order while auto-print is on and reports failures", async () => {
    const visibility = vi.spyOn(document, "hidden", "get").mockReturnValue(false)
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined)
    vi.mocked(fetchAdminOrderPage).mockResolvedValue({ orders: [first], count: 1 })
    vi.mocked(fetchFailedOrders).mockResolvedValue([])
    vi.mocked(printOrder).mockRejectedValueOnce(new Error("تعذر الاتصال بالطابعة"))
    vi.mocked(subscribeToOrders).mockReturnValue(() => {})

    render(<AdminOrdersPage />)
    await screen.findByRole("article", { name: "الطلب #101" })
    const toggle = screen.getByRole("switch", { name: "الطباعة التلقائية" })
    const [onNewOrder] = vi.mocked(subscribeToOrders).mock.lastCall!
    expect(toggle).not.toBeChecked()
    act(() => onNewOrder({ ...first, id: "before-enable" }))
    expect(printOrder).not.toHaveBeenCalled()

    fireEvent.click(toggle)
    expect(toggle).toBeChecked()
    expect(printOrder).not.toHaveBeenCalled()
    await act(async () => {
      onNewOrder(second)
      onNewOrder(second)
    })
    expect(printOrder).toHaveBeenCalledExactlyOnceWith(second, { ip: "192.168.1.55" })
    expect(screen.getByRole("alert")).toHaveTextContent("تعذر الاتصال بالطابعة")
    act(() => onNewOrder(second))
    expect(printOrder).toHaveBeenCalledTimes(1)

    visibility.mockReturnValue(true)
    act(() => onNewOrder({ ...first, id: "background" }))
    visibility.mockReturnValue(false)
    fireEvent.click(toggle)
    expect(toggle).not.toBeChecked()
    act(() => onNewOrder({ ...first, id: "after-disable" }))
    expect(printOrder).toHaveBeenCalledTimes(1)
  })

  it("prevents repeated print taps and keeps concurrent results and retries with each order", async () => {
    const firstPrint = Promise.withResolvers<void>()
    const secondPrint = Promise.withResolvers<void>()
    const retry = Promise.withResolvers<void>()
    vi.mocked(fetchAdminOrderPage).mockResolvedValue({ orders: [first, second], count: 2 })
    vi.mocked(fetchFailedOrders).mockResolvedValue([])
    vi.mocked(printOrder)
      .mockReturnValueOnce(firstPrint.promise)
      .mockReturnValueOnce(secondPrint.promise)
      .mockReturnValueOnce(retry.promise)

    render(<AdminOrdersPage />)
    const firstCard = within(await screen.findByRole("article", { name: "الطلب #101" }))
    const secondCard = within(screen.getByRole("article", { name: "الطلب #102" }))
    const firstButton = firstCard.getByRole("button", { name: "طباعة" })

    act(() => {
      fireEvent.click(firstButton)
      fireEvent.click(firstButton)
      fireEvent.click(secondCard.getByRole("button", { name: "طباعة" }))
    })

    expect(printOrder).toHaveBeenCalledTimes(2)
    expect(printOrder).toHaveBeenCalledWith(first, { ip: "192.168.1.55" })
    expect(printOrder).toHaveBeenCalledWith(second, { ip: "192.168.1.55" })
    expect(firstCard.getByRole("button", { name: "جاري الطباعة…" })).toBeDisabled()
    expect(secondCard.getByRole("button", { name: "جاري الطباعة…" })).toBeDisabled()
    expect(secondCard.getByRole("button", { name: "الفاتورة" })).toBeEnabled()

    await act(async () => { secondPrint.resolve() })
    expect(secondCard.getByRole("status")).toHaveTextContent("تم إرسال الطلب إلى الطابعة")
    expect(firstCard.getByRole("button", { name: "جاري الطباعة…" })).toBeDisabled()

    await act(async () => { firstPrint.reject(new Error("تعذر الاتصال بالطابعة")) })
    expect(firstCard.getByRole("alert")).toHaveTextContent("تعذر الاتصال بالطابعة")
    expect(secondCard.queryByRole("alert")).not.toBeInTheDocument()

    fireEvent.click(secondCard.getByText(second.customerName))
    const secondDetails = within(screen.getByRole("dialog", { name: "تفاصيل الطلب #102" }))
    expect(secondDetails.getByRole("status")).toHaveTextContent("تم إرسال الطلب إلى الطابعة")
    expect(secondDetails.queryByRole("alert")).not.toBeInTheDocument()
    fireEvent.click(secondDetails.getByRole("button", { name: "Close" }))

    fireEvent.click(firstCard.getByText(first.customerName))
    const firstDetails = within(screen.getByRole("dialog", { name: "تفاصيل الطلب #101" }))
    expect(firstDetails.getByRole("alert")).toHaveTextContent("تعذر الاتصال بالطابعة")
    fireEvent.click(firstDetails.getByRole("button", { name: "طباعة الآن" }))
    expect(firstDetails.queryByRole("alert")).not.toBeInTheDocument()
    expect(firstDetails.getByRole("button", { name: "جاري الطباعة..." })).toBeDisabled()

    await act(async () => { retry.resolve() })
    expect(firstDetails.getByRole("status")).toHaveTextContent("تم إرسال الطلب إلى الطابعة")
    expect(printOrder).toHaveBeenCalledTimes(3)
  })
})

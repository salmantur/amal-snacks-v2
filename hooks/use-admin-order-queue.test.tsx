import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import type { Order } from "@/lib/data"
import { useAdminOrderQueue } from "./use-admin-order-queue"

const first: Order = {
  id: "first", orderNumber: 1501, customerName: "طلب تجريبي", customerPhone: "", customerAddress: "",
  orderType: "pickup", items: [], total: 60, status: "pending", notes: "", scheduledTime: null,
  createdAt: new Date("2026-12-06T10:00:00Z"),
}
const later = { ...first, id: "later", orderNumber: 1502 }

afterEach(() => vi.restoreAllMocks())

it("keeps already-loaded orders on failure and clears the warning when a refresh succeeds", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  const source = {
    fetchPage: vi.fn()
      .mockResolvedValueOnce({ orders: [first], count: 1 })
      .mockRejectedValueOnce(new Error("Temporary outage"))
      .mockResolvedValueOnce({ orders: [later, first], count: 2 }),
    subscribe: vi.fn(() => () => {}),
  }
  const { result } = renderHook(() => useAdminOrderQueue({ source }))
  await waitFor(() => expect(result.current.orders).toEqual([first]))
  const lastSync = result.current.updatedAt

  act(() => result.current.refresh())
  await waitFor(() => expect(result.current.loadError).toBeTruthy())
  expect(result.current.orders).toEqual([first])
  expect(result.current.updatedAt).toBe(lastSync)

  act(() => result.current.refresh())
  await waitFor(() => expect(result.current.orders).toEqual([later, first]))
  expect(result.current.loadError).toBeNull()
})

it("ignores a late response for a different day", async () => {
  const earlierRequest = Promise.withResolvers<{ orders: Order[]; count: number }>()
  const source = {
    fetchPage: vi.fn().mockReturnValueOnce(earlierRequest.promise).mockResolvedValueOnce({ orders: [later], count: 1 }),
    subscribe: vi.fn(() => () => {}),
  }
  const { result } = renderHook(() => useAdminOrderQueue({ source }))
  act(() => result.current.selectDay("1"))
  await waitFor(() => expect(result.current.orders).toEqual([later]))

  await act(async () => earlierRequest.resolve({ orders: [first], count: 1 }))
  expect(result.current.dayFilter).toBe("1")
  expect(result.current.orders).toEqual([later])
})

it("refreshes the same queue after a new order and then a status update", async () => {
  const ready = { ...later, status: "ready" as const }
  let insert!: (order: Order) => void
  let update!: (id: string, status: Order["status"]) => void
  const source = {
    fetchPage: vi.fn()
      .mockResolvedValueOnce({ orders: [first], count: 1 })
      .mockResolvedValueOnce({ orders: [later, first], count: 2 })
      .mockResolvedValueOnce({ orders: [ready, first], count: 2 }),
    subscribe: (onInsert: typeof insert, onUpdate: typeof update) => {
      insert = onInsert
      update = onUpdate
      return () => {}
    },
  }
  const onNewOrder = vi.fn()
  const { result } = renderHook(() => useAdminOrderQueue({ source, onNewOrder }))
  await waitFor(() => expect(result.current.count).toBe(1))
  act(() => insert(later))
  await waitFor(() => expect(result.current.count).toBe(2))
  expect(onNewOrder).toHaveBeenCalledWith(later)
  act(() => update(later.id, "ready"))
  await waitFor(() => expect(result.current.orders[0]?.status).toBe("ready"))
})

import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { rememberCheckoutConfirmation } from "@/lib/checkout-confirmation"
import { track } from "@/lib/store-analytics"
import ConfirmationPage from "./page"

const params = new URLSearchParams()
vi.mock("next/navigation", () => ({ useSearchParams: () => params }))
vi.mock("@/lib/store-analytics", () => ({ enabled: () => true, consent: () => "yes", track: vi.fn() }))
vi.mock("@/lib/checkout-metrics", () => ({ recordCheckoutEvent: vi.fn() }))
vi.mock("@/lib/preview-design", () => ({
  usePreviewDesign: () => ({ design: "editorial" }), PreviewDesignSwitcher: () => null,
}))

afterEach(() => {
  vi.restoreAllMocks()
  sessionStorage.clear()
})

it("counts only the first successful saved-order retry after a blocked popup", async () => {
  const id = rememberCheckoutConfirmation({
    name: "private", area: "", total: 10, discount: 0, code: "", type: "pickup",
    time: "", message: "private", whatsAppOpened: false,
  })
  params.set("order", id)
  const replace = vi.fn()
  const open = vi.spyOn(window, "open").mockReturnValueOnce(null)
    .mockReturnValue({ location: { replace } } as unknown as Window)
  render(<ConfirmationPage />)
  await waitFor(() => expect(open).toHaveBeenCalledOnce())
  expect(track).not.toHaveBeenCalled()
  const retry = screen.getAllByRole("button", { name: /واتساب/ }).at(-1)!
  fireEvent.click(retry)
  fireEvent.click(retry)
  expect(replace).toHaveBeenCalledTimes(2)
  expect(track).toHaveBeenCalledExactlyOnceWith("whatsapp_handoff")
})

import { StrictMode } from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { preference, stopAnalytics } from "@/lib/store-analytics"
import { CartProvider, useCart } from "./cart-provider"
import { StoreAnalytics, useProductView } from "./store-analytics"

vi.mock("next/navigation", () => ({ usePathname: () => location.pathname }))

function TestProduct() {
  const { addItem } = useCart()
  useProductView("123")
  return <button onClick={() => addItem({
    id: "123", name: "test", description: "", category: "test", image: "", price: 10,
  })}>Add</button>
}

afterEach(() => {
  stopAnalytics()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

it("deduplicates Strict Mode effects and checkout updates while respecting withdrawal", () => {
  HTMLDialogElement.prototype.close = vi.fn()
  vi.stubGlobal("location", new URL("https://amalsnacks.com/checkout"))
  vi.stubEnv("NODE_ENV", "production")
  vi.stubEnv("NEXT_PUBLIC_GA4_ENABLED", "true")
  localStorage.setItem(preference, "yes")
  const view = render(<StrictMode><CartProvider><TestProduct /><StoreAnalytics /></CartProvider></StrictMode>)
  const frame = document.querySelector("iframe")!
  const mock = { location: { href: "https://amalsnacks.com/analytics-frame.html" }, document: document.implementation.createHTMLDocument() }
  Object.defineProperty(frame, "contentWindow", { value: mock })
  fireEvent.load(frame)
  const names = () => (Reflect.get(mock, "dataLayer") as IArguments[])
    .filter(cmd => cmd[0] === "event").map(cmd => cmd[1])
  fireEvent.click(screen.getByText("Add"))
  fireEvent.click(screen.getByText("Add"))
  expect(names().sort()).toEqual(["add_to_cart", "add_to_cart", "begin_checkout", "page_view", "view_item"])
  fireEvent.click(screen.getByText("أرفض"))
  fireEvent.click(screen.getByText("Add"))
  expect(names()).toHaveLength(5)
  expect(document.querySelector("iframe")).toBeNull()
  view.unmount()
})

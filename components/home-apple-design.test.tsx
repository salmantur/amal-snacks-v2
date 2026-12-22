import { fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { HomeAppleDesign } from "./home-apple-design"
import { DEFAULT_BANNER } from "@/lib/banner"

const addItem = vi.fn()
const item = { id: "42", name: "فطائر", image: "/product.webp", price: 35, category: "seasonal" }
const menu = vi.fn()
vi.mock("@/hooks/use-menu", () => ({ useMenu: () => menu() }))
vi.mock("@/hooks/use-categories", () => ({ useCategories: () => ({ categories: [] }) }))
vi.mock("@/hooks/use-category-icons", () => ({ useCategoryIcons: () => ({ icons: {} }) }))
vi.mock("@/hooks/use-best-sellers-config", () => ({ useBestSellersConfig: () => ({ orderIds: [] }) }))
vi.mock("@/hooks/use-catering-photos-config", () => ({ useCateringPhotosConfig: () => ({ config: { photos: [] } }) }))
vi.mock("@/hooks/use-delivery-areas", () => ({
  useDeliveryAreas: () => ({ areas: [{ id: "a", name: "الخبر", price: 50 }, { id: "b", name: "غرب الدمام", price: 30 }], loading: false, isUsingFallback: false }),
}))
vi.mock("@/hooks/use-order-schedule-config", () => ({ useOrderScheduleConfig: () => ({ config: { closedDates: [] }, loading: false }) }))
vi.mock("@/components/cart-provider", () => ({ useCart: () => ({ items: [], totalItems: 0, addItem }) }))
vi.mock("next/navigation", () => ({
  useRouter: () => ({ prefetch: vi.fn() }), usePathname: () => "/", useSearchParams: () => new URLSearchParams(),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(HTMLElement.prototype, "scrollBy")
})

it.each([false, true])("keeps Atelier actions outside scrolling content with options=%s", options => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }))
  HTMLElement.prototype.scrollBy = vi.fn()
  const product = {
    ...item, description: "وصف المنتج ".repeat(options ? 200 : 1).trim(),
    limit: 1, ingredients: options ? ["صغير::35", "كبير::50"] : [],
  }
  menu.mockReturnValue({ menuItems: [product] })
  const banner = { ...DEFAULT_BANNER, featured_product_id: item.id, cta: "شاهد المنتج" }
  render(<HomeAppleDesign variationId="atelier" storefrontData={{ banner, categories: undefined }} />)
  fireEvent.click(screen.getByText(banner.cta))
  const dialog = screen.getByRole("dialog")
  const body = dialog.querySelector<HTMLElement>(".overflow-y-auto")!
  const footer = dialog.querySelector("footer")!
  expect(body).toHaveTextContent(product.description)
  expect(body).not.toContainElement(footer)
  expect(body).not.toContainElement(within(dialog).getByLabelText("إغلاق"))
  const actions = within(footer)
  const add = actions.getByRole("button", { name: /أضف إلى السلة/ })
  expect(add).toHaveTextContent("35")
  if (options) fireEvent.click(within(body).getByText("كبير"))
  fireEvent.click(actions.getByLabelText("زيادة"))
  expect(add).toHaveTextContent(options ? "100" : "70")
  fireEvent.click(add)
  expect(addItem).toHaveBeenLastCalledWith({ ...product, price: options ? 50 : 35 }, 2, options ? ["كبير"] : undefined)
})

it("shows the hero product once and sends the main CTA to the best sellers", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }))
  vi.stubGlobal("requestAnimationFrame", (callback: () => void) => { callback(); return 0 })
  HTMLElement.prototype.scrollBy = vi.fn()
  const scrollIntoView = vi.fn()
  HTMLElement.prototype.scrollIntoView = scrollIntoView
  menu.mockReturnValue({ menuItems: ["أ", "ب", "ج", "د"].map((name, i) => ({ ...item, id: String(i), name, isFeatured: true })) })
  render(<HomeAppleDesign variationId="hero" />)
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("ضيافتك جاهزة")
  expect(screen.getAllByText("أ")).toHaveLength(1)
  expect(screen.getByText("ب")).toBeInTheDocument()
  expect(screen.getByText("د")).toBeInTheDocument()
  expect(screen.getByText("غرب الدمام")).toBeInTheDocument()
  fireEvent.click(screen.getByRole("button", { name: "اطلب الآن" }))
  expect(scrollIntoView).toHaveBeenCalled()
  expect(screen.queryByRole("dialog")).toBeNull()
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView")
})

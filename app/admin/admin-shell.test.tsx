import { fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { AdminNavigationFrame, AdminShell } from "./admin-shell"

const route = vi.hoisted(() => ({ pathname: "/admin/items/stock" }))

vi.mock("next/navigation", () => ({
  usePathname: () => route.pathname,
  useRouter: () => ({ push: vi.fn() }),
}))

afterEach(() => vi.unstubAllGlobals())

it("highlights the parent section and groups less frequent links in the mobile drawer", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  render(<AdminNavigationFrame><h1>المخزون</h1></AdminNavigationFrame>)

  const quickLinks = within(screen.getByRole("navigation", { name: "التنقل السريع" }))
  expect(quickLinks.getByRole("link", { name: "الأصناف" })).toHaveAttribute("aria-current", "page")
  expect(quickLinks.getByRole("link", { name: "الطلبات" })).not.toHaveAttribute("aria-current")
  fireEvent.click(quickLinks.getByRole("button", { name: "المزيد" }))

  const drawer = within(await screen.findByRole("dialog", { name: "لوحة التحكم" }))
  const settings = within(drawer.getByRole("region", { name: "إعدادات المتجر" }))
  expect(settings.getByRole("link", { name: "ساعات العمل" })).toHaveAttribute("href", "/admin/hours")
  const devices = within(drawer.getByRole("region", { name: "الأجهزة والتنبيهات" }))
  expect(devices.getByRole("link", { name: "الطابعة" })).toHaveAttribute("href", "/admin/printer")
})

it("keeps the login screen outside the admin navigation", () => {
  route.pathname = "/admin/login"
  render(<AdminShell><h1>تسجيل الدخول</h1></AdminShell>)
  expect(screen.getByRole("heading", { name: "تسجيل الدخول" })).toBeVisible()
  expect(screen.queryByRole("navigation")).not.toBeInTheDocument()
})

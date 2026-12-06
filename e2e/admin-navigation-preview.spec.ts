import { expect, test } from "@playwright/test"

test("admin preview can switch between daily pages and printer settings", async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 900 })
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.goto("/preview/admin-orders")
  await expect(page.getByRole("heading", { name: "الطلبات" })).toBeVisible()

  const navigation = page.getByRole("navigation", { name: isMobile ? "التنقل السريع" : "أقسام الإدارة" })
  await expect(navigation.getByRole("link", { name: "الطلبات" })).toHaveAttribute("aria-current", "page")
  await navigation.getByRole("link", { name: "المبيعات" }).click()
  await expect(page.getByRole("heading", { name: "المبيعات", exact: true })).toBeVisible()
  await expect(navigation.getByRole("link", { name: "المبيعات" })).toHaveAttribute("aria-current", "page")

  if (isMobile) {
    await navigation.getByRole("button", { name: "المزيد" }).click()
    const drawer = page.getByRole("dialog", { name: "لوحة التحكم" })
    await expect(drawer.getByRole("heading", { name: "إعدادات المتجر" })).toBeVisible()
    await drawer.getByRole("link", { name: "الطابعة" }).click()
    await expect(drawer).toBeHidden()
  } else {
    await navigation.getByRole("link", { name: "الطابعة" }).click()
    await expect(navigation.getByRole("link", { name: "الطابعة" })).toHaveAttribute("aria-current", "page")
  }

  await expect(page.getByRole("heading", { name: "الطابعة", exact: true })).toBeVisible()
  await navigation.getByRole("link", { name: "الطلبات" }).click()
  await expect(page.getByRole("article", { name: "الطلب #2403" })).toBeVisible()
})

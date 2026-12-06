import { expect, test } from "@playwright/test"

test("admin demo receives an order and keeps the list visible through an interrupted refresh", async ({ page }) => {
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.goto("/preview/admin-orders")
  await expect(page.getByRole("article", { name: "الطلب #2403" })).toBeVisible()
  await expect(page.getByText(/آخر تحديث/)).toBeVisible()

  await page.getByRole("button", { name: "محاكاة وصول طلب" }).click()
  const newOrder = page.getByRole("article", { name: "الطلب #2404" })
  await expect(newOrder).toBeVisible()
  await page.getByRole("button", { name: "محاكاة انقطاع الاتصال" }).click()
  await expect(page.getByRole("status").filter({ hasText: /تعذّر التحديث/ })).toBeVisible()
  await expect(newOrder).toBeVisible()
  await page.getByRole("button", { name: "إعادة المحاولة" }).click()
  await expect(page.getByRole("status").filter({ hasText: /تعذّر التحديث/ })).toHaveCount(0)
  await expect(newOrder).toBeVisible()
})

import { expect, test } from "@playwright/test"

test("admin sample orders open details and preview the bilingual tray ticket", async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 390, height: 844 } : { width: 1280, height: 900 })
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.goto("/preview/admin-orders")
  await expect(page.getByRole("heading", { name: "الطلبات" })).toBeVisible()
  const tray = page.getByRole("article", { name: "الطلب #2403" })
  await expect(tray.getByText("جديد", { exact: true })).toBeVisible()
  await expect(tray.getByText(/4:30/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(isMobile ? 390 : 1280)

  await tray.getByRole("button", { name: /صينية تقديمات/ }).click()
  const details = page.getByRole(isMobile ? "dialog" : "complementary", { name: "تفاصيل الطلب #2403" })
  await expect(details.getByText("صينية تقديمات فاخرة", { exact: false })).toBeVisible()
  if (isMobile) await details.getByRole("button", { name: "Close" }).click()
  else await expect(page.getByRole("article", { name: "الطلب #2402" })).toBeVisible()

  await tray.getByRole("button", { name: "طباعة", exact: true }).click()
  const ticket = page.getByRole("dialog", { name: "معاينة الطباعة #2403" })
  await expect(ticket.getByText("12 × Potato Samosa")).toBeVisible()
  await expect(ticket.getByText("12 × سمبوسة بطاطس")).toBeVisible()
  await ticket.getByRole("button", { name: "محاكاة الطباعة" }).click()
  await expect(tray.getByRole("status")).toContainText("تم إرسال الطلب إلى الطابعة")
  await page.getByRole("button", { name: /غدًا/ }).click()
  await expect(page.getByRole("article", { name: "الطلب #2400" })).toBeVisible()
  await expect(tray).toHaveCount(0)
})

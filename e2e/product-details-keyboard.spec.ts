import { expect, test } from "@playwright/test"

test("keyboard can open product details and returns to the same card on close", async ({ page }) => {
  await page.route("**/api/menu", route => route.fulfill({ json: { data: [
    { id: "cake", name: "كعكة تمر", category: "sweets", description: "", image: "", price: 12 },
  ] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())
  await page.goto("/")
  const search = page.getByRole("textbox", { name: "البحث في القائمة" })
  await search.fill("كعكة تمر")
  const details = page.getByRole("button", { name: "تفاصيل كعكة تمر" })
  await expect(details).toBeVisible()
  await search.press("Tab")
  await expect(page.getByRole("button", { name: "مسح البحث" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(details).toBeFocused()
  await page.keyboard.press("Enter")

  const dialog = page.getByRole("dialog", { name: "كعكة تمر" })
  const close = dialog.getByRole("button", { name: "إغلاق" })
  await expect(close).toBeFocused()
  await page.keyboard.press("Shift+Tab")
  await expect(dialog.getByRole("button", { name: /أضف إلى السلة/ })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(details).toBeFocused()
})

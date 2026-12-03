import { expect, test } from "@playwright/test"

test("the menu lets customers search, open options and add available dishes", async ({ page }) => {
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.route("**/api/menu", (route) => route.fulfill({ json: {
    data: [
      { id: "tea", name: "شاي", description: "شاي طازج", price: 10, category: "drinks", isFeatured: true, image: "/placeholder.jpg" },
      { id: "juice", name: "عصير", description: "عصير طازج", price: 12, category: "drinks", isFeatured: true, image: "/placeholder.jpg", ingredients: ["صغير::12", "كبير::18"], limit: 1 },
      { id: "cake", name: "كيك", price: 15, category: "sweets", isFeatured: true, inStock: false },
    ],
    error: null,
  } }))
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "قائمة أمل سناك" })).toBeVisible()
  await expect(page.locator('article img[fetchpriority="high"]')).toHaveCount(1)
  await expect(page.locator('article img[loading="lazy"]')).toHaveCount(1)
  const search = page.getByRole("searchbox", { name: "ابحث في القائمة" })
  await search.fill("عصير")
  await expect(page.getByRole("heading", { name: "نتائج البحث (1)" })).toBeVisible()
  await page.getByRole("button", { name: "اختر الخيارات: عصير" }).click()
  const dialog = page.getByRole("dialog", { name: "عصير" })
  await expect(dialog).toBeVisible()
  await dialog.getByRole("button", { name: /^كبير/ }).click()
  await expect(dialog.getByRole("button", { name: /^أضف إلى السلة.*18/ })).toBeVisible()
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "مسح البحث" }).click()
  await expect(page.getByRole("button", { name: "غير متوفر: كيك" })).toBeDisabled()
  await page.getByRole("button", { name: "أضف للسلة: شاي" }).click()
  await page.getByRole("button", { name: "فتح السلة" }).click()
  await expect(page.getByRole("dialog", { name: "سلتك" }).getByText("شاي", { exact: true })).toBeVisible()
})

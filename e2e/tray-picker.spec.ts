import { expect, test } from "@playwright/test"
import { TRAY_ITEMS, TRAY_REQUIRED } from "../lib/tray-configurator"

test("the menu add button opens tray configuration before adding a tray", async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 320, height: 568 } : { width: 900, height: 620 })
  const largeSize = "كبير (140 قطعة - 20 من كل صنف)"
  const tray = {
    id: "tray", name: "صينية تقديمات فاخرة", description: "", image: "",
    category: "trays", price: 300, limit: 1, ingredients: ["صغير (84 قطعة)::300", `${largeSize}::500`],
  }
  await page.route("**/api/menu", route => route.fulfill({ json: { data: [tray] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())
  await page.goto("/")
  await page.getByRole("textbox", { name: "البحث في القائمة" }).fill(tray.name)
  await page.getByRole("button", { name: `اختر الخيارات: ${tray.name}`, exact: true }).click()
  await expect(page).toHaveURL(/\/product\/tray$/)
  const add = page.getByRole("button", { name: /اختر 7 أصناف/ })
  await expect(add).toBeDisabled()
  await expect(add).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole("button", { name: "زيادة الكمية" })).toBeInViewport({ ratio: 1 })
  await page.getByRole("button", { name: /كبير.*140/ }).click()
  for (const { ar } of TRAY_ITEMS.slice(0, TRAY_REQUIRED)) {
    await page.getByRole("button", { name: ar, exact: true }).click()
  }
  await page.getByRole("button", { name: "أضف إلى السلة" }).click()
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("amal_cart_items") ?? "[]"))).toEqual([
    expect.objectContaining({
      id: tray.id, quantity: 1, price: 500,
      selectedIngredients: [largeSize, ...TRAY_ITEMS.slice(0, TRAY_REQUIRED).map(({ ar, en }) => `${ar}||${en}`)],
    }),
  ])
})

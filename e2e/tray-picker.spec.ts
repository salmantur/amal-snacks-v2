import { expect, test } from "@playwright/test"
import { TRAY_ITEMS, TRAY_REQUIRED } from "../lib/tray-configurator"

test("the menu add button opens tray configuration before adding a tray", async ({ page }) => {
  const largeSize = "كبير (140 قطعة - 20 من كل صنف)"
  const tray = {
    id: "tray", name: "صينية تقديمات فاخرة", description: "", image: "",
    category: "trays", price: 300, limit: 1, ingredients: ["صغير (84 قطعة)::300", `${largeSize}::500`],
  }
  await page.route("**/api/menu", route => route.fulfill({ json: { data: [tray] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())
  await page.goto("/")
  await page.getByRole("textbox", { name: "البحث في القائمة" }).fill(tray.name)
  await page.getByRole("button", { name: `إضافة ${tray.name}`, exact: true }).click()
  await expect(page).toHaveURL(/\/product\/tray$/)
  await expect(page.getByRole("button", { name: /اختر 7 أصناف/ })).toBeDisabled()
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

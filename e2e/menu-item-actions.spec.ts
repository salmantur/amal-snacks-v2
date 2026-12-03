import { expect, test } from "@playwright/test"

const soldOut = {
  id: "sold-out", name: "صينية تقديمات", category: "trays", description: "", image: "", price: 300, inStock: false,
}
const flavorful = {
  id: "samosa", name: "سمبوسة ورق", category: "appetizers", description: "", image: "", price: 55,
  limit: 1, ingredients: ["لحم", "جبن"],
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/menu", route => route.fulfill({ json: { data: [soldOut, flavorful] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())
  await page.goto("/")
})

test("menu and details show a disabled action when an item is sold out", async ({ page }) => {
  const stockLabel = page.getByRole("button", { name: `نفدت الكمية: ${soldOut.name}`, exact: true })
  await expect(stockLabel).toBeVisible()
  await expect(stockLabel).toBeDisabled()

  await page.getByRole("textbox", { name: "البحث في القائمة" }).fill(soldOut.name)
  await expect(stockLabel).toBeVisible()
  await expect(stockLabel).toBeDisabled()

  await page.getByRole("heading", { name: soldOut.name, exact: true }).click()
  const details = page.getByRole("dialog", { name: soldOut.name, exact: true })
  await expect(details.getByRole("button", { name: "نفدت الكمية", exact: true })).toBeDisabled()
  await expect(details.getByRole("button", { name: /أضف إلى السلة/ })).toHaveCount(0)
})

test("menu action requires a flavor choice before adding a configurable item", async ({ page }) => {
  await page.getByRole("textbox", { name: "البحث في القائمة" }).fill(flavorful.name)
  await page.getByRole("button", { name: `اختر الخيارات: ${flavorful.name}`, exact: true }).click()
  const details = page.getByRole("dialog", { name: flavorful.name, exact: true })
  await expect(details.getByRole("button", { name: "اختر أحد الخيارات", exact: true })).toBeDisabled()
  await details.getByRole("button", { name: /^جبن/ }).click()
  await details.getByRole("button", { name: /أضف إلى السلة/ }).click()

  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("amal_cart_items") ?? "[]"))).toEqual([
    expect.objectContaining({ id: flavorful.id, quantity: 1, selectedIngredients: ["جبن"] }),
  ])
})

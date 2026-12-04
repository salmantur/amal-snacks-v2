import { expect, test } from "@playwright/test"

const tray = {
  id: "tray", name: "صينية تقديمات فاخرة", description: "", image: "",
  category: "trays", price: 300, limit: 1, ingredients: ["صغير (84 قطعة)::300"],
}

test("a shared tray link offers retry after a menu error and opens the tray when it recovers", async ({ page }) => {
  let menuAvailable = false
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.route("**/api/menu", (route) => menuAvailable
    ? route.fulfill({ json: { data: [tray] } })
    : route.fulfill({ status: 500, json: { data: null, error: "Unable to load menu" } }))

  await page.goto("/product/tray")
  await expect(page.getByRole("alert").filter({ hasText: "تعذّر تحميل المنتج. حاول مرة أخرى." })).toBeVisible()
  const retry = page.getByRole("button", { name: "إعادة المحاولة" })
  const failedRetry = page.waitForResponse((response) => response.url().endsWith("/api/menu") && response.status() === 500)
  await retry.click()
  await failedRetry
  await expect(retry).toBeEnabled()

  menuAvailable = true
  await retry.click()
  await expect(page.getByRole("heading", { name: tray.name })).toBeVisible()
  await expect(retry).toBeHidden()
})

test("a successful menu load still reports a genuinely missing product", async ({ page }) => {
  await page.route("**/api/menu", (route) => route.fulfill({ json: { data: [tray] } }))
  await page.goto("/product/missing")
  await expect(page.getByText("لم يتم العثور على هذا المنتج.")).toBeVisible()
  await expect(page.getByRole("button", { name: "إعادة المحاولة" })).toHaveCount(0)
})

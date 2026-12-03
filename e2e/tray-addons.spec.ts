import { expect, test } from "@playwright/test"

test("choosing an optional date tray updates the displayed and cart prices", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 })
  const addon = "مع الصينية ( ٥٠ ريال )"
  const dates = {
    id: "dates", name: "تمر محشى فاخر", description: "", image: "",
    category: "stuffed_dates", price: 420, limit: 0, ingredients: [addon],
  }
  await page.route("**/api/menu", route => route.fulfill({ json: { data: [dates] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())
  await page.goto("/")
  await page.getByRole("textbox", { name: "البحث في القائمة" }).fill(dates.name)
  await page.getByRole("button", { name: `اختر الخيارات: ${dates.name}`, exact: true }).click()
  const product = page.getByRole("dialog", { name: dates.name })
  const add = product.getByRole("button", { name: /أضف إلى السلة/ })
  const option = product.getByRole("button", { name: /مع الصينية/ })
  await expect(add).toContainText("420")
  await expect(option).toHaveAttribute("aria-pressed", "false")
  await expect(option).toContainText("+")
  await expect(option).toContainText("50")

  await option.click()
  await expect(option).toHaveAttribute("aria-pressed", "true")
  await expect(add).toContainText("470")
  await option.click()
  await expect(add).toContainText("420")
  await option.click()
  await product.getByRole("button", { name: "زيادة", exact: true }).click()
  await expect(add).toContainText("940")
  await add.click()

  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("amal_cart_items") ?? "[]"))).toEqual([
    expect.objectContaining({ id: dates.id, price: 470, quantity: 2, selectedIngredients: [addon] }),
  ])
})

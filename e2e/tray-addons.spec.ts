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

test("cart customers can remove a date tray option without removing the product", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 568 })
  const addon = "مع الصينية ( ٥٠ ريال )"
  const dates = {
    id: "dates", name: "تمر محشى فاخر", description: "", image: "",
    category: "stuffed_dates", price: 420, limit: 0, ingredients: [addon],
  }
  await page.addInitScript(({ dates, addon }) => {
    const selection = { ...dates, price: 470, quantity: 2, cartKey: "dates::" + addon, selectedIngredients: [addon] }
    localStorage.setItem("amal_cart_items", JSON.stringify([selection]))
  }, { dates, addon })
  await page.route("**/api/menu", route => route.fulfill({ json: { data: [dates] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())

  await page.goto("/")
  await page.getByRole("button", { name: "فتح السلة" }).click()
  const cart = page.getByRole("dialog", { name: "سلتك" })
  const edit = cart.getByRole("button", { name: `تعديل خيارات ${dates.name}` })
  await edit.click()
  const product = page.getByRole("dialog", { name: dates.name })
  const option = product.getByRole("button", { name: /مع الصينية/ })
  await expect(option).toHaveAttribute("aria-pressed", "true")
  await option.click()
  await product.getByRole("button", { name: "إغلاق", exact: true }).click()
  await expect(cart.getByText(addon, { exact: true })).toBeVisible()

  await edit.click()
  await option.click()
  const save = product.getByRole("button", { name: /حفظ التعديلات/ })
  await expect(save).toContainText("840")
  await save.click()
  await expect(cart).toBeVisible()
  await expect(cart.getByText(addon, { exact: true })).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("amal_cart_items") ?? "[]"))).toEqual([
    expect.objectContaining({ id: dates.id, price: 420, quantity: 2, selectedIngredients: [] }),
  ])
})

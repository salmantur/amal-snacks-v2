import { expect, test } from "@playwright/test"

test("checkout shows loading until it can read the saved cart", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("amal_cart_items", JSON.stringify([
      { id: "tea", name: "شاي", description: "", image: "", category: "drinks", price: 10, quantity: 1, cartKey: "tea::" },
    ]))
  })
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())

  const scripts = Promise.withResolvers<void>()
  await page.route("**/_next/static/**/*.js", async (route) => {
    await scripts.promise
    await route.continue()
  })

  try {
    await page.goto("/checkout?type=pickup", { waitUntil: "commit" })
    await expect(page.getByRole("status")).toHaveText("جاري تحميل السلة…")
    await expect(page.getByRole("heading", { name: "السلة فارغة" })).toHaveCount(0)
  } finally {
    scripts.resolve()
  }

  await expect(page.getByRole("button", { name: /الاستمرار/ })).toBeVisible()
  await expect(page.getByRole("heading", { name: "السلة فارغة" })).toHaveCount(0)
})

test("checkout still offers the menu when the cart is empty", async ({ page }) => {
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.goto("/checkout")
  await expect(page.getByRole("heading", { name: "السلة فارغة" })).toBeVisible()
  await expect(page.getByRole("link", { name: "تصفح المنتجات" })).toHaveAttribute("href", "/")
})

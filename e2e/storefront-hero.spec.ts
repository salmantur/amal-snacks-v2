import { expect, test } from "@playwright/test"

const product = {
  id: "date-cake",
  name: "كعكة تمر",
  category: "sweets",
  description: "",
  image: "/placeholder.jpg",
  price: 25,
  isFeatured: true,
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/menu", (route) => route.fulfill({ json: { data: [product] } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
})

test("home shows bilingual branding and a photo-free featured menu", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "أمل سناكس", exact: true })).toBeVisible()
  await expect(page.getByText("Amal Snacks", { exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: product.name, exact: true })).toBeVisible()
  await expect(page.getByRole("img", { name: product.name, exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: `إضافة ${product.name}` }).click()
  await expect(page.getByRole("button", { name: "فتح السلة" })).toContainText("25")
})

test("catering shows its packages without the event gallery", async ({ page }) => {
  await page.goto("/catering")
  await expect(page.getByRole("heading", { name: "أمل سناكس", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "اختر باقتك" })).toBeVisible()
  await expect(page.getByText("من مناسباتنا", { exact: true })).toHaveCount(0)
})

for (const variant of ["studio", "soft", "market"]) {
  test(`${variant} uses the working storefront and fits a narrow phone`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(`/?homeui=${variant}`)
    await expect(page.getByRole("heading", { name: "أمل سناكس", exact: true })).toBeVisible()
    await expect(page.getByText("Amal Snacks", { exact: true })).toBeVisible()
    await expect(page.getByRole("heading", { name: product.name, exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    const search = page.getByRole("textbox", { name: "البحث في القائمة" })
    await search.fill("تمر")
    await expect(page).toHaveURL((url) => url.searchParams.get("q") === "تمر" && url.searchParams.get("homeui") === variant)
    await page.getByRole("button", { name: `إضافة ${product.name}` }).click()
    await expect(page.getByRole("button", { name: "فتح السلة" })).toContainText("25")
  })
}

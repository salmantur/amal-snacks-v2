import { expect, test } from "@playwright/test"

test("menu keeps the category, search and scroll after visiting checkout", async ({ page, isMobile }) => {
  const menu = Array.from({ length: 40 }, (_, i) => ({
    id: String(i), name: `كعكة ${i}`, price: 12, category: "sweets", description: "", image: "",
  }))
  await page.route("**/api/menu", route => route.fulfill({ json: { data: menu } }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, route => route.abort())
  await page.goto("/")
  await page.getByRole("button", { name: "حلا", exact: true }).click()
  const search = page.getByRole("textbox", { name: "البحث في القائمة" })
  await search.pressSequentially("كعكة")
  await expect(search).toHaveValue("كعكة")
  await page.reload()
  await expect(search).toHaveValue("كعكة")
  expect(new URL(page.url()).searchParams.get("category")).toBe("sweets")
  const add = page.getByRole("button", { name: "إضافة كعكة 32", exact: true })
  await add.scrollIntoViewIfNeeded()
  await add.click()
  const position = await page.evaluate(() => window.scrollY)
  await page.getByRole("button", { name: /إتمام الطلب|اتمام الطلب|إكمال الطلب/ }).first().click()
  await expect(page).toHaveURL(/\/checkout/)
  const summary = page.getByRole("complementary", { name: "ملخص الطلب" })
  if (isMobile) await expect(summary).toBeHidden()
  else await expect(summary).toBeVisible()
  await page.goBack()
  await expect(search).toHaveValue("كعكة")
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(position, -1)
})

import { expect, test } from "@playwright/test"

for (const width of [320, 390]) {
  test(`menu search has usable touch targets at ${width}px`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "Mobile viewport regression")
    await page.setViewportSize({ width, height: 640 })
    await page.route("**/api/menu", (route) => route.fulfill({
      json: { data: [
        { id: "date-cake", name: "كعكة تمر", description: "", image: "", category: "sweets", price: 45 },
        { id: "chocolate-cake", name: "كعكة شوكولاتة", description: "", image: "", category: "sweets", price: 50 },
      ] },
    }))
    await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
    await page.goto("/?category=sweets")

    const search = page.getByRole("textbox", { name: "البحث في القائمة" })
    const input = await search.evaluate((element) => ({
      fontSize: Number.parseFloat(getComputedStyle(element).fontSize),
      height: element.getBoundingClientRect().height,
    }))
    expect(input.fontSize).toBeGreaterThanOrEqual(16)
    expect(input.height).toBeGreaterThanOrEqual(44)
    await search.fill("تمر")
    await expect(page.getByRole("heading", { name: "كعكة تمر" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "كعكة شوكولاتة" })).toBeHidden()
    await expect(page).toHaveURL((url) => url.searchParams.get("q") === "تمر")

    const clear = page.getByRole("button", { name: "مسح البحث" })
    const target = await clear.evaluate((element) => {
      const { width, height } = element.getBoundingClientRect()
      return { width, height }
    })
    expect(target.width).toBeGreaterThanOrEqual(44)
    expect(target.height).toBeGreaterThanOrEqual(44)
    await clear.tap()
    await expect(search).toHaveValue("")
    await expect(clear).toBeHidden()
    await expect(page).toHaveURL((url) => url.searchParams.get("category") === "sweets" && !url.searchParams.has("q"))
    await expect(page.getByRole("heading", { name: "كعكة شوكولاتة" })).toBeVisible()
  })
}

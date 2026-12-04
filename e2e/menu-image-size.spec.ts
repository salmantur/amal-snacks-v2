import { expect, test } from "@playwright/test"

test("small mobile catalog cards request an image sized for the grid", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Mobile image sizing regression")
  await page.setViewportSize({ width: 320, height: 568 })
  const name = "كعكة تمر"
  await page.route("**/api/menu", (route) => route.fulfill({
    json: { data: [{ id: "cake", name, price: 20, category: "sweets", description: "", image: "/placeholder.jpg" }] },
  }))
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.goto("/?category=sweets")
  const image = page.getByRole("img", { name, exact: true })
  const requestedWidth = () => image.evaluate((element: HTMLImageElement) => {
    return element.currentSrc ? Number(new URL(element.currentSrc).searchParams.get("w")) : 0
  })
  await expect.poll(requestedWidth).toBeGreaterThanOrEqual(256)
  expect(await requestedWidth()).toBeLessThanOrEqual(414)
})

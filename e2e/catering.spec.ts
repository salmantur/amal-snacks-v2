import { expect, test } from "@playwright/test"
import { WHATSAPP_NUMBER } from "../lib/data"

test("catering checkout opens WhatsApp with the saved order and offers a manual link", async ({ page }) => {
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.route("**/_next/image?**", (route) => route.abort())
  await page.route("**/api/catering", async (route) => {
    expect(route.request().method()).toBe("POST")
    expect(route.request().postDataJSON()).toMatchObject({
      tierId: "tier0",
      mainDishes: ["برياني", "هريس", "لازانيا"],
      sideSelection: { items: ["حمص", "تبولة"] },
      sweet: "لقيمات",
    })
    await route.fulfill({ json: { orderNumber: 1234, total: 1410 } })
  })
  // A 204 keeps the confirmation visible and captures the handoff without opening WhatsApp.
  await page.route("https://wa.me/**", (route) => route.fulfill({ status: 204 }))

  await page.goto("/catering/build?tier=tier0")
  for (const name of ["برياني", "هريس", "لازانيا", "حمص", "تبولة", "لقيمات"]) {
    const image = page.getByRole("img", { name, exact: true })
    await page.getByRole("button").filter({ has: image }).click()
  }
  await page.getByRole("button", { name: "التالي" }).click()
  await page.getByLabel("تاريخ المناسبة").fill("2026-12-12")
  await page.getByLabel("وقت التوصيل").fill("18:30")
  await page.getByRole("combobox").click()
  await page.getByRole("option", { name: "الخبر", exact: true }).click()
  await page.getByLabel("الاسم", { exact: true }).fill("طلب تجريبي")
  await page.getByLabel("رقم الجوال").fill("+966500000000")
  await page.getByLabel(/ملاحظات إضافية/).fill("اتصل قبل الوصول & الباب #2")
  await page.getByRole("button", { name: "التالي" }).click()

  await expect(page.getByRole("button", { name: "تأكيد الطلب", exact: true })).toHaveAccessibleDescription("اضغط «إرسال» داخل واتساب لإتمام طلب المناسبة.")
  const [handoff] = await Promise.all([
    page.waitForRequest((request) => new URL(request.url()).hostname === "wa.me"),
    page.getByRole("button", { name: "تأكيد الطلب", exact: true }).click(),
  ])
  const url = new URL(handoff.url())
  expect(url.pathname).toBe(`/${WHATSAPP_NUMBER}`)
  const message = url.searchParams.get("text")
  expect(message).toContain("*رقم الطلب:* #1234")
  expect(message).toContain("*السخانات:* برياني، هريس، لازانيا")
  expect(message).toContain("*الإجمالي:* 1410 SAR")
  expect(message).toContain("اتصل قبل الوصول & الباب #2")
  await expect(page.getByRole("heading", { name: "طلبك جاهز للإرسال" })).toBeVisible()
  await expect(page.getByRole("link", { name: "فتح واتساب يدويًا" })).toHaveAttribute("href", handoff.url())
})

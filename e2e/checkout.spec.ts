import { expect, test, type Page } from "@playwright/test"
import { WHATSAPP_NUMBER } from "../lib/data"

async function preparePickupCheckout(page: Page, includeCoffee = false, scheduledTime: string | null = "اليوم 2 ديسمبر - 3:00 م") {
  await page.clock.setFixedTime(new Date("2026-12-02T09:00:00Z"))
  await page.addInitScript(({ includeCoffee, scheduledTime }) => {
    if (location.pathname !== "/checkout") return

    localStorage.setItem("amal_cart_items", JSON.stringify([
      { id: "tea", name: "شاي", description: "", image: "", category: "drinks", price: 10, quantity: 2, cartKey: "tea::", selectedIngredients: ["بدون سكر||No sugar"] },
      ...(includeCoffee ? [{ id: "coffee", name: "قهوة", description: "", image: "", category: "drinks", price: 12, quantity: 1, cartKey: "coffee::" }] : []),
    ]))
    localStorage.setItem("amal_delivery_info", JSON.stringify({
      name: "", phone: "", address: "", locationUrl: "", area: "", scheduledTime,
    }))
  }, { includeCoffee, scheduledTime })
  await page.route(/^https:\/\/[^/]+\.supabase\.co\//, (route) => route.abort())
  await page.route("**/api/orders", async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      orderType: "pickup",
      customerPhone: "050 111 2222",
      items: [{ id: "tea", quantity: 2 }],
    })
    await route.fulfill({ json: {
      orderNumber: 1234,
      subtotal: 34,
      deliveryFee: 0,
      totalDiscount: 4,
      codeApplied: "NEW",
      total: 30,
      items: [{ name: "شاي", quantity: 2, price: 17, selectedIngredients: ["بدون سكر||No sugar"] }],
    } })
  })
}

async function reviewPickupOrder(page: Page) {
  await page.goto("/checkout?type=pickup")
  await page.getByRole("button", { name: /الاستمرار/ }).click()
  await page.getByLabel("الاسم الكامل").fill("عميل تجريبي")
  await page.getByLabel("رقم الجوال").fill("٠٥٠١١١٢٢٢٢")
  await page.getByRole("button", { name: /مراجعة الطلب/ }).click()
}

test("checkout sends the saved reference and prices without adding customer details to the confirmation URL", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.addInitScript(() => {
    Object.defineProperty(window, "orderHandoffs", { value: [] })
    window.open = (url) => {
      if (url) (window as unknown as { orderHandoffs: string[] }).orderHandoffs.push(String(url))
      return null
    }
  })
  const checkoutEvents: string[] = []
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname
    if (path.startsWith("/api/checkout-events/")) {
      checkoutEvents.push(path.split("/").pop()!)
      expect(request.postData()).toBeNull()
    }
  })
  await reviewPickupOrder(page)
  await expect(page.getByText("بدون سكر", { exact: true }).filter({ visible: true })).toBeVisible()
  await expect(page.getByRole("button", { name: "تأكيد الطلب", exact: true })).toHaveAccessibleDescription("اضغط «إرسال» داخل واتساب لإتمام الطلب.")
  await page.getByRole("button", { name: "تأكيد الطلب", exact: true }).click()

  await expect(page).toHaveURL(/\/confirmation\?order=[\da-f-]+$/)
  await expect(page.getByText("عميل تجريبي", { exact: true })).toBeVisible()
  const confirmationUrl = new URL(page.url())
  expect([...confirmationUrl.searchParams.keys()]).toEqual(["order"])
  const handoffs = () => page.evaluate(() => (window as unknown as { orderHandoffs: string[] }).orderHandoffs)
  await expect.poll(handoffs).toHaveLength(1)
  const [firstHandoff] = await handoffs()
  const whatsapp = new URL(firstHandoff)
  expect(whatsapp.origin + whatsapp.pathname).toBe(`https://wa.me/${WHATSAPP_NUMBER}`)
  expect(whatsapp.searchParams.get("text")).toContain("*رقم الطلب:* #1234")
  expect(whatsapp.searchParams.get("text")).toContain("شاي x 2 = 34 SAR\n  (بدون سكر)")
  expect(whatsapp.searchParams.get("text")).toContain("*الخصم (NEW):* -4 SAR")
  expect(whatsapp.searchParams.get("text")).toContain("*الإجمالي:* 30 SAR")

  expect(checkoutEvents).toEqual(["review_opened"])
  await page.getByRole("button", { name: /واتساب/ }).last().click()
  await expect.poll(() => checkoutEvents).toContain("whatsapp_manual_clicked")

  await page.reload()
  await expect(page.getByText("عميل تجريبي", { exact: true })).toBeVisible()
})

test("iPhone checkout keeps the WhatsApp link if the automatic handoff leaves the page open", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone)" })
  })
  await page.route("https://wa.me/**", (route) => route.fulfill({ status: 204 }))
  await reviewPickupOrder(page)

  const [handoff] = await Promise.all([
    page.waitForRequest((request) => new URL(request.url()).hostname === "wa.me"),
    page.getByRole("button", { name: "تأكيد الطلب", exact: true }).click(),
  ])
  expect(new URL(handoff.url()).searchParams.get("text")).toContain("*رقم الطلب:* #1234")
  await expect(page.getByRole("heading", { name: "طلبك جاهز للإرسال" })).toBeVisible()
  await expect(page.getByRole("link", { name: "فتح واتساب يدويًا" })).toHaveAttribute("href", handoff.url())
})

test("checkout fields are readable and tappable on narrow phones", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto("/checkout?type=pickup")
  await page.getByRole("button", { name: /الاستمرار/ }).click()

  const name = page.getByLabel("الاسم الكامل")
  const phone = page.getByLabel("رقم الجوال")
  for (const field of [name, phone]) {
    expect(await field.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16)
    expect((await field.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  }
  await name.fill("عميل تجريبي")
  await phone.fill("0501112222")
  await page.getByRole("button", { name: /مراجعة الطلب/ }).click()

  const coupon = page.getByRole("textbox", { name: "كود الخصم" })
  expect(await coupon.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16)
  expect((await coupon.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  const apply = page.getByRole("button", { name: "تطبيق" })
  await coupon.scrollIntoViewIfNeeded()
  await expect(coupon).toBeInViewport({ ratio: 1 })
  await expect(apply).toBeInViewport({ ratio: 1 })
})

test("Telegram test rejects anonymous requests", async ({ request }) => {
  const response = await request.post("/api/notifications/telegram/test")
  expect(response.status()).toBe(401)
})

test("delivery shows the area's fee and the next bookable day before contact details", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.route("**/rest/v1/app_settings?*", async (route) => {
    const key = new URL(route.request().url()).searchParams.get("key")
    if (key === "eq.delivery_areas") {
      await route.fulfill({ json: { value: [{ id: "khobar", name: "الخبر", price: 50 }] } })
    } else if (key === "eq.order_schedule") {
      await route.fulfill({ json: { value: { closedDates: ["2026-12-02"] } } })
    } else {
      await route.abort()
    }
  })

  await page.goto("/checkout?type=delivery")
  await page.getByRole("button", { name: /الاستمرار/ }).click()
  const total = page.locator("summary").filter({ hasText: "المجموع قبل التوصيل" })
  await expect(total).toBeInViewport({ ratio: 1 })
  await expect(total).toContainText("20")
  await page.getByRole("button", { name: /اختر منطقة التوصيل/ }).click()
  await page.getByRole("button", { name: /الخبر/ }).click()

  const finalTotal = page.locator("summary").filter({ hasText: "الإجمالي" })
  await expect(finalTotal).toContainText("70")
  await expect(page.getByRole("status").filter({ hasText: /^رسوم التوصيل/ })).toContainText("50")
  await expect(page.getByRole("status").filter({ hasText: "أقرب موعد للتوصيل" })).toContainText("3 ديسمبر")
  await expect(page.getByLabel("الاسم الكامل")).toHaveValue("")
  const tea = page.locator("details").getByText("شاي × 2", { exact: true })
  await expect(tea).toBeHidden()
  await finalTotal.click()
  await expect(tea).toBeVisible()
})

test("checkout offers pickup when delivery has no active areas", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.route("**/rest/v1/app_settings?*", async (route) => {
    const key = new URL(route.request().url()).searchParams.get("key")
    if (key === "eq.delivery_areas") await route.fulfill({ json: { value: [] } })
    else await route.abort()
  })

  await page.goto("/checkout?type=delivery")
  await page.getByRole("button", { name: /الاستمرار/ }).click()
  await expect(page.getByText("التوصيل غير متاح حاليًا")).toBeVisible()
  await page.getByRole("button", { name: "الاستلام من المحل" }).click()
  await expect(page).toHaveURL(/type=pickup/)
  await expect(page.getByText(/أقرب موعد للاستلام/)).toBeVisible()
})

test("checkout actions fit a short screen with reduced motion", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.setViewportSize({ width: 667, height: 375 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/checkout?type=pickup")
  const next = page.getByRole("button", { name: /الاستمرار/ })
  await expect(next).toBeInViewport({ ratio: 1 })
  await next.click()
  await expect(page.getByRole("button", { name: /مراجعة الطلب/ })).toBeInViewport({ ratio: 1 })
  await page.getByLabel("الاسم الكامل").fill("عميل تجريبي")
  await page.getByLabel("رقم الجوال").fill("0501112222")
  await page.getByRole("button", { name: /مراجعة الطلب/ }).click()
  await expect(page.getByRole("button", { name: "تأكيد الطلب", exact: true })).toBeInViewport({ ratio: 1 })
})

for (const device of ["desktop", "iPhone"]) {
  test(`sold-out checkout keeps the cart and stops the WhatsApp handoff on ${device}`, async ({ page, context }) => {
    await preparePickupCheckout(page, true)
    if (device === "iPhone") {
      await page.addInitScript(() => Object.defineProperty(navigator, "userAgent", { get: () => "Mozilla/5.0 (iPhone)" }))
    }
    const handoffs: string[] = []
    await context.route("https://wa.me/**", (route) => {
      handoffs.push(route.request().url())
      return route.fulfill({ status: 204 })
    })
    await page.route("**/api/orders", (route) => route.fulfill({
      status: 409, json: { error: "items_unavailable", unavailableItemIds: ["tea"] },
    }))
    await reviewPickupOrder(page)
    await page.getByRole("button", { name: "تأكيد الطلب", exact: true }).click()
    await expect(page.getByRole("alert").filter({ hasText: "نفدت الأصناف التالية: شاي" })).toBeVisible()
    await expect(page.getByRole("link", { name: "فتح واتساب يدويًا" })).toHaveCount(0)
    const readCart = () => page.evaluate(() => JSON.parse(localStorage.getItem("amal_cart_items")!))
    expect(await readCart()).toMatchObject([{ id: "tea", quantity: 2 }, { id: "coffee" }])
    await expect(page.getByRole("button", { name: "تأكيد الطلب", exact: true })).toBeDisabled()
    expect(handoffs).toEqual([])
    await expect.poll(() => context.pages().length).toBe(1)
    await page.getByRole("button", { name: "حذف الأصناف غير المتاحة" }).click()
    await expect.poll(readCart).toMatchObject([{ id: "coffee", quantity: 1 }])
    await expect(page.getByRole("button", { name: "تأكيد الطلب", exact: true })).toBeEnabled()
  })
}

test("mobile appointment picker lets customers book a real slot during opening hours", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.clock.setFixedTime(new Date("2026-12-02T12:30:00Z"))
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto("/checkout?type=pickup")
  await page.getByRole("button", { name: /الاستمرار/ }).click()
  const time = page.getByRole("button", { name: /الموعد/ })
  await time.click()
  const dialog = page.getByRole("dialog", { name: "اختر الموعد" })
  await expect(dialog.getByRole("button", { name: "إغلاق اختيار الموعد" })).toBeInViewport({ ratio: 1 })
  await expect(dialog.getByText("في أقرب وقت ممكن", { exact: true })).toHaveCount(0)
  const tomorrow = dialog.getByRole("button", { name: /غدًا/ })
  await tomorrow.click()
  await expect(tomorrow).toHaveAttribute("aria-pressed", "true")
  const slot = dialog.getByRole("button", { name: /^8:00 ص$/ })
  await slot.click()
  await expect(time).toContainText("3 ديسمبر")
  await time.click()
  await expect(slot).toHaveAttribute("aria-pressed", "true")
  await dialog.getByRole("button", { name: "إغلاق اختيار الموعد" }).click()
  await page.getByLabel("الاسم الكامل").fill("عميل تجريبي")
  await page.getByLabel("رقم الجوال").fill("0501112222")
  await page.getByRole("button", { name: /مراجعة الطلب/ }).click()
  await expect(page.getByRole("button", { name: "تأكيد الطلب", exact: true })).toBeVisible()
})

test("mobile checkout focuses the missing contact field on review", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.setViewportSize({ width: 320, height: 480 })
  await page.goto("/checkout?type=pickup")
  await page.getByRole("button", { name: /الاستمرار/ }).click()

  const review = page.getByRole("button", { name: /مراجعة الطلب/ })
  const name = page.getByLabel("الاسم الكامل")
  const phone = page.getByLabel("رقم الجوال")
  await review.click()
  await expect(name).toBeFocused()
  await expect(name).toBeInViewport({ ratio: 1 })
  await expect(name).toHaveAccessibleDescription("الاسم مطلوب")

  await name.fill("عميل تجريبي")
  await review.click()
  await expect(phone).toBeFocused()
  await expect(phone).toBeInViewport({ ratio: 1 })
  await expect(phone).toHaveAccessibleDescription("رقم الهاتف مطلوب")
})

test("mobile checkout takes customers to the delivery area before contact fields", async ({ page }) => {
  await preparePickupCheckout(page)
  await page.setViewportSize({ width: 320, height: 480 })
  await page.route("**/rest/v1/app_settings?*", async (route) => {
    if (new URL(route.request().url()).searchParams.get("key") === "eq.delivery_areas") {
      await route.fulfill({ json: { value: [{ id: "khobar", name: "الخبر", price: 50 }] } })
    } else {
      await route.abort()
    }
  })

  await page.goto("/checkout?type=delivery")
  await page.getByRole("button", { name: /الاستمرار/ }).click()
  const area = page.getByRole("button", { name: /اختر منطقة التوصيل/ })
  await expect(area).toBeEnabled()
  await page.getByLabel("الاسم الكامل").scrollIntoViewIfNeeded()
  await page.getByRole("button", { name: /مراجعة الطلب/ }).click()
  await expect(area).toBeFocused()
  await expect(area).toBeInViewport({ ratio: 1 })
  await expect(area).toHaveAccessibleDescription("اختر منطقة التوصيل من القائمة")
})

test("review opens the appointment picker when the available time is the only missing field", async ({ page }) => {
  await preparePickupCheckout(page, false, null)
  await page.setViewportSize({ width: 320, height: 480 })
  await page.goto("/checkout?type=pickup")
  await page.getByRole("button", { name: /الاستمرار/ }).click()
  await page.getByLabel("الاسم الكامل").fill("عميل تجريبي")
  await page.getByLabel("رقم الجوال").fill("0501112222")
  await expect(page.getByRole("button", { name: /الموعد/ })).toBeEnabled()
  await page.getByRole("button", { name: /مراجعة الطلب/ }).click()
  await expect(page.getByRole("dialog", { name: "اختر الموعد" })).toBeVisible()
})

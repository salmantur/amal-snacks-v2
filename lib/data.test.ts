import { describe, expect, it } from "vitest"
import { generateCateringWhatsAppMessage, generatePickupWhatsAppMessage, generateWhatsAppMessage } from "./data"

const order = {
  tierLabel: "الباقة العائلية",
  mainDishes: ["برياني", "هريس", "لازانيا"],
  sides: ["حمص", "تبولة"],
  sweet: "لقيمات",
  sweetAddonPrice: 120,
  tierPrice: 1290,
  total: 1410,
  customerName: "سلمان",
  customerPhone: "+966500000000",
  eventDate: "2026-12-12",
  deliveryTime: "18:30",
  deliveryArea: "الخبر",
  orderNumber: 1234,
  notes: "اتصل قبل الوصول & الباب #2",
}

describe("generateCateringWhatsAppMessage", () => {
  it("preserves the catering order details in a WhatsApp query parameter", () => {
    const encoded = generateCateringWhatsAppMessage(order)
    const message = new URL(`https://wa.me/966500000000?text=${encoded}`).searchParams.get("text")

    expect(message?.split("\n")).toEqual([
      "*طلب كاتيرينج من أمل سناك*",
      "",
      "*رقم الطلب:* #1234",
      "*الاسم:* سلمان",
      "*الهاتف:* +966500000000",
      "*تاريخ المناسبة:* 2026-12-12",
      "*وقت التوصيل:* 18:30",
      "*منطقة التوصيل:* الخبر",
      "",
      "*الباقة:* الباقة العائلية — 1290 SAR",
      "*السخانات:* برياني، هريس، لازانيا",
      "*المقبلات والسلطات:* حمص، تبولة",
      "*إضافة حلا:* لقيمات — 120 SAR",
      "*الإجمالي:* 1410 SAR",
      "*ملاحظات:* اتصل قبل الوصول & الباب #2",
    ])
  })

  it("handles orders without optional contact details, dessert, or notes", () => {
    const message = decodeURIComponent(generateCateringWhatsAppMessage({
      ...order,
      customerName: " ",
      customerPhone: "",
      sweet: null,
      sweetAddonPrice: 0,
      total: 1290,
      notes: " ",
    }))

    expect(message).toContain("*الاسم:* بدون اسم")
    expect(message).toContain("*الهاتف:* بدون رقم")
    expect(message).toContain("*الإجمالي:* 1290 SAR")
    expect(message).not.toContain("إضافة حلا")
    expect(message).not.toContain("ملاحظات")
  })
})

describe("regular checkout WhatsApp order references", () => {
  const items = [{ name: "شاي", quantity: 1, price: 15 }]
  const details = { name: "طلب تجريبي", phone: "٠٥٠٠٠٠٠٠٠٠", address: "", area: "الخبر", scheduledTime: null }

  it.each([
    ["delivery", (orderNumber?: number) => generateWhatsAppMessage(items, 15, details, 50, undefined, orderNumber)],
    ["pickup", (orderNumber?: number) => generatePickupWhatsAppMessage(items, 15, details, undefined, orderNumber)],
  ])("includes the saved reference for %s and omits it for a manual fallback", (_method, buildMessage) => {
    expect(decodeURIComponent(buildMessage(1234))).toContain("*رقم الطلب:* #1234\n")
    expect(decodeURIComponent(buildMessage())).not.toContain("*رقم الطلب:*")
  })
})

import { DEFAULT_DELIVERY_AREAS } from "@/lib/delivery-areas"

// Categories matching your Supabase database values
export const categories = [
  { id: "eid", label: "باقات العيد 🎁", dbCategories: ["eid"] },
  {
    id: "platters_breakfast",
    label: "بلاتر وسخانات الفطور",
    dbCategories: ["platters", "breakfast_heaters"],
    // Sub-sections to display separately within this category
    sections: [
      { dbCategory: "platters", label: "البلاترات", cols: 2 },
      { dbCategory: "breakfast_heaters", label: "سخانات الفطور", cols: 3 },
    ],
  },
  { id: "heaters", label: "سخانات", dbCategories: ["heaters"] },
  { id: "breakfast_packages", label: "باقات الإفطار", dbCategories: ["breakfast_packages"] },
  { id: "trays", label: "صواني تقديمات", dbCategories: ["trays"] },
  { id: "stuffed_dates", label: "تمر محشي", dbCategories: ["stuffed_dates"] },
  { id: "salads", label: "سلطات", dbCategories: ["salads"] },
  { id: "appetizers", label: "مقبلات", dbCategories: ["appetizers"] },
  { id: "sandwiches", label: "ساندوتشات", dbCategories: ["sandwiches"] },
  { id: "sweets", label: "حلا", dbCategories: ["sweets"] },
  { id: "bakery", label: "مخبوزات", dbCategories: ["bakery"] },
  { id: "frozen", label: "مفرزنات", dbCategories: ["frozen"] },
]

// Mock orders data - Replace with Supabase realtime when connected
export interface Order {
  id: string
  orderNumber: number
  customerName: string
  customerPhone: string
  customerAddress: string
  orderType: "delivery" | "pickup"
  items: { name: string; nameEn?: string; quantity: number; price: number; selectedIngredients?: string[] }[]
  total: number
  status: "pending" | "preparing" | "ready" | "delivered"
  notes: string
  scheduledTime: string | null
  createdAt: Date
}

export const mockOrders: Order[] = [
  {
    id: "1",
    orderNumber: 1001,
    customerName: "أحمد محمد",
    customerPhone: "+966501234567",
    customerAddress: "الرياض، حي النخيل، شارع الملك فهد",
    orderType: "delivery",
    items: [
      { name: "صحن مشكل", quantity: 2, price: 45 },
      { name: "سمبوسة دجاج", quantity: 3, price: 25 },
    ],
    total: 165,
    status: "pending",
    notes: "بدون بصل",
    scheduledTime: null,
    createdAt: new Date(Date.now() - 5 * 60000),
  },
  {
    id: "2",
    orderNumber: 1002,
    customerName: "سارة علي",
    customerPhone: "+966509876543",
    customerAddress: "جدة، حي الروضة",
    orderType: "pickup",
    items: [{ name: "كبة مثلجة", quantity: 5, price: 30 }],
    total: 150,
    status: "preparing",
    notes: "",
    scheduledTime: "14:00",
    createdAt: new Date(Date.now() - 15 * 60000),
  },
]

// Generate available time slots for scheduling
export function getAvailableTimeSlots(minMinutes = 0): { date: string; slots: string[] }[] {
  const slots: { date: string; slots: string[] }[] = []
  const now = new Date()
  // Earliest bookable moment = now + minMinutes + 30min buffer
  const earliest = new Date(now.getTime() + (minMinutes + 30) * 60 * 1000)

  for (let i = 0; i < 7; i++) {
    const date = new Date(now)
    date.setDate(now.getDate() + i)

    const daySlots: string[] = []

    for (let hour = 10; hour <= 21; hour++) {
      for (const min of [0, 30]) {
        if (hour === 21 && min === 30) continue
        const slotTime = new Date(date)
        slotTime.setHours(hour, min, 0, 0)
        // Only include slot if it's after the earliest allowed time
        if (slotTime > earliest) {
          daySlots.push(`${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`)
        }
      }
    }

    const dayNames = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    const dayName = dayNames[date.getDay()]
    const dateStr = `${dayName} ${date.getDate()}/${date.getMonth() + 1}`

    if (daySlots.length > 0) {
      slots.push({ date: dateStr, slots: daySlots })
    }
  }

  return slots
}

// Delivery areas with prices
export const deliveryAreas = DEFAULT_DELIVERY_AREAS.map(({ id, name, price }) => ({ id, name, price }))

export interface WhatsAppDiscountInfo {
  /** Final total after the discount, i.e. subtotal + deliveryFee - amount. Passed explicitly
   *  (rather than recomputed here) so this always matches lib/discounts.ts's resolveDiscount()
   *  output that the customer already saw on-screen, instead of drifting from it. */
  total: number
  amount: number
  code?: string | null
}

export function formatOrderSelections(selections: string[] = []): string {
  return selections.map((selection) => {
    const [arabic, english] = selection.split("||", 2)
    return arabic.trim() || english?.trim() || ""
  }).filter(Boolean).join("، ")
}

function getOrderReferenceLine(orderNumber?: number): string {
  return typeof orderNumber === "number" && Number.isSafeInteger(orderNumber) && orderNumber > 0
    ? `*رقم الطلب:* #${orderNumber}\n`
    : ""
}

// WhatsApp message generator
export function generateWhatsAppMessage(
  items: { name: string; quantity: number; price: number; selectedIngredients?: string[] }[],
  subtotal: number,
  deliveryInfo: {
    name: string
    phone: string
    address: string
    locationUrl?: string
    area: string
    scheduledTime: string | null
  },
  deliveryFeeOverride?: number,
  discount?: WhatsAppDiscountInfo,
  orderNumber?: number
): string {
  const deliveryArea = deliveryAreas.find((area) => area.name === deliveryInfo.area)
  const deliveryFee = deliveryFeeOverride ?? deliveryArea?.price ?? 0
  const total = discount?.total ?? subtotal + deliveryFee

  let message = `*طلب جديد من أمل سناك*\n\n`
  message += getOrderReferenceLine(orderNumber)
  message += `*الاسم:* ${deliveryInfo.name}\n`
  message += `*الهاتف:* ${deliveryInfo.phone}\n`
  message += `*المنطقة:* ${deliveryInfo.area}\n`
  if (deliveryInfo.locationUrl) {
    message += `*رابط الموقع:* ${deliveryInfo.locationUrl}\n`
  }

  if (deliveryInfo.scheduledTime) {
    message += `*وقت التسليم:* ${deliveryInfo.scheduledTime}\n`
  }

  message += `\n*الطلبات:*\n`
  items.forEach((item) => {
    message += `- ${item.name} x ${item.quantity} = ${item.price * item.quantity} SAR\n`
    const selections = formatOrderSelections(item.selectedIngredients)
    if (selections) {
      message += `  (${selections})\n`
    }
  })

  message += `\n*المجموع الفرعي:* ${subtotal} SAR\n`
  message += `*رسوم التوصيل (${deliveryInfo.area}):* ${deliveryFee} SAR\n`
  if (discount && discount.amount > 0) {
    const codeLabel = discount.code ? ` (${discount.code})` : ""
    message += `*الخصم${codeLabel}:* -${discount.amount} SAR\n`
  }
  message += `*الإجمالي:* ${total} SAR\n`

  return encodeURIComponent(message)
}

// WhatsApp number for the business (Saudi format: 966 + number without leading 0)
export const WHATSAPP_NUMBER = "966500645799"

interface CateringWhatsAppOrder {
  tierLabel: string
  mainDishes: string[]
  sides: string[]
  sweet: string | null
  sweetAddonPrice: number
  tierPrice: number
  total: number
  customerName: string
  customerPhone: string
  eventDate: string
  deliveryTime: string
  deliveryArea: string
  orderNumber: number
  notes: string
}

export function generateCateringWhatsAppMessage(order: CateringWhatsAppOrder): string {
  const lines = [
    "*طلب كاتيرينج من أمل سناك*",
    "",
    `*رقم الطلب:* #${order.orderNumber}`,
    `*الاسم:* ${order.customerName.trim() || "بدون اسم"}`,
    `*الهاتف:* ${order.customerPhone.trim() || "بدون رقم"}`,
    `*تاريخ المناسبة:* ${order.eventDate}`,
    `*وقت التوصيل:* ${order.deliveryTime}`,
    `*منطقة التوصيل:* ${order.deliveryArea}`,
    "",
    `*الباقة:* ${order.tierLabel} — ${order.tierPrice} SAR`,
    `*السخانات:* ${order.mainDishes.join("، ")}`,
    `*المقبلات والسلطات:* ${order.sides.join("، ")}`,
  ]

  if (order.sweet) lines.push(`*إضافة حلا:* ${order.sweet} — ${order.sweetAddonPrice} SAR`)
  lines.push(`*الإجمالي:* ${order.total} SAR`)

  const notes = order.notes.trim()
  if (notes) lines.push(`*ملاحظات:* ${notes}`)

  return encodeURIComponent(lines.join("\n"))
}

// WhatsApp message for pickup orders
export function generatePickupWhatsAppMessage(
  items: { name: string; quantity: number; price: number; selectedIngredients?: string[] }[],
  subtotal: number,
  deliveryInfo: {
    name: string
    scheduledTime: string | null
  },
  discount?: WhatsAppDiscountInfo,
  orderNumber?: number
): string {
  const total = discount?.total ?? subtotal

  let message = `*طلب استلام من المحل - أمل سناك*\n\n`
  message += getOrderReferenceLine(orderNumber)
  message += `*الاسم:* ${deliveryInfo.name}\n`

  if (deliveryInfo.scheduledTime) {
    message += `*وقت الاستلام:* ${deliveryInfo.scheduledTime}\n`
  }

  message += `\n*الطلبات:*\n`
  items.forEach((item) => {
    message += `- ${item.name} x ${item.quantity} = ${item.price * item.quantity} SAR\n`
    const selections = formatOrderSelections(item.selectedIngredients)
    if (selections) {
      message += `  (${selections})\n`
    }
  })

  if (discount && discount.amount > 0) {
    const codeLabel = discount.code ? ` (${discount.code})` : ""
    message += `\n*المجموع الفرعي:* ${subtotal} SAR\n`
    message += `*الخصم${codeLabel}:* -${discount.amount} SAR\n`
  }
  message += `\n*الإجمالي:* ${total} SAR\n`
  message += `*نوع الطلب:* استلام من المحل 🏪\n`

  return encodeURIComponent(message)
}

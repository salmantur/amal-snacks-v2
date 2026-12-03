/**
 * Kitchen ticket content - isomorphic (no DOM, no canvas).
 * Shared by the browser renderer (lib/thermal-printer.ts) and the
 * server renderer (lib/print-ticket-server.ts) so both produce the
 * same ticket layout from the same order data.
 */

import { CATERING_MAIN_DISHES, CATERING_SIDES_POOL, CATERING_SWEETS } from "@/lib/catering"
import type { Order } from "@/lib/data"
import { normalizeArabicDigits } from "@/lib/text"
import { TRAY_ITEMS, TRAY_REQUIRED, getTraySizeChipLabel } from "@/lib/tray-configurator"

export const PAPER_WIDTH = 576 // TM-M30II 80mm = 576 dots at 203dpi

export type Line = {
  text: string
  bold?: boolean
  size?: number
  align?: "center" | "right" | "left"
  dir?: "ltr" | "rtl"
  padX?: number
  maxLines?: number
  continuationPrefix?: string
}

export type PrintMode = "readable" | "compact"
export type PrintDarkness = "light" | "normal" | "dark"

export const DEFAULT_PRINT_MODE: PrintMode = "readable"
export const DEFAULT_PRINT_DARKNESS: PrintDarkness = "dark"

function parseOption(value: string) {
  const [ar, en = ""] = value.split("||", 2).map((name) => name.trim())
  return { ar, en }
}

const traySizes: Partial<Record<string, string>> = { صغير: "Small", وسط: "Medium", كبير: "Large" }

function getTrayContents(selections: string[]) {
  // Saved sized trays start with the size label and then the seven selected snacks.
  const [size, ...snacks] = selections
  if (!size || snacks.length !== TRAY_REQUIRED) return null
  const items = snacks.map((snack) => {
    const { ar } = parseOption(snack)
    return TRAY_ITEMS.find((item) => item.ar === ar)
  })
  if (items.some((item) => !item) || new Set(items).size !== TRAY_REQUIRED) return null

  const label = getTraySizeChipLabel(size)
  const nameEn = traySizes[label]
  const match = normalizeArabicDigits(size).match(/(\d+)\s*(?:قطعة|قطع|pieces?\b)/i)
  if (!nameEn || !match) return null
  const pieces = Number(match[1])
  if (!Number.isSafeInteger(pieces) || pieces <= 0 || pieces % TRAY_REQUIRED !== 0) return null

  return {
    nameAr: label,
    nameEn,
    pieces,
    perItem: pieces / TRAY_REQUIRED,
    items: snacks.map((snack, index) => {
      const { ar, en } = parseOption(snack)
      return { ar, en: en || items[index]?.en || "" }
    }),
  }
}

const cateringPackageNames = new Map([
  ["الباقة العائلية", "Family Catering Package"],
  ["باقة الاجتماعات", "Meeting Catering Package"],
  ["باقة المناسبات", "Event Catering Package"],
])
const cateringDishNames = new Map(
  [...CATERING_MAIN_DISHES, ...CATERING_SIDES_POOL, ...CATERING_SWEETS].map(({ name, nameEn }) => [name, nameEn])
)

export function buildLines(order: Order, mode: PrintMode = DEFAULT_PRINT_MODE): Line[] {
  const date = order.createdAt.toLocaleDateString("en-GB", {
    timeZone: "Asia/Riyadh", weekday: "long", day: "numeric", month: "short", year: "numeric",
  })
  const time = order.createdAt.toLocaleTimeString("en-US", {
    timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit", hour12: true,
  })

  const isCompact = mode === "compact"
  const baseSize = isCompact ? -2 : 0
  const optionSize = isCompact ? 20 : 24
  const optionPadX = isCompact ? 34 : 44

  const L: Line[] = []
  const sep  = () => L.push({ text: "─".repeat(32), size: 20, align: "center", dir: "ltr" })
  const gap  = () => L.push({ text: "", size: 12 })

  // Header
  L.push({ text: "Amal Snack",      bold: true,  size: 44 + baseSize, align: "center", dir: "ltr" })
  L.push({ text: "Kitchen Ticket / تذكرة المطبخ", size: 26 + baseSize, align: "center", dir: "ltr" })
  sep()

  // Order number
  L.push({ text: `Order #${order.orderNumber} / الطلب`, bold: true, size: 40 + baseSize, align: "center", dir: "ltr" })
  gap()

  // Date & time
  L.push({ text: `Date: ${date} / التاريخ`, size: 24 + baseSize, align: "left", dir: "ltr" })
  L.push({ text: `Time: ${time} / الوقت`, size: 24 + baseSize, align: "left", dir: "ltr" })
  sep()

  // Customer
  L.push({ text: `Name / \u2067الاسم: ${order.customerName}\u2069`, bold: true, size: 28 + baseSize, align: "left", dir: "ltr" })
  if (order.scheduledTime) {
    L.push({ text: `Due / \u2067الموعد: ${order.scheduledTime}\u2069`, bold: true, size: 28 + baseSize, align: "left", dir: "ltr" })
  }
  L.push({
    text: order.orderType === "pickup" ? "Pickup / استلام" : "Delivery / توصيل",
    size: 24 + baseSize,
    align: "left",
    dir: "ltr"
  })
  sep()

  // Items
  L.push({ text: "Items / الأصناف", bold: true, size: 28 + baseSize, align: "left", dir: "ltr" })
  gap()

  for (const item of order.items) {
    const [type, label] = item.name.split(" — ", 2)
    const isCateringPackage = type === "باقة كاتيرينج"
    const cateringName = isCateringPackage
      ? cateringPackageNames.get(label) ?? "Catering Package"
      : type === "إضافة حلا" && cateringDishNames.has(label)
        ? `Dessert Add-on · ${cateringDishNames.get(label)}`
        : undefined
    const nameEn = item.nameEn?.trim() || cateringName
    const qty    = item.quantity

    // English name (large, bold)
    if (nameEn) {
      L.push({ text: `${qty}x  ${nameEn}`, bold: true, size: 30 + baseSize, align: "left", dir: "ltr" })
    }
    // Arabic name (smaller, right-aligned)
    L.push({
      text: nameEn ? item.name : `${qty} × ${item.name}`,
      bold: !nameEn,
      size: (nameEn ? 24 : 30) + baseSize,
      align: "right",
      dir: "rtl"
    })

    const selections = (item.selectedIngredients ?? []).filter((value) => typeof value === "string" && value.trim())
    const tray = getTrayContents(selections)
    const addOption = (text: string, dir: "rtl" | "ltr") => {
      L.push({
        text,
        size: optionSize,
        align: dir === "rtl" ? "right" : "left",
        dir,
        padX: optionPadX,
        maxLines: 2,
      })
    }

    if (tray) {
      addOption(`${tray.nameEn} · ${tray.pieces} pieces per tray`, "ltr")
      addOption(`${tray.nameAr} · ${tray.pieces} قطعة لكل صينية`, "rtl")
    }

    for (const { ar, en } of tray?.items ?? selections.map(parseOption)) {
      const prefix = tray ? `${tray.perItem} × ` : ""
      if (ar) addOption(prefix + ar, /[؀-ۿ]/.test(ar) ? "rtl" : "ltr")
      const english = en || (isCateringPackage ? cateringDishNames.get(ar) : undefined)
      if (english && english !== ar) addOption(prefix + english, "ltr")
    }
    gap()
  }

  // Notes
  if (order.notes) {
    sep()
    L.push({ text: "Notes / الملاحظات", bold: true, size: 26 + baseSize, align: "left", dir: "ltr" })
    L.push({ text: order.notes, size: 24 + baseSize, align: "left", dir: "ltr" })
  }

  sep()
  gap()

  return L
}

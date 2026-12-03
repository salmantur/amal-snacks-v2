import { z } from "zod"
import { WHATSAPP_NUMBER } from "@/lib/data"
import { decodePossibleMojibake } from "@/lib/text"

const STORAGE_KEY = "amal_checkout_confirmation"
const MAX_AGE_MS = 30 * 60 * 1000
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}`

const confirmationSchema = z.object({
  orderNumber: z.number().int().positive().optional(),
  name: z.string(),
  area: z.string(),
  total: z.number(),
  discount: z.number(),
  code: z.string(),
  type: z.enum(["pickup", "delivery"]),
  time: z.string(),
  message: z.string(),
  whatsAppOpened: z.boolean(),
})

const storedConfirmationSchema = confirmationSchema.extend({ id: z.uuid(), expiresAt: z.number() })
type Confirmation = z.infer<typeof confirmationSchema>
let latestConfirmation: z.infer<typeof storedConfirmationSchema> | undefined

export function rememberCheckoutConfirmation(details: Confirmation): string {
  const id = window.crypto.randomUUID()
  latestConfirmation = { ...details, id, expiresAt: Date.now() + MAX_AGE_MS }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(latestConfirmation))
  } catch {
    // The in-memory copy still works for navigation in this tab.
  }
  return id
}

export function readCheckoutConfirmation(id: string): Confirmation | undefined {
  if (latestConfirmation) {
    return latestConfirmation.id === id && latestConfirmation.expiresAt > Date.now() ? latestConfirmation : undefined
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const result = storedConfirmationSchema.safeParse(JSON.parse(raw))
    if (!result.success || result.data.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(STORAGE_KEY)
      return
    }
    if (result.data.id === id) return result.data
  } catch {
    // No confirmation is available when storage is blocked or corrupt.
  }
}

export function buildCheckoutWhatsAppUrl(message: string): string {
  return message.trim() ? `${WHATSAPP_URL}?text=${encodeURIComponent(message)}` : ""
}

export function readLegacyWhatsAppMessage(rawUrl: string): string {
  try {
    const url = new URL(rawUrl)
    if (`${url.origin}${url.pathname}` !== WHATSAPP_URL || url.username || url.password) return ""
    return decodePossibleMojibake(url.searchParams.get("text") || "")
  } catch {
    return ""
  }
}

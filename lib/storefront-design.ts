import type { AppleVariationId } from "@/lib/preview-design"

export const STOREFRONT_DESIGN_KEY = "storefront_design"
export const STOREFRONT_DESIGN_CACHE_KEY = "amal_apple_variation"
export const STOREFRONT_CHECKOUT_CACHE_KEY = "amal_checkout_variation"
export const DEFAULT_STOREFRONT_DESIGN: AppleVariationId = "hero"

const IDS: AppleVariationId[] = ["hero", "hero-bar", "hero-full", "hero-full-bar", "story", "atelier"]

export function normalizeStorefrontDesign(raw: unknown): AppleVariationId {
  const id = raw && typeof raw === "object" ? (raw as { variant?: unknown }).variant : raw
  return typeof id === "string" && (IDS as string[]).includes(id) ? (id as AppleVariationId) : DEFAULT_STOREFRONT_DESIGN
}

export function normalizeCheckoutDesign(raw: unknown): AppleVariationId {
  const storefront = normalizeStorefrontDesign(raw)
  const checkoutId = raw && typeof raw === "object" ? (raw as { checkoutVariant?: unknown }).checkoutVariant : null
  return typeof checkoutId === "string" && (IDS as string[]).includes(checkoutId)
    ? (checkoutId as AppleVariationId)
    : storefront
}

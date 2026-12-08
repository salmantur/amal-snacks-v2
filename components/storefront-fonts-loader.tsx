"use client"

import { useStorefrontFonts } from "@/hooks/use-storefront-fonts"

/** Applies the font choice saved in /admin/appearance to the storefront. */
export function StorefrontFontsLoader() {
  useStorefrontFonts()
  return null
}

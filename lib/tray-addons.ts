import { normalizeArabicDigits } from "@/lib/text"

// Older menu entries store the tray surcharge as Arabic text rather than a
// priced size (label::price). Only explicit "with tray" labels are surcharges.
export function getTrayAddonPrice(option: string): number {
  const normalized = normalizeArabicDigits(option).replace("٫", ".").trim()
  const match = normalized.match(/^مع\s+الصيني[ةه]\s*\(?\s*\+?\s*(\d+(?:\.\d{1,2})?)\s*(?:ريال(?:\s+سعودي)?|ر\.?\s*س\.?)\s*\)?\s*\+?$/u)
  return match ? Number(match[1]) : 0
}

export function getSelectedTrayAddonTotal(options: string[], selections: string[]): number {
  const selected = new Set(selections)
  return [...new Set(options)].reduce((total, option) => {
    return selected.has(option) ? total + getTrayAddonPrice(option) : total
  }, 0)
}

export function resolveTrayAddonSelections(options: string[], selections: string[]): string[] {
  const addons = [...new Set(options)].filter((option) => getTrayAddonPrice(option) > 0)
  if (!selections.some((option) => getTrayAddonPrice(option) > 0)) return selections

  // Older carts keep the surcharge in the selected label. When there's one
  // current tray option, use that label so the saved details match the price.
  const currentAddon = addons.length === 1 ? addons[0] : undefined
  const seen = new Set<string>()
  return selections.flatMap((selection) => {
    if (!getTrayAddonPrice(selection)) return [selection]
    const match = currentAddon ?? addons.find((option) => option === selection)
    if (!match || seen.has(match)) return []
    seen.add(match)
    return [match]
  })
}

export function parseTrayAddonAmount(input: string): number | null {
  const value = normalizeArabicDigits(input).trim().replace("٫", ".")
  if (!value) return 0
  if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null
  const amount = Number(value)
  return Number.isSafeInteger(Math.round(amount * 100)) ? amount : null
}

export function replaceTrayAddon(options: string[], amount: number): string[] {
  const current = options.filter((option) => getTrayAddonPrice(option) > 0)
  if (current.length === 1 && getTrayAddonPrice(current[0]) === amount) return options
  const other = options.filter((option) => !getTrayAddonPrice(option))
  return amount > 0 ? [...other, `مع الصينية (${amount} ريال)`] : other
}

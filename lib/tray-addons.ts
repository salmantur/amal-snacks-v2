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

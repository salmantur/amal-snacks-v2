export interface PrinterConfig {
  ip: string
}

export const DEFAULT_PRINTER_CONFIG: PrinterConfig = {
  ip: "192.168.100.205",
}

export function sanitizePrinterIp(raw: unknown): string {
  if (typeof raw !== "string") return ""
  return raw
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/.*$/, "")
    .trim()
}

export function normalizePrinterConfig(raw: unknown): PrinterConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_PRINTER_CONFIG
  const data = raw as Partial<PrinterConfig>
  const ip = sanitizePrinterIp(data.ip)
  return { ip: ip || DEFAULT_PRINTER_CONFIG.ip }
}

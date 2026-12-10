/**
 * Epson TM-M30II ePOS Print — Canvas Image method
 * Ticket: English labels, item names shown in both Arabic + English
 */

import type { Order } from "@/lib/data"
import { sanitizePrinterIp } from "@/lib/printer-config"
import {
  PAPER_WIDTH,
  DEFAULT_PRINT_MODE,
  DEFAULT_PRINT_DARKNESS,
  buildLines,
  type Line,
  type PrintMode,
  type PrintDarkness,
} from "@/lib/print-ticket"

let PRINTER_IP = "192.168.100.205"

export function getPrinterIp(): string {
  if (typeof window !== "undefined") {
    return localStorage.getItem("printer_ip") || PRINTER_IP
  }
  return PRINTER_IP
}

export function setPrinterIp(ip: string): void {
  PRINTER_IP = ip
  if (typeof window !== "undefined") {
    localStorage.setItem("printer_ip", ip)
  }
}

export function getPrintMode(): PrintMode {
  if (typeof window !== "undefined") {
    const value = localStorage.getItem("printer_mode")
    if (value === "compact" || value === "readable") return value
  }
  return DEFAULT_PRINT_MODE
}

export function setPrintMode(mode: PrintMode): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("printer_mode", mode)
  }
}

export function getPrintDarkness(): PrintDarkness {
  if (typeof window !== "undefined") {
    const value = localStorage.getItem("printer_darkness")
    if (value === "light" || value === "normal" || value === "dark") return value
  }
  return DEFAULT_PRINT_DARKNESS
}

export function setPrintDarkness(darkness: PrintDarkness): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("printer_darkness", darkness)
  }
}

// ── Canvas renderer ───────────────────────────────────────────────────────

function renderCanvas(lines: Line[]): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  const PAD = 24

  const chunkLongWord = (word: string, maxWidth: number): string[] => {
    const chunks: string[] = []
    let current = ""
    for (const ch of word) {
      const candidate = current + ch
      if (ctx.measureText(candidate).width <= maxWidth || current.length === 0) {
        current = candidate
      } else {
        chunks.push(current)
        current = ch
      }
    }
    if (current) chunks.push(current)
    return chunks.length > 0 ? chunks : [word]
  }

  const applyEllipsis = (line: string, maxWidth: number): string => {
    const ellipsis = "..."
    if (ctx.measureText(line + ellipsis).width <= maxWidth) return line + ellipsis
    let value = line
    while (value.length > 0 && ctx.measureText(value + ellipsis).width > maxWidth) {
      value = value.slice(0, -1)
    }
    return value ? value + ellipsis : ellipsis
  }

  const wrapLine = (line: Line, maxWidth: number): string[] => {
    const text = line.text
    if (!text) return [""]
    const paragraphs = text.split("\n")
    const wrapped: string[] = []
    const continuation = line.continuationPrefix ?? ""

    for (const paragraph of paragraphs) {
      if (!paragraph.trim()) {
        wrapped.push("")
        continue
      }

      const words = paragraph.split(/\s+/)
      let current = ""

      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word
        if (ctx.measureText(candidate).width <= maxWidth) {
          current = candidate
          continue
        }

        if (current) wrapped.push(current)

        if (ctx.measureText(word).width <= maxWidth) {
          current = continuation + word
        } else {
          const parts = chunkLongWord(word, maxWidth)
          wrapped.push(...parts.slice(0, -1).map((part, idx) => (idx === 0 ? part : continuation + part)))
          current = continuation + parts[parts.length - 1]
        }
      }

      if (current) wrapped.push(current)
    }

    const maxLines = line.maxLines
    if (maxLines && wrapped.length > maxLines) {
      const truncated = wrapped.slice(0, maxLines)
      truncated[maxLines - 1] = applyEllipsis(truncated[maxLines - 1], maxWidth)
      return truncated
    }

    return wrapped.length > 0 ? wrapped : [text]
  }

  const measured = lines.map((l) => {
    const size = l.size ?? 28
    const lh = size + 12
    const padX = l.padX ?? PAD
    const maxWidth = Math.max(120, PAPER_WIDTH - padX * 2)
    ctx.font = `${l.bold ? "bold " : ""}${size}px Arial, sans-serif`
    const wrapped = wrapLine(l, maxWidth)
    return { ...l, size, lh, wrapped, padX }
  })

  let totalH = PAD
  for (const l of measured) totalH += l.lh * l.wrapped.length
  totalH += PAD

  canvas.width = PAPER_WIDTH
  canvas.height = Math.ceil(totalH / 8) * 8 // must be multiple of 8 for TM-M30II

  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = "#000000"
  ctx.textBaseline = "top"

  let y = PAD
  for (const l of measured) {
    ctx.font = `${l.bold ? "bold " : ""}${l.size}px Arial, sans-serif`
    ctx.direction = l.dir ?? "ltr"

    const align = l.align ?? "left"
    ctx.textAlign = align === "center" ? "center" : align === "right" ? "right" : "left"
    const x = align === "center" ? PAPER_WIDTH / 2 : align === "right" ? PAPER_WIDTH - l.padX : l.padX

    for (const row of l.wrapped) {
      if (row) ctx.fillText(row, x, y)
      y += l.lh
    }
  }

  return canvas
}

// ── Ticket preview (used by admin to show what will print) ────────────────

export function getTicketPreviewDataUrl(
  order: Order,
  mode: PrintMode = getPrintMode(),
  darkness: PrintDarkness = getPrintDarkness(),
): string {
  void darkness
  const canvas = renderCanvas(buildLines(order, mode))
  return canvas.toDataURL("image/png")
}

// ── Direct-to-printer sending (browser → printer over the LAN) ────────────
//
// Mirrors lib/print-ticket-server.ts's Node/@napi-rs/canvas renderer, but
// runs entirely in the browser so the ticket can be sent straight to the
// printer's local ePOS-Print endpoint - no server hop, so the printer never
// needs to be reachable from the internet. Requires the printer to serve
// its ePOS-Print endpoint over HTTPS with a certificate this browser
// trusts (see /admin/printer) - otherwise the browser blocks the request
// as mixed content, since this app itself is loaded over HTTPS.

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = ""
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

export type EposStripCommand =
  | { type: "image"; w: number; h: number; b64: string }
  | { type: "feed"; unit: number }

const MIN_FEED_GAP_ROWS = 12
const MAX_FEED_UNIT = 255

/**
 * Converts a black-on-white RGBA canvas buffer into compact monochrome ePOS-Print
 * image strips separated by paper-feed commands. Skipping blank vertical bands and
 * cropping unused right-hand whitespace cuts HTTPS payload size significantly on
 * Epson TM-M30II printers while keeping rendered output pixel-identical.
 */
export function packMonoStrips(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  darkness: PrintDarkness,
): EposStripCommand[] {
  const threshold = darkness === "light" ? 112 : darkness === "dark" ? 152 : 128
  const rowMaxX = new Int32Array(h)
  rowMaxX.fill(-1)

  for (let y = 0; y < h; y++) {
    const rowOffset = y * w * 4
    let maxX = -1
    for (let x = w - 1; x >= 0; x--) {
      // Canvas renders black text on a white background, so the red channel matches luminance.
      if (data[rowOffset + x * 4] < threshold) {
        maxX = x
        break
      }
    }
    rowMaxX[y] = maxX
  }

  const bands: Array<{ start: number; end: number }> = []
  let y = 0
  while (y < h) {
    while (y < h && rowMaxX[y] === -1) y++
    if (y >= h) break
    const start = y
    let end = y
    y++
    while (y < h) {
      if (rowMaxX[y] !== -1) {
        end = y
        y++
        continue
      }
      let blankEnd = y
      while (blankEnd < h && rowMaxX[blankEnd] === -1) blankEnd++
      if (blankEnd >= h || blankEnd - y >= MIN_FEED_GAP_ROWS) {
        y = blankEnd
        break
      }
      y = blankEnd
    }
    bands.push({ start, end })
  }

  const commands: EposStripCommand[] = []

  for (let b = 0; b < bands.length; b++) {
    const { start, end } = bands[b]
    let maxX = 0
    for (let row = start; row <= end; row++) {
      if (rowMaxX[row] > maxX) maxX = rowMaxX[row]
    }

    const stripW = Math.min(Math.ceil(w / 8) * 8, Math.max(8, Math.ceil((maxX + 1) / 8) * 8))
    const rawH = end - start + 1
    const stripH = Math.ceil(rawH / 8) * 8 // multiple of 8 for TM-M30II
    const rowBytes = stripW / 8
    const mono = new Uint8Array(rowBytes * stripH)

    for (let row = 0; row < rawH; row++) {
      const srcRowOffset = (start + row) * w * 4
      const dstRowOffset = row * rowBytes
      const rowRight = rowMaxX[start + row]
      if (rowRight === -1) continue
      const maxByte = Math.min(rowBytes, Math.floor(rowRight / 8) + 1)
      for (let bx = 0; bx < maxByte; bx++) {
        const baseX = bx * 8
        let byte = 0
        for (let bit = 0; bit < 8; bit++) {
          const x = baseX + bit
          if (x < w && data[srcRowOffset + x * 4] < threshold) {
            byte |= 1 << (7 - bit)
          }
        }
        mono[dstRowOffset + bx] = byte
      }
    }

    commands.push({ type: "image", w: stripW, h: stripH, b64: uint8ArrayToBase64(mono) })

    if (b + 1 < bands.length) {
      let gap = bands[b + 1].start - (start + stripH)
      while (gap > 0) {
        const step = Math.min(MAX_FEED_UNIT, gap)
        commands.push({ type: "feed", unit: step })
        gap -= step
      }
    }
  }

  return commands
}

export function buildTicketXml(order: Order, mode: PrintMode = getPrintMode(), darkness: PrintDarkness = getPrintDarkness()): string {
  const canvas = renderCanvas(buildLines(order, mode))
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!
  const { data, width: w, height: h } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const commands = packMonoStrips(data, w, h, darkness)

  const bodyCommands = commands
    .map((cmd) =>
      cmd.type === "image"
        ? `      <image width="${cmd.w}" height="${cmd.h}" color="color_1" mode="mono">${cmd.b64}</image>`
        : `      <feed unit="${cmd.unit}"/>`,
    )
    .join("\n")

  return `<?xml version="1.0" encoding="utf-8"?>
<s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/">
  <s:Body>
    <epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">
      <text align="left"/>
${bodyCommands}
      <feed line="5"/>
      <cut type="feed"/>
    </epos-print>
  </s:Body>
</s:Envelope>`
}

const printerQueues = new Map<string, Promise<void>>()

function enqueueForPrinter<T>(host: string, task: () => Promise<T>): Promise<T> {
  const previous = printerQueues.get(host) ?? Promise.resolve()
  const run = previous.then(task, task)
  const tail = run.then(
    () => {
      if (printerQueues.get(host) === tail) printerQueues.delete(host)
    },
    () => {
      if (printerQueues.get(host) === tail) printerQueues.delete(host)
    },
  )
  printerQueues.set(host, tail)
  return run
}

const PRINTER_ERRORS: Record<string, string> = {
  EPTR_REC_EMPTY: "نفد ورق الطابعة. ضع لفة ورق جديدة ثم أعد المحاولة.",
  EPTR_COVER_OPEN: "غطاء الطابعة مفتوح. أغلقه ثم أعد المحاولة.",
  SchemaError: "رفضت الطابعة صيغة التذكرة (SchemaError).",
  DeviceNotFound: "لم تتعرف الطابعة على الجهاز local_printer (DeviceNotFound). تحقق من إعداد ePOS-Print.",
}

export async function sendTicketToPrinter(xml: string, ip: string): Promise<void> {
  const host = sanitizePrinterIp(ip)
  if (!host) throw new Error("عنوان IP للطابعة غير مضبوط")

  return enqueueForPrinter(host, async () => {
    const url = `https://${host}/cgi-bin/epos/service.cgi?devid=local_printer&timeout=10000`
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)

    let response: Response
    let body: string
    try {
      response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/xml; charset=utf-8", "SOAPAction": '""' },
        body: xml,
        signal: controller.signal,
      })
      body = response.ok ? await response.text() : ""
    } catch (err) {
      if (controller.signal.aborted) {
        throw new Error(`انتهت مهلة انتظار رد الطابعة (${host}). تأكد أن الهاتف والطابعة على نفس الشبكة، وافتح عنوان الطابعة في Safari. تحقق من خروج التذكرة قبل إعادة الطباعة.`)
      }
      const msg = err instanceof Error ? err.message : String(err)
      throw new Error(`تعذر الوصول إلى الطابعة (${host}). تأكد من تفعيل HTTPS على الطابعة وأن هذا الجهاز يثق بشهادتها: ${msg}`)
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) throw new Error(`الطابعة رفضت الطلب (${response.status})`)
    const document = new DOMParser().parseFromString(body, "application/xml")
    const result = document.getElementsByTagNameNS("*", "response")[0]
    const success = result?.getAttribute("success")
    if (success === "true" || success === "1") return
    if (success !== "false" && success !== "0") {
      throw new Error("لم تؤكد الطابعة استلام طلب الطباعة. تحقق من تفعيل ePOS-Print ومن عنوان الطابعة.")
    }

    const code = result.getAttribute("code")
    const message = code && Object.hasOwn(PRINTER_ERRORS, code) ? PRINTER_ERRORS[code] : undefined
    throw new Error(message ?? (code ? `فشلت الطباعة (${code})` : "رفضت الطابعة طلب الطباعة"))
  })
}

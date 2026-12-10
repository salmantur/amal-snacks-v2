import { afterEach, describe, expect, it, vi } from "vitest"
import { DEFAULT_PRINTER_CONFIG, normalizePrinterConfig, sanitizePrinterIp } from "@/lib/printer-config"
import { packMonoStrips, sendTicketToPrinter } from "@/lib/thermal-printer"

function createWhiteRgba(w: number, h: number): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4)
  buf.fill(255)
  return buf
}

function setBlackPixel(buf: Uint8ClampedArray, w: number, x: number, y: number): void {
  const idx = (y * w + x) * 4
  buf[idx] = 0
  buf[idx + 1] = 0
  buf[idx + 2] = 0
  buf[idx + 3] = 255
}

describe("printer IP normalization", () => {
  it("strips protocol prefixes, paths, and whitespace", () => {
    expect(sanitizePrinterIp("https://192.168.100.135")).toBe("192.168.100.135")
    expect(sanitizePrinterIp("  https://192.168.100.135/cgi-bin/epos/service.cgi  ")).toBe("192.168.100.135")
    expect(sanitizePrinterIp("http://192.168.100.135/")).toBe("192.168.100.135")
    expect(normalizePrinterConfig({ ip: "https://192.168.100.135" })).toEqual({ ip: "192.168.100.135" })
    expect(normalizePrinterConfig({ ip: "   " })).toEqual(DEFAULT_PRINTER_CONFIG)
  })
})

describe("packMonoStrips", () => {
  it("returns no commands for a completely blank canvas", () => {
    const buf = createWhiteRgba(64, 32)
    expect(packMonoStrips(buf, 64, 32, "normal")).toEqual([])
  })

  it("trims blank padding, crops right whitespace to 8px multiples, and uses feed for blank bands", () => {
    const w = 576
    const h = 80
    const buf = createWhiteRgba(w, h)

    // Band 1: rows 10..12 with ink up to x = 19 (crops width from 576 -> 24, height 3 -> 8)
    setBlackPixel(buf, w, 0, 10)
    setBlackPixel(buf, w, 19, 12)

    // Blank rows 13..39 (27 blank rows; padded strip 1 ends at row 17, leaving 22 dots of feed)
    // Band 2: row 40 with ink up to x = 550 (crops width to 552, height 1 -> 8)
    setBlackPixel(buf, w, 550, 40)

    const cmds = packMonoStrips(buf, w, h, "dark")
    expect(cmds).toHaveLength(3)

    const [first, feed, second] = cmds
    expect(first.type).toBe("image")
    if (first.type === "image") {
      expect(first.w).toBe(24)
      expect(first.h).toBe(8)
      const bytes = Uint8Array.from(atob(first.b64), (c) => c.charCodeAt(0))
      expect(bytes.length).toBe((24 / 8) * 8)
      // Row 0 (y=10), x=0 -> bit 7 of byte 0
      expect(bytes[0]).toBe(0b10000000)
      // Row 2 (y=12), x=19 -> byte 2, bit (7 - 3) = bit 4
      expect(bytes[2 * 3 + 2]).toBe(0b00010000)
    }

    expect(feed).toEqual({ type: "feed", unit: 22 })

    expect(second.type).toBe("image")
    if (second.type === "image") {
      expect(second.w).toBe(552)
      expect(second.h).toBe(8)
    }
  })

  it("chunks feed commands above 255 dots", () => {
    const w = 32
    const h = 340
    const buf = createWhiteRgba(w, h)
    setBlackPixel(buf, w, 1, 0)
    setBlackPixel(buf, w, 1, 320)

    const cmds = packMonoStrips(buf, w, h, "normal")
    const feeds = cmds.filter((c) => c.type === "feed")
    // Band 1 is padded to 8 rows (0..7), next band starts at 320 -> gap = 312 = 255 + 57
    expect(feeds).toEqual([
      { type: "feed", unit: 255 },
      { type: "feed", unit: 57 },
    ])
  })
})

describe("sendTicketToPrinter", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it.each([
    ['<response success="false" code="EPTR_REC_EMPTY"/>', "نفد ورق الطابعة"],
    ['<response success="0" code="EPTR_COVER_OPEN"/>', "غطاء الطابعة مفتوح"],
    ['<response success="false" code="SchemaError"/>', "SchemaError"],
    ['<response success="false" code="DeviceNotFound"/>', "DeviceNotFound"],
    ['<response success="false" code="EX_TIMEOUT"/>', "EX_TIMEOUT"],
    ['<html>Printer settings</html>', "لم تؤكد الطابعة"],
  ])("reports an unsuccessful printer response even when HTTP succeeds (%s)", async (body, error) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body, { status: 200 }))

    await expect(sendTicketToPrinter("<job/>", "192.168.1.55")).rejects.toThrow(error)
  })

  it("reports a timeout even when the printer sent HTTP headers before stalling", async () => {
    vi.useFakeTimers()
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, options) => {
      const response = new Response(null, { status: 200 })
      vi.spyOn(response, "text").mockImplementation(() => new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () => reject(new DOMException("Fetch is aborted", "AbortError")), { once: true })
      }))
      return response
    })

    const result = expect(sendTicketToPrinter("<job/>", "192.168.1.55")).rejects.toThrow("انتهت مهلة انتظار رد الطابعة")
    await vi.advanceTimersByTimeAsync(15000)
    await result
  })

  it("accepts a successful ePOS response inside a namespaced SOAP envelope", async () => {
    const body = '<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"><soap:Body><e:response xmlns:e="http://www.epson-pos.com/schemas/2011/03/epos-print" success="1"/></soap:Body></soap:Envelope>'
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body, { status: 200 }))

    await expect(sendTicketToPrinter("<job/>", "192.168.1.55")).resolves.toBeUndefined()
  })

  it("sanitizes https:// printer input and serializes concurrent requests to the same IP", async () => {
    const firstGate = Promise.withResolvers<Response>()
    const secondGate = Promise.withResolvers<Response>()
    const urls: string[] = []

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementationOnce((input) => {
        urls.push(String(input))
        return firstGate.promise
      })
      .mockImplementationOnce((input) => {
        urls.push(String(input))
        return secondGate.promise
      })

    const p1 = sendTicketToPrinter("<xml>1</xml>", "https://192.168.100.135/")
    const p2 = sendTicketToPrinter("<xml>2</xml>", "192.168.100.135")

    // Flush microtasks; only the first request should have started while the printer is busy.
    await Promise.resolve()
    await Promise.resolve()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(urls[0]).toBe("https://192.168.100.135/cgi-bin/epos/service.cgi?devid=local_printer&timeout=10000")

    // Even if the first print fails, the queued second print still runs cleanly afterward.
    firstGate.reject(new Error("timeout"))
    await expect(p1).rejects.toThrow("192.168.100.135")

    await Promise.resolve()
    await Promise.resolve()
    expect(fetchMock).toHaveBeenCalledTimes(2)

    secondGate.resolve(new Response('<response success="true"/>', { status: 200 }))
    await expect(p2).resolves.toBeUndefined()
  })
})

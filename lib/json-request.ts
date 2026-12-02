type JsonBodyResult = { ok: true; data: unknown } | { ok: false; status: 400 | 413 }

/** Limit bytes before parsing, including streamed requests without Content-Length. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<JsonBodyResult> {
  if (Number(request.headers.get("content-length")) > maxBytes) {
    return { ok: false, status: 413 }
  }
  if (!request.body) return { ok: false, status: 400 }

  const reader = request.body.getReader()
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let bytes = 0
  let text = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => undefined)
        return { ok: false, status: 413 }
      }
      text += decoder.decode(value, { stream: true })
    }
    return { ok: true, data: JSON.parse(text + decoder.decode()) as unknown }
  } catch {
    return { ok: false, status: 400 }
  } finally {
    reader.releaseLock()
  }
}

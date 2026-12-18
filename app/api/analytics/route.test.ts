// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest"
import { POST } from "./route"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it("forwards only approved production events without browser headers or parameters", async () => {
  const send = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
  vi.stubGlobal("fetch", send)
  vi.stubEnv("NEXT_PUBLIC_GA4_ENABLED", "true")
  vi.stubEnv("GA4_API_SECRET", "test-secret")
  vi.stubEnv("VERCEL_ENV", "production")
  const request = (name: string) => new Request("https://amalsnacks.com/api/analytics?name=private", {
    method: "POST",
    headers: { origin: "https://amalsnacks.com", host: "amalsnacks.com", "content-type": "application/json", cookie: "private" },
    body: JSON.stringify({ ...(name === "whatsapp_handoff" ? {} : { name }), page: "/confirmation", client: "123.1700000000", session: Math.floor(Date.now() / 1000) }),
  })
  expect((await POST(request("page_view"))).status).toBe(403)
  vi.stubEnv("NODE_ENV", "production")
  expect((await POST(request("purchase"))).status).toBe(400)
  expect((await POST(request("whatsapp_handoff"))).status).toBe(204)
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0][0].searchParams.get("measurement_id")).toBe("G-TRCQS4Q2KP")
  expect(JSON.stringify(send.mock.calls)).not.toContain("private")
})

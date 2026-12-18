import { afterEach, expect, it, vi } from "vitest"
import { payload } from "./analytics-payload"
import { acquisition } from "./analytics-source"
import { choose, stopAnalytics, storefrontPage, track } from "./store-analytics"

afterEach(() => {
  stopAnalytics()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  localStorage.clear()
})

it("reduces attribution to known campaigns and public domains", () => {
  expect(acquisition("?utm_source=Instagram&utm_medium=social&utm_campaign=eid&utm_term=private&gclid=private",
    "https://private.instagram.com/private?address=private")).toEqual({
    campaign_source: "instagram", campaign_medium: "social", campaign_name: "eid",
    page_referrer: "https://instagram.com/",
  })
  expect(acquisition("?utm_source=private&utm_medium=social", "https://instagram.com.example.org"))
    .toEqual({ page_referrer: "" })
  expect(acquisition("?utm_source=google&utm_source=private&utm_medium=cpc", "")).toEqual({ page_referrer: "" })
  expect(storefrontPage("/admin/login")).toBeUndefined()
  expect(storefrontPage("/product/0501234567")).toBe("/product")
})

it("rejects stale or synthetic session data, purchases and extra fields", () => {
  const base = { client: "123.1700000000", session: Math.floor(Date.now() / 1000), page: "/checkout" }
  for (const extra of [
    { name: "purchase" }, { client: crypto.randomUUID() }, { page: "/admin" },
    { page: "/confirmation?name=private" }, { message: "private" },
    { session: base.session - 86400 }, { items: [] }, { engagement_time_msec: 1 },
  ]) expect(payload({ ...base, ...extra })).toBeUndefined()
})

it("joins a single handoff to the active tag session without exposing URLs or duplicating events", () => {
  const send = vi.fn().mockResolvedValue({})
  vi.stubGlobal("fetch", send)
  vi.stubEnv("NEXT_PUBLIC_GA4_ENABLED", "true")
  const url = new URL("https://amalsnacks.com/product/42?utm_source=google&utm_medium=cpc&utm_campaign=private#phone")
  vi.stubGlobal("location", url)
  choose("yes")
  track("page_view")
  vi.stubEnv("NODE_ENV", "production")
  choose("no")
  track("page_view")
  expect(document.querySelector("iframe")).toBeNull()
  choose("yes")
  const item = { id: "42", quantity: 2, name: "private", selectedIngredients: ["private"] }
  track("view_item", [item])
  track("page_view")
  const frame = document.querySelector("iframe")!
  expect(frame.referrerPolicy).toBe("no-referrer")
  const win = { location: { href: url.origin + "/analytics-frame.html" }, document: document.implementation.createHTMLDocument() }
  Object.defineProperty(frame, "contentWindow", { value: win })
  frame.dispatchEvent(new Event("load"))
  track("add_to_cart", [{ id: "private" }])
  url.pathname = "/checkout"
  track("begin_checkout", [item])
  track("whatsapp_handoff")
  const commands = Reflect.get(win, "dataLayer") as IArguments[]
  expect(JSON.stringify(commands)).not.toContain("private")
  expect(commands.find(c => c[0] === "set")?.[1]).toMatchObject({
    send_page_view: false, page_location: "https://amalsnacks.com/product", campaign_source: "google",
  })
  expect(commands.findIndex(c => c[0] === "set")).toBeLessThan(commands.findIndex(c => c[0] === "js"))
  expect(commands.filter(c => c[0] === "event").map(c => c[1])).toEqual([
    "page_view", "view_item", "page_view", "begin_checkout",
  ])
  const get = (name: string) => commands.findLast(c => c[0] === "get" && c[2] === name)?.[3]
  const session = Math.floor(Date.now() / 1000)
  get("session_id")(String(session))
  expect(send).not.toHaveBeenCalled()
  get("client_id")("123.1700000000")
  get("client_id")("123.1700000000")
  expect(send).toHaveBeenCalledOnce()
  const options = send.mock.calls[0][1]
  expect(options.referrerPolicy).toBe("no-referrer")
  expect(payload(JSON.parse(options.body))).toMatchObject({
    client_id: "123.1700000000", events: [{ name: "whatsapp_handoff", params: { session_id: session } }],
  })
  track("whatsapp_handoff")
  choose("no")
  get("client_id")("123.1700000000")
  get("session_id")(session)
  expect(send).toHaveBeenCalledOnce()
})

it("measures foreground time once and excludes time in background tabs", async () => {
  const { observeEngagement } = await import("./analytics-engagement")
  let now = 0
  let visible = true
  vi.spyOn(performance, "now").mockImplementation(() => now)
  vi.spyOn(document, "hasFocus").mockReturnValue(true)
  vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visible ? "visible" : "hidden")
  const durations: number[] = []
  const timer = observeEngagement(() => durations.push(timer.take()))
  now = 100
  expect(timer.take()).toBe(100)
  expect(timer.take()).toBe(0)
  now = 145
  visible = false
  document.dispatchEvent(new Event("visibilitychange"))
  expect(durations).toEqual([45])
  now = 900
  visible = true
  document.dispatchEvent(new Event("visibilitychange"))
  now = 1000
  window.dispatchEvent(new Event("blur"))
  now = 1300
  expect(timer.take()).toBe(100)
  timer.stop()
  vi.restoreAllMocks()
})

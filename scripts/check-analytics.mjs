// Supply a local copy of this stream's public gtag.js. No page requests
// leave Chromium. Never load the real storefront or send synthetic events.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import { buildSync } from "esbuild"

const tag = readFileSync(process.argv[2], "utf8")
const script = buildSync({
  entryPoints: ["lib/store-analytics.ts"], bundle: true, write: false,
  globalName: "store", format: "iife",
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_GA4_ENABLED": '"true"',
    "process.env.NEXT_PUBLIC_AMAL_ENV": '"production"',
  },
}).outputFiles[0].text

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH })
try {
  const context = await browser.newContext({ serviceWorkers: "block" })
  const page = await context.newPage()
  const events = []
  const handoffs = []
  const leaks = []
  let loads = 0
  await context.route("**/*", async route => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.pathname === "/product/123") return route.fulfill({
      contentType: "text/html",
      body: '<title>PRIVATE</title><input value="PRIVATE"><a href="https://wa.me/PRIVATE">PRIVATE</a>',
    })
    const body = request.postData() || ""
    const outbound = request.url() + JSON.stringify(request.headers()) + body
    if (/PRIVATE/.test(outbound)) leaks.push(url.pathname)
    if (url.pathname === "/analytics-frame.html") return route.fulfill({ path: "public/analytics-frame.html" })
    if (url.pathname === "/gtag/js") {
      loads++
      return route.fulfill({ body: tag, contentType: "application/javascript" })
    }
    if (url.pathname === "/api/analytics") handoffs.push(request.postDataJSON())
    if (url.pathname === "/g/collect") {
      for (const line of body.split(/\r?\n/).filter(Boolean).concat(body ? [] : [""])) {
        events.push({ ...Object.fromEntries(url.searchParams), ...Object.fromEntries(new URLSearchParams(line)) })
      }
    }
    return route.fulfill({ status: 204 })
  })
  await page.goto("https://amalsnacks.com/product/123?utm_source=instagram&utm_medium=social&utm_campaign=eid&phone=PRIVATE&gclid=PRIVATE#PRIVATE")
  await page.addScriptTag({ content: script })
  await page.evaluate(() => window.store.track("page_view"))
  assert.equal(await page.locator("iframe").count(), 0)
  await page.evaluate(() => {
    window.store.choose("yes")
    window.store.track("view_item", [{ id: "123", name: "PRIVATE" }])
    window.store.track("page_view")
  })
  await page.waitForFunction(() => window.frames[0]?.google_tag_manager)
  await page.waitForTimeout(400)
  await page.evaluate(() => {
    history.pushState({}, "", "/checkout?name=PRIVATE")
    window.store.track("page_view")
    window.store.track("begin_checkout", [{ id: "123" }])
  })
  await page.waitForTimeout(400)
  const forwarded = page.waitForRequest("**/api/analytics", { timeout: 5000 })
  await page.evaluate(() => window.store.track("whatsapp_handoff"))
  await forwarded
  await page.evaluate(() => window.store.choose("no"))
  // The library batches earlier hits and flushes them on frame unload.
  await page.waitForTimeout(750)
  assert.deepEqual(leaks, [])
  assert.equal(loads, 1)
  assert.deepEqual(await context.cookies(), [])
  const views = events.filter(event => event.en === "page_view")
  assert.deepEqual(views.map(view => view.dl), ["https://amalsnacks.com/product", "https://amalsnacks.com/checkout"])
  const [first] = views
  assert.deepEqual([first.cs, first.cm, first.cn], ["instagram", "social", "eid"])
  for (const name of ["view_item", "begin_checkout"]) {
    assert.equal(events.filter(event => event.en === name).length, 1)
  }
  assert.ok(!events.some(event => ["purchase", "whatsapp_handoff"].includes(event.en)))
  assert.equal(handoffs.length, 1)
  assert.equal(handoffs[0].client, first.cid)
  assert.equal(String(handoffs[0].session), first.sid)
  assert.ok(handoffs[0].duration > 0)
  assert.ok(events.some(event => Number(event._et) > 0))
  console.log("Verified consent, acquisition, page views, engagement, handoff IDs and withdrawal.")
} finally {
  await browser.close()
}

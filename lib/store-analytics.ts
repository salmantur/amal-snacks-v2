import { observeEngagement } from "./analytics-engagement"
import { acquisition } from "./analytics-source"

export const origins = ["https://amalsnacks.com", "https://www.amalsnacks.com"]
export const pages = ["/", "/product", "/catering", "/catering/build", "/checkout", "/confirmation"] as const
export type Page = typeof pages[number]
export const preference = "amal.analytics.v2"
export const measurementId = "G-TRCQS4Q2KP"

export function storefrontPage(path: string): Page | undefined {
  if (/^\/product\/[^/]+$/.test(path)) return "/product"
  return pages.find(page => page !== "/product" && page === path)
}

export function enabled() {
  return process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_AMAL_ENV !== "staging" &&
    process.env.NEXT_PUBLIC_GA4_ENABLED === "true" && origins.includes(location.origin)
}

export function consent() {
  try {
    return localStorage.getItem(preference)
  } catch {
    return "no"
  }
}

export function choose(value: "yes" | "no") {
  try {
    localStorage.setItem(preference, value)
    if (value === "no") stopAnalytics(true)
    window.dispatchEvent(new Event("amal-consent"))
  } catch {
    // Storage unavailable. Analytics requires a stored opt-in.
  }
}

type Product = { id: string; quantity?: number }
type EventName = "page_view" | "view_item" | "add_to_cart" | "begin_checkout" | "whatsapp_handoff"

type Tag = (...args: unknown[]) => void
type Send = (tag: Tag) => void
let frame: HTMLIFrameElement | undefined
let tag: Tag | undefined
let pending: Send[] = []
let engagement: ReturnType<typeof observeEngagement> | undefined

function flushEngagement() {
  if (!permitted()) return
  const duration = engagement?.take()
  if (duration) enqueue(gtag => gtag("event", "storefront_engagement", {
    send_to: measurementId, engagement_time_msec: duration,
  }))
}

let previous = ""
let currentPath = ""

export function stopAnalytics(clearCookies = false) {
  engagement?.stop()
  engagement = undefined
  const win = frame?.contentWindow
  if (win) Reflect.set(win, "ga-disable-" + measurementId, true)
  frame?.remove()
  frame = tag = undefined
  pending = []
  previous = currentPath = ""
  if (clearCookies) {
    for (const cookie of document.cookie.split(";")) {
      const key = cookie.trim().split("=")[0]
      if (/^amal_ga(?:_[A-Z0-9]+)?$/.test(key)) {
        document.cookie = key + "=; Path=/; Max-Age=0; Secure; SameSite=Lax"
      }
    }
  }
}

function permitted() {
  return enabled() && !!storefrontPage(location.pathname) && consent() === "yes"
}

function enqueue(send: Send) {
  if (tag) return send(tag)
  if (pending.length < 100) pending.push(send)
  if (frame) return
  // No automatic listeners on the storefront document, its forms or external links.
  const element = document.createElement("iframe")
  element.hidden = true
  element.title = "Google Analytics"
  element.referrerPolicy = "no-referrer"
  element.src = "/analytics-frame.html"
  frame = element
  element.onload = () => {
    if (frame !== element || !permitted()) return
    const win = element.contentWindow
    if (!win || win.location.href !== location.origin + "/analytics-frame.html") return
    const queue: IArguments[] = []
    Reflect.set(win, "dataLayer", queue)
    tag = function gtag() {
      // Google's queue requires the arguments object.
      // eslint-disable-next-line prefer-rest-params
      queue.push(arguments)
    }
    Reflect.set(win, "gtag", tag)
    for (const run of pending) run(tag)
    pending = []
    const script = win.document.createElement("script")
    script.async = true
    script.referrerPolicy = "no-referrer"
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId
    win.document.head.append(script)
  }
  document.body.append(element)
}

function pageView(page: Page) {
  if (currentPath === location.pathname) return
  const first = !previous
  if (first) engagement = observeEngagement(flushEngagement)
  else flushEngagement()
  const fields = {
    page_location: origins[0] + page, page_title: "Amal Snacks " + page,
    ...(first ? acquisition(location.search, document.referrer) : { page_referrer: previous }),
  }
  currentPath = location.pathname
  previous = fields.page_location
  enqueue(gtag => {
    if (first) {
      gtag("consent", "default", {
        analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
      })
      // Apply before js. This stream auto-configures on initialization.
      gtag("set", {
        ...fields, send_page_view: false, allow_google_signals: false,
        allow_ad_personalization_signals: false, cookie_prefix: "amal",
        cookie_domain: "none", cookie_expires: 1800, cookie_flags: "SameSite=Lax;Secure",
      })
      gtag("js", new Date())
      gtag("config", measurementId, { send_page_view: false })
    } else {
      gtag("set", { ...fields, campaign_name: null, campaign_source: null, campaign_medium: null })
    }
    gtag("event", "page_view", { send_to: measurementId, ...fields })
  })
}

function handoff(gtag: Tag, page: Page, duration: number) {
  let client: unknown
  let session: number | undefined
  let sent = false
  function forward() {
    if (sent || !client || !session || tag !== gtag || !permitted()) return
    sent = true
    void fetch("/api/analytics", {
      method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ page, client, session, ...(duration ? { duration } : {}) }),
    }).catch(() => {})
  }
  gtag("get", measurementId, "client_id", (id: unknown) => {
    if (typeof id === "string" && /^\d{1,10}\.\d{10}$/.test(id)) client = id
    forward()
  })
  gtag("get", measurementId, "session_id", (id: unknown) => {
    if (/^\d{10}$/.test(String(id))) session = Number(id)
    forward()
  })
}

export function track(name: EventName, products: Product[] = []) {
  try {
    const page = storefrontPage(location.pathname)
    if (!page || !permitted()) return
    // A child effect may report a product before the layout effect runs.
    pageView(page)
    if (name === "page_view") return
    if (name === "whatsapp_handoff") {
      const duration = engagement?.take() ?? 0
      return enqueue(gtag => handoff(gtag, page, duration))
    }
    const items = products.slice(0, 200).map(({ id, quantity }) => ({
      item_id: id, quantity: quantity ?? 1,
    }))
    if (!items.length || items.some(({ item_id, quantity }) =>
      typeof item_id !== "string" || !/^(?:[1-9]\d{0,7}|tier[012]|[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})$/i.test(item_id) ||
      !Number.isInteger(quantity) || quantity < 1 || quantity > 9999)) return
    const duration = engagement?.take()
    enqueue(gtag => gtag("event", name, {
      send_to: measurementId, items, ...(duration ? { engagement_time_msec: duration } : {}),
    }))
  } catch {
    // Analytics must never interrupt ordering, including with blocked storage.
  }
}

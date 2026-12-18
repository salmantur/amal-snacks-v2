import { measurementId, origins } from "@/lib/store-analytics"
import { payload } from "@/lib/analytics-payload"

export async function POST(request: Request) {
  const secret = process.env.GA4_API_SECRET
  const origin = request.headers.get("origin")
  if (!secret || process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_GA4_ENABLED !== "true" ||
      process.env.NEXT_PUBLIC_AMAL_ENV === "staging" ||
      (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") ||
      !origin || !origins.includes(origin) || request.headers.get("host") !== new URL(origin).host ||
      request.headers.get("content-type") !== "application/json" ||
      Number(request.headers.get("content-length")) > 24000) return new Response(null, { status: 403 })

  const body = payload(await request.json().catch(() => null))
  if (!body) return new Response(null, { status: 400 })
  const url = new URL("https://www.google-analytics.com/mp/collect")
  url.searchParams.set("measurement_id", measurementId)
  url.searchParams.set("api_secret", secret)
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(3000), redirect: "error",
  }).catch(() => null)
  return new Response(null, { status: response?.ok ? 204 : 502 })
}

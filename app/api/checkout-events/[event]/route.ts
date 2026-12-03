import { checkoutEvents } from "@/lib/checkout-metrics"

export async function POST(request: Request, { params }: { params: Promise<{ event: string }> }) {
  const { event } = await params
  if (!checkoutEvents.some((allowed) => allowed === event)) return new Response(null, { status: 404 })
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 })
  console.info("[checkout-event]", event)
  return new Response(null, { status: 204 })
}

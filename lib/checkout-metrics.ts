export const checkoutEvents = ["review_opened", "validation_failed", "whatsapp_manual_clicked"] as const
type CheckoutEvent = typeof checkoutEvents[number]

export function recordCheckoutEvent(event: CheckoutEvent) {
  void fetch(`/api/checkout-events/${event}`, {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
  }).catch(() => {})
}

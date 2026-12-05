"use client"

import { CheckoutFlowExpress } from "@/components/checkout-flow-express"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

export function CheckoutFlowAsos(props: DeliveryFlowEditorialProps) {
  return <CheckoutFlowExpress {...props} design="asos" />
}

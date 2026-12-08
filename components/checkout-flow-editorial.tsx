"use client"

import { useCallback, useState, type RefObject } from "react"
import { useSearchParams } from "next/navigation"
import type { CartItem, DeliveryInfo } from "@/components/cart-provider"
import type { DeliveryArea } from "@/hooks/use-delivery-areas"
import type { DeliveryDaySlots } from "@/lib/checkout-schedule"
import type { ServiceWindow } from "@/lib/order-schedule-config"
import { useStorefrontDesign } from "@/hooks/use-storefront-design"
import { APPLE_VARIATION_TABS, isAppleVariationId, usePreviewDesign } from "@/lib/preview-design"
import { CheckoutFlowExpress } from "@/components/checkout-flow-express"
import {
  CheckoutFlowCompact,
  CheckoutFlowHero2,
  CheckoutFlowStepped,
  type CheckoutVariationId,
} from "@/components/checkout-flow-variations"

type FlowStep = 2 | 3

export interface CheckoutFieldFocusRequest {
  field: string
}

export interface DeliveryFlowEditorialProps {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void

  deliveryInfo: DeliveryInfo
  onNameChange: (v: string) => void
  onPhoneChange: (v: string) => void
  nameError?: string
  phoneError?: string
  fieldFocusRequest?: CheckoutFieldFocusRequest | null

  deliveryAreas: DeliveryArea[]
  loadingDeliveryAreas: boolean
  selectedArea: DeliveryArea | undefined
  onPickArea: (name: string) => void
  areaError?: string

  scheduledTime: string | null
  scheduleDays: DeliveryDaySlots[]
  loadingSchedule: boolean
  onScheduleChange: (value: string | null) => void
  minimumLeadTimeMinutes: number
  closedDates: string[]
  windows?: ServiceWindow[]
  schedulePickerOpenSignal: number
  onOpenSchedulePicker: () => void
  deliveryAccuracyText: string
  scheduleError?: string

  areaSectionRef?: RefObject<HTMLDivElement | null>
  scheduleSectionRef?: RefObject<HTMLDivElement | null>
  detailsSectionRef?: RefObject<HTMLDivElement | null>

  step: FlowStep
  onGoToReview: () => void
  onGoToDetails: () => void
  missingCheckoutSteps: string[]
  actionFeedback: string | null

  items: CartItem[]
  totalPrice: number
  deliveryFee: number
  totalDiscount: number
  grandTotal: number
  isFinalTotalReady: boolean

  couponInput: string
  hasAvailableDiscountCodes?: boolean
  onCouponInputChange: (v: string) => void
  onApplyCoupon: () => void
  onClearCoupon: () => void
  appliedCouponCode: string | null
  couponStatus: string | null
  couponStatusTone: "success" | "error" | "info" | null

  onConfirmOrder: () => void
  isSubmitting: boolean
  checkoutButtonLabel: string
  manualWhatsAppUrl: string | null
  checkoutIssue: { tone: "warning" | "error"; message: string; unavailableItemIds?: string[] } | null
  onDismissCheckoutIssue: () => void
  onRemoveUnavailable?: () => void
}

export function DeliveryFlowEditorial(props: DeliveryFlowEditorialProps) {
  const { design } = usePreviewDesign()
  const { checkoutDesign } = useStorefrontDesign()
  const searchParams = useSearchParams()
  const paramVariant = searchParams.get("variant")
  const showSwitcher = searchParams.get("preview") === "1" || isAppleVariationId(paramVariant)
  const [override, setOverride] = useState<CheckoutVariationId | null>(null)
  const variation: CheckoutVariationId =
    override ?? (isAppleVariationId(paramVariant) ? paramVariant : checkoutDesign)

  const selectVariation = useCallback((next: CheckoutVariationId) => {
    setOverride(next)
    try {
      const url = new URL(window.location.href)
      url.searchParams.set("variant", next)
      window.history.replaceState(null, "", url)
    } catch {
      // ignore
    }
  }, [])

  const shellBg = "bg-[#F5F5F7]"

  return (
    <div className={`flex h-dvh flex-col overflow-hidden ${shellBg}`}>
      {showSwitcher ? (
        <div
          dir="rtl"
          className="relative z-50 flex h-10 flex-shrink-0 items-center gap-2 overflow-x-auto px-3 text-[11.5px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{
            background: "#1D1D1F",
            color: "#FFFFFF",
            borderBottom: "1px solid rgba(255,255,255,0.12)",
          }}
        >
          <span className="flex-shrink-0 font-bold text-white/85">Checkout</span>
          <div className="inline-flex flex-shrink-0 rounded-full bg-white/10 p-0.5">
            {APPLE_VARIATION_TABS.map((tab) => {
              const active = variation === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectVariation(tab.id)}
                  aria-pressed={active}
                  className="whitespace-nowrap rounded-full border-none px-2.5 py-1 text-[11.5px] font-semibold outline-none transition-colors focus:outline-none focus-visible:outline-none [-webkit-tap-highlight-color:transparent]"
                  style={
                    active
                      ? { background: "#FFFFFF", color: "#111111" }
                      : { background: "transparent", color: "rgba(255,255,255,0.78)" }
                  }
                >
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {variation === "hero-bar" ? (
        <CheckoutFlowHero2 {...props} />
      ) : variation === "hero-full" || variation === "hero-full-bar" ? (
        <CheckoutFlowCompact {...props} />
      ) : variation === "atelier" ? (
        <CheckoutFlowCompact {...props} summaryAtBottom />
      ) : variation === "story" ? (
        <CheckoutFlowStepped {...props} />
      ) : (
        <CheckoutFlowExpress {...props} design={design} />
      )}
    </div>
  )
}

"use client"

import type { RefObject } from "react"
import type { CartItem, DeliveryInfo } from "@/components/cart-provider"
import type { DeliveryArea } from "@/hooks/use-delivery-areas"
import type { DeliveryDaySlots } from "@/lib/checkout-schedule"
import type { ServiceWindow } from "@/lib/order-schedule-config"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"
import { CheckoutFlowExpress } from "@/components/checkout-flow-express"

type FlowStep = 2 | 3

export interface DeliveryFlowEditorialProps {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void

  deliveryInfo: DeliveryInfo
  onNameChange: (v: string) => void
  onPhoneChange: (v: string) => void
  nameError?: string
  phoneError?: string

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
  checkoutIssue: { tone: "warning" | "error"; message: string } | null
  onDismissCheckoutIssue: () => void
}

export function DeliveryFlowEditorial(props: DeliveryFlowEditorialProps) {
  const { design, setDesign, bannerHidden, hideBanner } = usePreviewDesign()

  const shellBg =
    design === "easy" || design === "express"
      ? "bg-[#FAF8F5]"
      : design === "apple"
        ? "bg-[#F5F5F7]"
        : "bg-white"

  return (
    <div className={`flex h-dvh flex-col overflow-hidden ${shellBg}`}>
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />
      <CheckoutFlowExpress {...props} design={design} />
    </div>
  )
}

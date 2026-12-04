"use client"

import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useEffect, useState, type RefObject } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, Check, ChevronLeft, MapPin, ShoppingBag, Sparkles, Tag, Truck } from "lucide-react"
import type { CartItem, DeliveryInfo } from "@/components/cart-provider"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { DeliveryArea } from "@/hooks/use-delivery-areas"
import type { DeliveryDaySlots } from "@/lib/checkout-schedule"
import type { ServiceWindow } from "@/lib/order-schedule-config"

// Apple × ASOS Checkout Tokens (WCAG AA compliant)
const APPLE_CANVAS = "#FFFFFF"
const APPLE_SURFACE = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_BORDER = "#D2D2D7"
const AMAL_ACCENT = "#B84B2B"
const AMAL_ACCENT_TINT = "#FDF4F1"
const AMAL_GREEN = "#1E6B45"
const AMAL_GREEN_TINT = "#ECF6F0"
const AMAL_GREEN_BORDER = "#CBE6D6"

type ScreenPhase = "fulfillment" | "flow"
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

function StepHeader({ step, onBack }: { step: 1 | 2 | 3; onBack?: () => void }) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-between gap-3 border-b px-5 pb-3 pt-[max(1rem,env(safe-area-inset-top))]"
      style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_CANVAS }}
    >
      <div className="flex items-center gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent p-0 transition-colors active:bg-black/5"
          >
            <span className="text-[18px] font-bold leading-none" style={{ color: APPLE_INK }}>
              →
            </span>
          </button>
        ) : null}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {([1, 2, 3] as const).map((idx) => (
            <span
              key={idx}
              className="h-1.5 rounded-full transition-all"
              style={{
                width: idx === step ? 22 : 8,
                background: idx <= step ? APPLE_INK : APPLE_BORDER_SOFT,
              }}
            />
          ))}
        </div>
      </div>

      <span className="whitespace-nowrap text-[12px] font-bold tabular-nums" style={{ color: APPLE_MUTED }}>
        خطوة {step} من 3
      </span>
    </div>
  )
}

function FulfillmentScreen({
  isPickup,
  onSelectFulfillment,
}: {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void
}) {
  const isDel = !isPickup

  const renderRadioMark = (active: boolean) => (
    <span
      className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full transition-colors"
      style={
        active
          ? { background: AMAL_ACCENT, color: "#FFFFFF" }
          : { background: APPLE_CANVAS, border: `1.5px solid ${APPLE_BORDER}`, color: "transparent" }
      }
    >
      <Check className="h-3.5 w-3.5" strokeWidth={3} />
    </span>
  )

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: APPLE_CANVAS }}>
      <StepHeader step={1} />
      <div className="flex-shrink-0 px-5 pb-2 pt-4 text-start">
        <span className="mb-1 block text-[12px] font-bold" style={{ color: AMAL_ACCENT }}>
          إتمام الطلب
        </span>
        <h1 className="font-serif-text m-0 text-[28px] font-black leading-[1.15]" style={{ color: APPLE_INK }}>
          كيف تحب تستلم طلبك؟
        </h1>
      </div>

      {/* Apple "Choose your model" stacked light cards */}
      <div
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5 py-4"
        role="radiogroup"
        aria-label="طريقة الاستلام"
      >
        <div
          role="radio"
          aria-checked={isDel}
          tabIndex={0}
          onClick={() => onSelectFulfillment("delivery")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onSelectFulfillment("delivery")
            }
          }}
          className="cursor-pointer rounded-[16px] p-5 transition-all active:scale-[0.99]"
          style={{
            background: isDel ? AMAL_ACCENT_TINT : APPLE_CANVAS,
            border: isDel ? `2px solid ${AMAL_ACCENT}` : `1.5px solid ${APPLE_BORDER}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <span
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[12px]"
                style={{ background: isDel ? APPLE_CANVAS : APPLE_SURFACE, color: isDel ? AMAL_ACCENT : APPLE_INK }}
              >
                <Truck className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="font-serif-text m-0 text-[18px] font-black" style={{ color: APPLE_INK }}>
                  توصيل للمنزل
                </h2>
                <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: APPLE_MUTED }}>
                  توصيل مباشر للدمام والخبر والظهران حسب الموعد المختار
                </p>
              </div>
            </div>
            {renderRadioMark(isDel)}
          </div>
        </div>

        <div
          role="radio"
          aria-checked={isPickup}
          tabIndex={0}
          onClick={() => onSelectFulfillment("pickup")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onSelectFulfillment("pickup")
            }
          }}
          className="cursor-pointer rounded-[16px] p-5 transition-all active:scale-[0.99]"
          style={{
            background: isPickup ? AMAL_ACCENT_TINT : APPLE_CANVAS,
            border: isPickup ? `2px solid ${AMAL_ACCENT}` : `1.5px solid ${APPLE_BORDER}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <span
                className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-[12px]"
                style={{ background: isPickup ? APPLE_CANVAS : APPLE_SURFACE, color: isPickup ? AMAL_ACCENT : APPLE_INK }}
              >
                <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-serif-text m-0 text-[18px] font-black" style={{ color: APPLE_INK }}>
                    استلام من المحل
                  </h2>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                    style={{ background: AMAL_GREEN_TINT, color: AMAL_GREEN }}
                  >
                    مجاني
                  </span>
                </div>
                <p className="mt-1 text-[13px] leading-[1.55]" style={{ color: APPLE_MUTED }}>
                  وفر رسوم التوصيل واستلم طلبك جاهزًا في الموعد المحدد
                </p>
              </div>
            </div>
            {renderRadioMark(isPickup)}
          </div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-3"
        style={{
          borderColor: APPLE_BORDER_SOFT,
          background: APPLE_CANVAS,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <button
          type="button"
          onClick={() => onSelectFulfillment(isPickup ? "pickup" : "delivery")}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15px] font-extrabold text-white transition-transform active:scale-[0.98]"
          style={{ background: AMAL_ACCENT }}
        >
          الاستمرار <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function DetailsScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
  const {
    deliveryInfo,
    onNameChange,
    onPhoneChange,
    nameError,
    phoneError,
    isPickup,
    deliveryAreas,
    loadingDeliveryAreas,
    selectedArea,
    deliveryFee,
    onSelectFulfillment,
    onPickArea,
    areaError,
    scheduledTime,
    scheduleDays,
    loadingSchedule,
    onScheduleChange,
    onOpenSchedulePicker,
    deliveryAccuracyText,
    scheduleError,
    areaSectionRef,
    scheduleSectionRef,
    detailsSectionRef,
    missingCheckoutSteps,
    onGoToReview,
    onBack,
  } = props

  const [zonePickerOpen, setZonePickerOpen] = useState(false)
  const firstDay = scheduleDays[0]
  // Uses `${dayLabel} ${dateLabel} - ${slot}` so it both contains readable Arabic date
  // (e.g. "3 ديسمبر") AND matches `availableScheduleLabels` for 1-tap selection!
  const earliestSlotLabel = firstDay && firstDay.slots[0]
    ? `${firstDay.dayLabel} ${firstDay.dateLabel} - ${firstDay.slots[0]}`
    : null
  const isEarliestSelected = Boolean(earliestSlotLabel && scheduledTime === earliestSlotLabel)
  const canShowSchedule = isPickup || Boolean(selectedArea)
  const deliveryUnavailable = !loadingDeliveryAreas && deliveryAreas.length === 0

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: APPLE_CANVAS }}>
      <StepHeader step={2} onBack={onBack} />
      <div className="flex-shrink-0 px-5 pb-2 pt-3.5 text-start">
        <h1 className="font-serif-text m-0 text-[26px] font-black leading-[1.15]" style={{ color: APPLE_INK }}>
          أخبرنا بالتفاصيل
        </h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-3">
        {/* 1. Delivery Area Section */}
        {!isPickup ? (
          <div ref={areaSectionRef} className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setZonePickerOpen((v) => !v)}
              aria-expanded={zonePickerOpen}
              disabled={loadingDeliveryAreas || deliveryUnavailable}
              className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3 text-start transition-all disabled:opacity-60"
              style={{
                border: areaError
                  ? `2px solid ${AMAL_ACCENT}`
                  : selectedArea
                    ? `1.5px solid ${APPLE_INK}`
                    : `1.5px solid ${APPLE_BORDER}`,
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[10px]"
                  style={{ background: APPLE_SURFACE, color: selectedArea ? AMAL_ACCENT : APPLE_INK }}
                >
                  <MapPin className="h-5 w-5" strokeWidth={1.8} />
                </span>
                <div>
                  <span className="block text-[11.5px] font-bold" style={{ color: APPLE_MUTED }}>
                    منطقة التوصيل
                  </span>
                  <span className="mt-0.5 block text-[15px] font-extrabold" style={{ color: selectedArea ? APPLE_INK : APPLE_MUTED }}>
                    {selectedArea?.name ?? "اختر منطقة التوصيل"}
                  </span>
                </div>
              </div>
              <ChevronLeft
                className="h-5 w-5 flex-shrink-0 transition-transform duration-200"
                style={{ color: APPLE_MUTED, transform: zonePickerOpen ? "rotate(-90deg)" : "none" }}
              />
            </button>

            {loadingDeliveryAreas ? (
              <p role="status" className="m-0 px-1 text-start text-sm font-medium" style={{ color: APPLE_MUTED }}>
                جاري تحميل مناطق التوصيل…
              </p>
            ) : null}

            {selectedArea ? (
              <p
                role="status"
                className="m-0 flex items-center justify-between gap-2 rounded-[12px] px-4 py-2.5 text-[13.5px] font-bold"
                style={{ background: APPLE_SURFACE, color: APPLE_INK }}
              >
                <span>رسوم التوصيل</span>
                <PriceWithRiyalLogo value={deliveryFee} className="font-black" />
              </p>
            ) : null}

            {deliveryUnavailable ? (
              <div
                className="rounded-[14px] p-4 text-start text-sm"
                style={{ background: APPLE_SURFACE, color: APPLE_INK }}
              >
                <p className="m-0 font-bold">التوصيل غير متاح حاليًا</p>
                {!loadingSchedule && earliestSlotLabel ? (
                  <button
                    type="button"
                    onClick={() => onSelectFulfillment("pickup")}
                    className="mt-2 inline-flex min-h-11 items-center rounded-[10px] border-none px-4 text-sm font-extrabold text-white"
                    style={{ background: APPLE_INK }}
                  >
                    الاستلام من المحل
                  </button>
                ) : null}
              </div>
            ) : null}

            {areaError ? (
              <p className="m-0 px-1 text-start text-[12px] font-bold" style={{ color: AMAL_ACCENT }}>
                {areaError}
              </p>
            ) : null}

            {zonePickerOpen ? (
              <div
                className="max-h-[224px] overflow-y-auto rounded-[14px] bg-white"
                style={{ border: `1.5px solid ${APPLE_BORDER}` }}
              >
                {deliveryAreas.length === 0 ? (
                  <p className="m-0 px-4 py-4 text-start text-[13px]" style={{ color: APPLE_MUTED }}>
                    لا توجد مناطق متاحة حاليًا
                  </p>
                ) : (
                  deliveryAreas.map((area) => {
                    const isPicked = selectedArea?.id === area.id
                    return (
                      <button
                        key={area.id}
                        type="button"
                        onClick={() => {
                          onPickArea(area.name)
                          setZonePickerOpen(false)
                        }}
                        className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-start transition-colors"
                        style={{
                          borderBottom: `1px solid ${APPLE_BORDER_SOFT}`,
                          background: isPicked ? AMAL_ACCENT_TINT : APPLE_CANVAS,
                        }}
                      >
                        <span className="text-[14.5px] font-bold" style={{ color: APPLE_INK }}>
                          {area.name}
                        </span>
                        <span className="text-[13.5px] font-extrabold" style={{ color: AMAL_ACCENT }}>
                          <PriceWithRiyalLogo value={area.price} />
                        </span>
                      </button>
                    )
                  })
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 2. Schedule Section + 1-Tap Nearest-Slot Chip */}
        <div ref={scheduleSectionRef} className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenSchedulePicker}
            disabled={loadingSchedule || !earliestSlotLabel}
            className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-[14px] bg-white px-4 py-3 text-start transition-all disabled:opacity-60"
            style={{
              border: scheduleError
                ? `2px solid ${AMAL_ACCENT}`
                : scheduledTime
                  ? `1.5px solid ${APPLE_INK}`
                  : `1.5px solid ${APPLE_BORDER}`,
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[10px]"
                style={{ background: APPLE_SURFACE, color: scheduledTime ? AMAL_ACCENT : APPLE_INK }}
              >
                <CalendarDays className="h-5 w-5" strokeWidth={1.8} />
              </span>
              <div>
                <span className="block text-[11.5px] font-bold" style={{ color: APPLE_MUTED }}>
                  {isPickup ? "موعد الاستلام" : "موعد التوصيل"}
                </span>
                <span className="mt-0.5 block text-[15px] font-extrabold" style={{ color: scheduledTime ? APPLE_INK : APPLE_MUTED }}>
                  {scheduledTime || "اختر الموعد المناسب"}
                </span>
              </div>
            </div>
            <ChevronLeft className="h-5 w-5 flex-shrink-0" style={{ color: APPLE_MUTED }} />
          </button>

          {canShowSchedule ? (
            loadingSchedule ? (
              <p role="status" className="m-0 px-1 text-start text-sm font-semibold" style={{ color: APPLE_MUTED }}>
                جاري التحقق من المواعيد…
              </p>
            ) : earliestSlotLabel ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2.5 rounded-[12px] px-3.5 py-2.5"
                style={{
                  background: AMAL_GREEN_TINT,
                  border: `1px solid ${AMAL_GREEN_BORDER}`,
                }}
              >
                <div className="flex min-w-0 items-center gap-2 text-start">
                  <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: AMAL_GREEN }} aria-hidden="true" />
                  <span className="text-[12.5px] font-bold leading-snug" style={{ color: AMAL_GREEN }}>
                    {isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: {earliestSlotLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onScheduleChange(earliestSlotLabel)}
                  className="flex min-h-9 flex-shrink-0 items-center justify-center rounded-full border-none px-3 text-[12px] font-extrabold text-white transition-transform active:scale-95"
                  style={{ background: isEarliestSelected ? APPLE_INK : AMAL_GREEN }}
                >
                  {isEarliestSelected ? "تم ✓" : "اختر"}
                </button>
              </div>
            ) : (
              <p role="status" className="m-0 px-1 text-start text-sm font-semibold" style={{ color: AMAL_ACCENT }}>
                لا توجد مواعيد متاحة حاليًا
              </p>
            )
          ) : null}

          {scheduleError ? (
            <p className="m-0 px-1 text-start text-[12px] font-bold" style={{ color: AMAL_ACCENT }}>
              {scheduleError}
            </p>
          ) : null}

          {canShowSchedule && !loadingSchedule && earliestSlotLabel ? (
            <p className="m-0 px-1 text-start text-[12px]" style={{ color: APPLE_MUTED }}>
              {deliveryAccuracyText}
            </p>
          ) : null}
        </div>

        {/* 3. Clean Light Apple Contact Card (ZERO dark inputs, 16px text-base, visible labels) */}
        <div
          ref={detailsSectionRef}
          className="flex flex-col gap-3.5 rounded-[18px] p-4"
          style={{ background: APPLE_SURFACE, border: `1px solid ${APPLE_BORDER_SOFT}` }}
        >
          <span className="text-start text-[12px] font-extrabold" style={{ color: APPLE_MUTED }}>
            بيانات التواصل
          </span>

          <div>
            <label
              htmlFor="checkout-name"
              className="mb-1.5 block text-start text-[13px] font-bold"
              style={{ color: APPLE_INK }}
            >
              الاسم الكامل
            </label>
            <input
              id="checkout-name"
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "checkout-name-error" : undefined}
              value={deliveryInfo.name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="مثال: سارة العتيبي"
              className="h-12 w-full rounded-[12px] bg-white px-3.5 text-start text-base font-medium outline-none transition-colors focus:ring-2 focus:ring-[#1D1D1F]/15"
              style={{
                color: APPLE_INK,
                border: `1.5px solid ${nameError ? AMAL_ACCENT : APPLE_BORDER}`,
              }}
            />
            {nameError ? (
              <p id="checkout-name-error" className="m-0 mt-1.5 text-start text-[12px] font-bold" style={{ color: AMAL_ACCENT }}>
                {nameError}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="checkout-phone"
              className="mb-1.5 block text-start text-[13px] font-bold"
              style={{ color: APPLE_INK }}
            >
              رقم الجوال
            </label>
            <input
              id="checkout-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? "checkout-phone-error" : undefined}
              value={deliveryInfo.phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="05X XXX XXXX"
              dir="ltr"
              className="h-12 w-full rounded-[12px] bg-white px-3.5 text-start text-base font-medium tabular-nums outline-none transition-colors focus:ring-2 focus:ring-[#1D1D1F]/15"
              style={{
                color: APPLE_INK,
                border: `1.5px solid ${phoneError ? AMAL_ACCENT : APPLE_BORDER}`,
              }}
            />
            {phoneError ? (
              <p id="checkout-phone-error" className="m-0 mt-1.5 text-start text-[12px] font-bold" style={{ color: AMAL_ACCENT }}>
                {phoneError}
              </p>
            ) : null}
          </div>
        </div>

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-[12px]" style={{ color: APPLE_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-3"
        style={{
          borderColor: APPLE_BORDER_SOFT,
          background: APPLE_CANVAS,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <button
          type="button"
          onClick={onGoToReview}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15px] font-extrabold text-white transition-transform active:scale-[0.98]"
          style={{ background: AMAL_ACCENT }}
        >
          مراجعة الطلب <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

/**
 * Exact Apple Bag Receipt Ledger (inspired by Apple's Bag / Checkout summary screenshot):
 * Crisp white card, RTL-aligned item lines (Arabic name & options on start/right,
 * tabular price on end/left), hairline dividers, Subtotal / Delivery / Discount / Bold Total.
 */
function OrderSummary({
  isPickup,
  items,
  totalPrice,
  deliveryFee,
  totalDiscount,
  grandTotal,
  isFinalTotalReady,
}: DeliveryFlowEditorialProps) {
  return (
    <div
      className="flex flex-col gap-3 rounded-[18px] bg-white p-5"
      style={{ border: `1.5px solid ${APPLE_BORDER_SOFT}` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-extrabold" style={{ color: APPLE_INK }}>
          ملخص الطلب
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-[11.5px] font-bold tabular-nums"
          style={{ background: APPLE_SURFACE, color: APPLE_MUTED }}
        >
          {items.length} أصناف
        </span>
      </div>

      <div className="flex flex-col gap-3 pt-1">
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-start">
                <p className="m-0 text-[14px] font-bold" style={{ color: APPLE_INK }}>
                  {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                </p>
                {selections ? (
                  <p className="mb-0 mt-1 text-[12px] leading-relaxed" style={{ color: APPLE_MUTED }}>
                    {selections}
                  </p>
                ) : null}
              </div>
              <span className="shrink-0 text-[14px] font-bold" style={{ color: APPLE_INK }}>
                <PriceWithRiyalLogo value={item.price * item.quantity} />
              </span>
            </div>
          )
        })}
      </div>

      <div className="my-1 h-px" style={{ background: APPLE_BORDER_SOFT }} />

      <div className="flex flex-col gap-2 text-[13.5px]">
        <div className="flex items-center justify-between">
          <span style={{ color: APPLE_MUTED }}>المجموع الفرعي</span>
          <span className="font-bold" style={{ color: APPLE_INK }}>
            <PriceWithRiyalLogo value={totalPrice} />
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span style={{ color: APPLE_MUTED }}>رسوم التوصيل</span>
          {isPickup ? (
            <span className="font-bold" style={{ color: AMAL_GREEN }}>
              مجاني
            </span>
          ) : deliveryFee > 0 ? (
            <span className="font-bold" style={{ color: APPLE_INK }}>
              <PriceWithRiyalLogo value={deliveryFee} />
            </span>
          ) : (
            <span style={{ color: APPLE_MUTED }}>حسب المنطقة</span>
          )}
        </div>

        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: APPLE_MUTED }}>الخصم</span>
            <span className="font-bold" style={{ color: AMAL_GREEN }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-1 h-px" style={{ background: APPLE_BORDER_SOFT }} />

      <div className="flex items-center justify-between">
        <span className="text-[15.5px] font-black" style={{ color: APPLE_INK }}>
          {isFinalTotalReady ? "الإجمالي" : "المجموع قبل التوصيل"}
        </span>
        <span className="font-serif-text text-[21px] font-black" style={{ color: APPLE_INK }}>
          {isFinalTotalReady ? <PriceWithRiyalLogo value={grandTotal} /> : <PriceWithRiyalLogo value={totalPrice} />}
        </span>
      </div>
    </div>
  )
}

function ReviewScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
  const {
    isPickup,
    selectedArea,
    deliveryInfo,
    couponInput,
    onCouponInputChange,
    onApplyCoupon,
    onClearCoupon,
    appliedCouponCode,
    couponStatus,
    couponStatusTone,
    onConfirmOrder,
    isSubmitting,
    checkoutButtonLabel,
    manualWhatsAppUrl,
    checkoutIssue,
    onDismissCheckoutIssue,
    missingCheckoutSteps,
    onBack,
  } = props

  const methodSummary = isPickup
    ? "استلام من المحل"
    : selectedArea?.name
      ? `توصيل إلى ${selectedArea.name}`
      : "توصيل للمنزل"
  const scheduleSummary = deliveryInfo.scheduledTime || "لم يُحدَّد موعد بعد"

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: APPLE_CANVAS }}>
      <StepHeader step={3} onBack={onBack} />
      <div className="flex-shrink-0 px-5 pb-2 pt-3.5 text-start">
        <h1 className="font-serif-text m-0 text-[26px] font-black leading-[1.15]" style={{ color: APPLE_INK }}>
          راجع طلبك قبل التأكيد
        </h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-3">
        {/* Compact Apple Fulfillment & Contact Summary Card */}
        <div
          className="flex flex-col gap-2.5 rounded-[18px] p-4 text-start"
          style={{ background: APPLE_SURFACE, border: `1px solid ${APPLE_BORDER_SOFT}` }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[10px] bg-white"
                style={{ color: AMAL_ACCENT }}
              >
                {isPickup ? <ShoppingBag className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
              </span>
              <span className="text-[15px] font-extrabold" style={{ color: APPLE_INK }}>
                {methodSummary}
              </span>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="min-h-9 rounded-full border-none bg-white px-3 text-[12px] font-bold"
              style={{ color: AMAL_ACCENT }}
            >
              تعديل
            </button>
          </div>

          <div className="h-px" style={{ background: APPLE_BORDER_SOFT }} />

          <div className="flex flex-col gap-1 text-[13px]" style={{ color: APPLE_MUTED }}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-bold" style={{ color: APPLE_INK }}>
                {deliveryInfo.name || "بدون اسم"}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="tabular-nums font-semibold" style={{ color: APPLE_INK }}>
                {deliveryInfo.phone || "بدون رقم"}
              </span>
            </div>
            <span style={{ color: deliveryInfo.scheduledTime ? APPLE_MUTED : AMAL_ACCENT }}>
              {scheduleSummary}
            </span>
          </div>
        </div>

        {/* Receipt Ledger on Mobile */}
        <div className="md:hidden">
          <OrderSummary {...props} />
        </div>

        {/* Apple-Clean Coupon Card */}
        <div
          className="flex flex-col gap-2.5 rounded-[18px] bg-white p-4"
          style={{ border: `1.5px solid ${APPLE_BORDER_SOFT}` }}
        >
          <div className="flex items-center gap-2 text-start">
            <Tag className="h-4 w-4" style={{ color: APPLE_MUTED }} aria-hidden="true" />
            <span className="text-[13px] font-extrabold" style={{ color: APPLE_INK }}>
              كود الخصم
            </span>
          </div>

          {appliedCouponCode ? (
            <div
              className="flex items-center justify-between rounded-[12px] px-4 py-2"
              style={{ background: AMAL_GREEN_TINT, border: `1px solid ${AMAL_GREEN_BORDER}` }}
            >
              <span dir="ltr" className="text-[13.5px] font-extrabold tabular-nums" style={{ color: AMAL_GREEN }}>
                {appliedCouponCode} ✓
              </span>
              <button
                type="button"
                onClick={onClearCoupon}
                className="flex min-h-11 items-center border-none bg-transparent px-2 text-[12.5px] font-bold underline"
                style={{ color: AMAL_GREEN }}
              >
                إزالة
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => onCouponInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    onApplyCoupon()
                  }
                }}
                placeholder="أدخل كود الخصم"
                aria-label="كود الخصم"
                dir="ltr"
                className="h-11 min-w-0 flex-1 rounded-[12px] px-3.5 text-start text-base font-semibold uppercase tabular-nums outline-none focus:ring-2 focus:ring-[#1D1D1F]/15"
                style={{
                  background: APPLE_SURFACE,
                  color: APPLE_INK,
                  border: `1px solid ${APPLE_BORDER_SOFT}`,
                }}
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className="flex h-11 flex-shrink-0 items-center justify-center rounded-[12px] border-none px-4 text-[13px] font-extrabold text-white transition-transform active:scale-95"
                style={{ background: APPLE_INK }}
              >
                تطبيق
              </button>
            </div>
          )}

          {couponStatus ? (
            <p
              className="m-0 text-start text-[12px] font-bold"
              style={{
                color:
                  couponStatusTone === "success"
                    ? AMAL_GREEN
                    : couponStatusTone === "error"
                      ? AMAL_ACCENT
                      : APPLE_MUTED,
              }}
            >
              {couponStatus}
            </p>
          ) : null}
        </div>

        {checkoutIssue ? (
          <div
            className="rounded-[14px] px-4 py-3 text-start"
            style={{
              background: checkoutIssue.tone === "error" ? AMAL_ACCENT_TINT : "#FFF8EB",
              border: `1px solid ${checkoutIssue.tone === "error" ? "#F0CFC4" : "#F3DFB4"}`,
              color: checkoutIssue.tone === "error" ? AMAL_ACCENT : "#7A5200",
            }}
          >
            <p className="m-0 text-[13px] font-bold leading-relaxed">{checkoutIssue.message}</p>
            <button
              type="button"
              onClick={onDismissCheckoutIssue}
              className="mt-1.5 min-h-9 border-none bg-transparent p-0 text-[12px] font-bold underline"
            >
              إخفاء التنبيه
            </button>
          </div>
        ) : null}

        {manualWhatsAppUrl ? (
          <a
            href={manualWhatsAppUrl}
            onClick={() => recordCheckoutEvent("whatsapp_manual_clicked")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 items-center justify-center rounded-[12px] px-4 py-3 text-[13.5px] font-extrabold no-underline"
            style={{ background: AMAL_GREEN_TINT, color: AMAL_GREEN, border: `1px solid ${AMAL_GREEN_BORDER}` }}
          >
            فتح واتساب يدويًا
          </a>
        ) : null}

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-[12px]" style={{ color: APPLE_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      {/* Sticky Confirm CTA Footer */}
      <div
        className="flex-shrink-0 border-t px-5 pt-2.5"
        style={{
          borderColor: APPLE_BORDER_SOFT,
          background: APPLE_CANVAS,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <p id="checkout-whatsapp-instructions" className="mb-2 text-center text-[13px] font-medium" style={{ color: APPLE_MUTED }}>
          اضغط «إرسال» داخل واتساب لإتمام الطلب.
        </p>
        <button
          type="button"
          onClick={onConfirmOrder}
          aria-describedby="checkout-whatsapp-instructions"
          disabled={isSubmitting}
          className="flex h-[54px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15.5px] font-extrabold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
          style={{ background: AMAL_ACCENT }}
        >
          {checkoutButtonLabel} <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

export function DeliveryFlowEditorial(props: DeliveryFlowEditorialProps) {
  const [phase, setPhase] = useState<ScreenPhase>("fulfillment")
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const handleSelectFulfillment = (method: "delivery" | "pickup") => {
    props.onSelectFulfillment(method)
    setPhase("flow")
  }

  useEffect(() => {
    if (phase === "flow" && props.step === 3 && props.missingCheckoutSteps.length > 0) {
      props.onGoToDetails()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, props.step, props.missingCheckoutSteps])

  return (
    <div dir="rtl" className="min-h-dvh" style={{ background: APPLE_CANVAS }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[398px] rounded-[14px] px-4 py-3 text-center text-[13px] font-bold text-white shadow-lg motion-safe:animate-fade-in"
          style={{ background: APPLE_INK, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <div className="mx-auto max-w-[460px] md:grid md:max-w-4xl md:grid-cols-[3fr_2fr] md:gap-8 md:px-6">
        <div className="relative h-dvh min-w-0 overflow-hidden">
          {phase === "fulfillment" ? (
            <FulfillmentScreen isPickup={props.isPickup} onSelectFulfillment={handleSelectFulfillment} />
          ) : props.step === 2 ? (
            <DetailsScreen {...props} onBack={() => setPhase("fulfillment")} />
          ) : (
            <ReviewScreen {...props} onBack={props.onGoToDetails} />
          )}
        </div>

        <aside aria-label="ملخص الطلب" className="hidden md:block md:max-h-dvh md:overflow-auto md:pt-16">
          <OrderSummary {...props} />
        </aside>
      </div>

      {/* Portaled TimePicker with required={true} so ASAP (null) never bypasses checkout validation */}
      {mounted
        ? createPortal(
            <div style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
              <TimePicker
                value={props.scheduledTime}
                onChange={props.onScheduleChange}
                minMinutes={props.minimumLeadTimeMinutes}
                required={true}
                closedDates={props.closedDates}
                scheduleDays={props.scheduleDays}
                windows={props.windows}
                openSignal={props.schedulePickerOpenSignal}
                hideTrigger
              />
            </div>,
            document.body
          )
        : null}
    </div>
  )
}

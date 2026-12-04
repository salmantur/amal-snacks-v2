"use client"

import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { ChevronDown } from "lucide-react"
import type { CartItem, DeliveryInfo } from "@/components/cart-provider"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { DeliveryArea } from "@/hooks/use-delivery-areas"
import type { DeliveryDaySlots } from "@/lib/checkout-schedule"
import type { ServiceWindow } from "@/lib/order-schedule-config"

const DF_ACCENT = "oklch(62% 0.19 8)"
const DF_INK = "oklch(16% 0.01 280)"
const DF_SURFACE = "oklch(99% 0.002 75)"
const DF_DOT_INACTIVE = "oklch(88% 0.01 270)"
const DF_STEP_LABEL = "oklch(60% 0.01 270)"
const DF_BLOCK_INACTIVE_BG = "oklch(96% 0.01 75)"
const DF_BORDER = "oklch(90% 0.01 270)"
const DF_DIVIDER = "oklch(92% 0.008 270)"
const DF_DARK_LABEL = "oklch(70% 0.02 60)"
const DF_DARK_INPUT_BORDER = "oklch(35% 0.01 280)"

type ScreenPhase = "fulfillment" | "flow"
type FlowStep = 2 | 3
const CHECKOUT_FIELD_IDS = {
  area: "checkout-area",
  scheduledTime: "checkout-schedule",
  name: "checkout-name",
  phone: "checkout-phone",
}

export interface CheckoutFieldFocusRequest {
  field: keyof typeof CHECKOUT_FIELD_IDS
}

export interface DeliveryFlowEditorialProps {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void

  deliveryInfo: DeliveryInfo
  onNameChange: (v: string) => void
  onPhoneChange: (v: string) => void
  nameError?: string
  phoneError?: string
  fieldFocusRequest: CheckoutFieldFocusRequest | null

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
  onRemoveUnavailable?: () => void
  manualWhatsAppUrl: string | null
  checkoutIssue: { tone: "warning" | "error"; message: string } | null
  onDismissCheckoutIssue: () => void
}

function StepDots({ step, onBack }: { step: 1 | 2 | 3; onBack?: () => void }) {
  const dot = (active: boolean) => (
    <span className="h-2 w-2 rounded-full" style={{ background: active ? DF_INK : DF_DOT_INACTIVE }} />
  )
  return (
    <div className="flex flex-shrink-0 items-center gap-2.5 px-6 pb-4.5 pt-[max(1.625rem,env(safe-area-inset-top))]">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="رجوع"
          className="-my-4 -ml-1 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent p-0"
        >
          <span className="text-[17px] font-bold leading-none" style={{ color: DF_INK }}>
            →
          </span>
        </button>
      ) : (
        dot(step === 1)
      )}
      {dot(step === 2)}
      {dot(step === 3)}
      <span className="mr-auto whitespace-nowrap text-[11px] font-bold tracking-[1px]" style={{ color: DF_STEP_LABEL }}>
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
  const blockBase = "cursor-pointer rounded-[20px] p-[22px] transition-colors duration-200"
  const check = (active: boolean) => (
    <span
      className="flex h-[26px] w-[26px] items-center justify-center rounded-full text-[13px] font-black"
      style={
        active
          ? { background: "#fff", color: DF_ACCENT }
          : { background: "transparent", color: "transparent", boxShadow: `inset 0 0 0 1.5px ${DF_DOT_INACTIVE}` }
      }
    >
      ✓
    </span>
  )

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: DF_SURFACE }}>
      <StepDots step={1} />
      <div className="flex-shrink-0 px-6 pb-2">
        <h1 className="font-serif-text m-0 text-right text-[32px] font-black leading-[1.1]" style={{ color: DF_INK }}>
          كيف تحب
          <br />
          تستلم طلبك؟
        </h1>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-6 pb-5 pt-5.5" role="radiogroup" aria-label="طريقة الاستلام">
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
          className={blockBase}
          style={{ background: isDel ? DF_ACCENT : DF_BLOCK_INACTIVE_BG }}
        >
          <div className="flex items-center justify-between">
            <svg width="38" height="32" viewBox="0 0 24 20" fill="none" style={{ color: isDel ? "rgba(255,255,255,0.75)" : "oklch(75% 0.01 270)" }}>
              <path d="M2 4h13v9H2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M15 8h4l3 3v2h-7z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <circle cx="6" cy="16" r="2" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="18" cy="16" r="2" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            {check(isDel)}
          </div>
          <h3 className="font-serif-text my-3.5 mb-1.5 text-right text-[20px] font-black" style={{ color: isDel ? "#fff" : DF_INK }}>
            توصيل للمنزل
          </h3>
          <p className="m-0 text-right text-[12.5px] leading-[1.55]" style={{ color: isDel ? "rgba(255,255,255,0.85)" : "oklch(52% 0.012 270)" }}>
            يصلك الطلب إلى باب منزلك بأسرع وقت
          </p>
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
          className={blockBase}
          style={{ background: isPickup ? DF_ACCENT : DF_BLOCK_INACTIVE_BG }}
        >
          <div className="flex items-center justify-between">
            <svg width="34" height="32" viewBox="0 0 22 20" fill="none" style={{ color: isPickup ? "rgba(255,255,255,0.75)" : "oklch(75% 0.01 270)" }}>
              <path d="M2 8l1.5-6h15L20 8" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M2 8h18v10H2z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M8 8v3a3 3 0 0 0 6 0V8" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            {check(isPickup)}
          </div>
          <h3 className="font-serif-text my-3.5 mb-1.5 text-right text-[20px] font-black" style={{ color: isPickup ? "#fff" : DF_INK }}>
            استلام من المحل
          </h3>
          <p className="m-0 text-right text-[12.5px] leading-[1.55]" style={{ color: isPickup ? "rgba(255,255,255,0.85)" : "oklch(52% 0.012 270)" }}>
            وفر رسوم التوصيل واستلم طلبك بنفسك
          </p>
        </div>
      </div>
      <div className="flex-shrink-0 px-6 pt-2" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
        <button
          type="button"
          onClick={() => onSelectFulfillment(isPickup ? "pickup" : "delivery")}
          className="h-[58px] w-full rounded-2xl border-none text-[15px] font-extrabold text-white"
          style={{ background: DF_ACCENT }}
        >
          الاستمرار ←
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
    fieldFocusRequest,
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
    onOpenSchedulePicker,
    deliveryAccuracyText,
    scheduleError,
    missingCheckoutSteps,
    onGoToReview,
    onBack,
  } = props
  const detailsScrollRef = useRef<HTMLDivElement>(null)
  const [zonePickerOpen, setZonePickerOpen] = useState(false)
  const firstDay = scheduleDays[0]
  const earliestSlot = firstDay ? `${firstDay.date} - ${firstDay.slots[0]}` : null
  const canShowSchedule = isPickup || Boolean(selectedArea)
  const deliveryUnavailable = !loadingDeliveryAreas && deliveryAreas.length === 0

  useEffect(() => {
    const details = detailsScrollRef.current
    if (!details || !fieldFocusRequest) return

    const id = CHECKOUT_FIELD_IDS[fieldFocusRequest.field]
    const control = details.querySelector<HTMLInputElement | HTMLButtonElement>(`#${id}`)
    if (!control) return

    const target = control.disabled ? details.querySelector<HTMLElement>(`#${id}-error`) : control
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: "center", behavior: "instant" })
  }, [fieldFocusRequest])

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: DF_SURFACE }}>
      <StepDots step={2} onBack={onBack} />
      <div className="flex-shrink-0 px-6 pb-5">
        <h1 className="font-serif-text m-0 text-right text-[28px] font-black leading-[1.15]" style={{ color: DF_INK }}>
          أخبرنا بالتفاصيل
        </h1>
      </div>
      <div ref={detailsScrollRef} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-6 pb-5">
        {!isPickup ? (
          <div className="flex flex-col gap-2">
            <button
              id={CHECKOUT_FIELD_IDS.area}
              type="button"
              onClick={() => setZonePickerOpen((v) => !v)}
              aria-expanded={zonePickerOpen}
              aria-describedby={areaError ? "checkout-area-error" : undefined}
              disabled={loadingDeliveryAreas || deliveryUnavailable}
              className="flex w-full items-center justify-between rounded-[18px] bg-transparent px-5 py-4.5"
              style={{ border: `1.5px solid ${areaError ? DF_ACCENT : DF_BORDER}` }}
            >
              <span
                className="inline-block text-[20px] transition-transform duration-200"
                style={{ color: DF_ACCENT, transform: zonePickerOpen ? "rotate(-90deg)" : "none" }}
              >
                ←
              </span>
              <div className="text-right">
                <span className="mb-1 block text-[10.5px] font-extrabold uppercase tracking-[1.5px]" style={{ color: DF_STEP_LABEL }}>
                  منطقة التوصيل
                </span>
                <span className="block text-[15px] font-extrabold" style={{ color: selectedArea ? DF_INK : DF_STEP_LABEL }}>
                  {selectedArea?.name ?? "اختر منطقة التوصيل"}
                </span>
              </div>
            </button>
            {loadingDeliveryAreas ? <p role="status" className="px-1 text-sm">جاري تحميل مناطق التوصيل…</p> : null}
            {selectedArea ? (
              <p role="status" className="m-0 flex items-center justify-between gap-2 rounded-xl px-4 py-2 text-sm font-semibold" style={{ background: DF_BLOCK_INACTIVE_BG, color: DF_INK }}>
                رسوم التوصيل <PriceWithRiyalLogo value={deliveryFee} />
              </p>
            ) : null}
            {deliveryUnavailable ? (
              <div className="px-1 text-sm">
                <p>التوصيل غير متاح حاليًا</p>
                {!loadingSchedule && earliestSlot ? (
                  <button type="button" onClick={() => onSelectFulfillment("pickup")} className="min-h-11 font-bold underline">
                    الاستلام من المحل
                  </button>
                ) : null}
              </div>
            ) : null}
            {areaError ? <p id="checkout-area-error" tabIndex={-1} className="m-0 px-1 text-right text-[11.5px] font-bold" style={{ color: DF_ACCENT }}>{areaError}</p> : null}
            {zonePickerOpen ? (
              <div className="max-h-[220px] overflow-y-auto rounded-[18px]" style={{ border: `1.5px solid ${DF_BORDER}` }}>
                {deliveryAreas.length === 0 ? (
                  <p className="m-0 px-5 py-4 text-right text-[13px]" style={{ color: DF_STEP_LABEL }}>
                    لا توجد مناطق متاحة حاليًا
                  </p>
                ) : (
                  deliveryAreas.map((area) => (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => {
                        onPickArea(area.name)
                        setZonePickerOpen(false)
                      }}
                      className="flex w-full items-center justify-between px-5 py-3.5 text-right"
                      style={{ borderBottom: `1px solid ${DF_DIVIDER}`, background: selectedArea?.id === area.id ? DF_BLOCK_INACTIVE_BG : "transparent" }}
                    >
                      <span className="text-[13px] font-bold" style={{ color: DF_ACCENT }}>
                        <PriceWithRiyalLogo value={area.price} />
                      </span>
                      <span className="text-[14px] font-bold" style={{ color: DF_INK }}>
                        {area.name}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        <details className="group rounded-[18px] md:hidden" style={{ border: `1.5px solid ${DF_BORDER}` }}>
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 rounded-[18px] px-4 py-3 text-sm font-bold [&::-webkit-details-marker]:hidden" style={{ color: DF_INK }}>
            <span aria-live="polite" className="flex flex-1 flex-wrap items-center justify-between gap-x-3">
              {props.isFinalTotalReady ? "الإجمالي" : "المجموع قبل التوصيل"}
              <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
            </span>
            <ChevronDown aria-hidden="true" className="size-4 shrink-0 group-open:rotate-180" />
          </summary>
          <OrderSummary {...props} embedded />
        </details>

        <div className="flex flex-col gap-2">
          <button
            id={CHECKOUT_FIELD_IDS.scheduledTime}
            type="button"
            onClick={onOpenSchedulePicker}
            disabled={loadingSchedule || !earliestSlot}
            aria-describedby={scheduleError ? "checkout-schedule-error" : undefined}
            className="flex w-full items-center justify-between rounded-[18px] bg-transparent px-5 py-4.5"
            style={{ border: `1.5px solid ${scheduleError ? DF_ACCENT : DF_BORDER}` }}
          >
            <span className="text-[20px]" style={{ color: DF_ACCENT }}>
              ←
            </span>
            <div className="text-right">
              <span className="mb-1 block text-[10.5px] font-extrabold uppercase tracking-[1.5px]" style={{ color: DF_STEP_LABEL }}>
                الموعد
              </span>
              <span className="block text-[15px] font-extrabold" style={{ color: scheduledTime ? DF_INK : DF_STEP_LABEL }}>
                {scheduledTime || "لا يوجد وقت محدد بعد"}
              </span>
            </div>
          </button>
          {canShowSchedule ? (
            <p role="status" className="m-0 px-1 text-sm font-semibold" style={{ color: DF_INK }}>
              {loadingSchedule
                ? "جاري التحقق من المواعيد…"
                : earliestSlot
                  ? `${isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: ${earliestSlot}`
                  : "لا توجد مواعيد متاحة حاليًا"}
            </p>
          ) : null}
          {scheduleError ? <p id="checkout-schedule-error" tabIndex={-1} className="m-0 px-1 text-right text-[11.5px] font-bold" style={{ color: DF_ACCENT }}>{scheduleError}</p> : null}
        </div>
        {canShowSchedule && !loadingSchedule && earliestSlot ? (
          <p className="m-0 px-1 text-right text-[11.5px]" style={{ color: DF_STEP_LABEL }}>
            {deliveryAccuracyText}
          </p>
        ) : null}

        <div className="flex flex-col gap-4 rounded-[18px] p-5" style={{ background: DF_INK }}>
          <span className="text-right text-[10.5px] font-extrabold uppercase tracking-[1.5px]" style={{ color: DF_DARK_LABEL }}>
            التواصل
          </span>
          <div>
            <label className="sr-only" htmlFor={CHECKOUT_FIELD_IDS.name}>الاسم الكامل</label>
            <input
              id={CHECKOUT_FIELD_IDS.name}
              type="text"
              autoComplete="name"
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? "checkout-name-error" : undefined}
              value={deliveryInfo.name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="الاسم الكامل"
              className="min-h-11 w-full border-0 bg-transparent px-0 pb-2.5 pt-1 text-right text-base text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:min-h-0 md:text-[15px]"
              style={{ borderBottom: `1.5px solid ${nameError ? DF_ACCENT : DF_DARK_INPUT_BORDER}` }}
            />
            {nameError ? <p id="checkout-name-error" className="m-0 mt-1.5 text-right text-[11.5px] font-bold" style={{ color: DF_ACCENT }}>{nameError}</p> : null}
          </div>
          <div>
            <label className="sr-only" htmlFor={CHECKOUT_FIELD_IDS.phone}>رقم الجوال</label>
            <input
              id={CHECKOUT_FIELD_IDS.phone}
              type="tel"
              autoComplete="tel-national"
              aria-invalid={Boolean(phoneError)}
              aria-describedby={phoneError ? "checkout-phone-error" : undefined}
              value={deliveryInfo.phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="رقم الجوال"
              dir="ltr"
              className="min-h-11 w-full border-0 bg-transparent px-0 pb-2.5 pt-1 text-right text-base text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:min-h-0 md:text-[15px]"
              style={{ borderBottom: `1.5px solid ${phoneError ? DF_ACCENT : DF_DARK_INPUT_BORDER}` }}
            />
            {phoneError ? <p id="checkout-phone-error" className="m-0 mt-1.5 text-right text-[11.5px] font-bold" style={{ color: DF_ACCENT }}>{phoneError}</p> : null}
          </div>
        </div>

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-right text-[11.5px]" style={{ color: DF_STEP_LABEL }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>
      <div className="flex-shrink-0 px-6 pt-2" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
        <button
          type="button"
          onClick={onGoToReview}
          className="h-[58px] w-full rounded-2xl border-none text-[15px] font-extrabold text-white"
          style={{ background: DF_ACCENT }}
        >
          مراجعة الطلب ←
        </button>
      </div>
    </div>
  )
}

function OrderSummary({ isPickup, items, totalPrice, deliveryFee, totalDiscount, grandTotal, isFinalTotalReady, embedded = false }: DeliveryFlowEditorialProps & { embedded?: boolean }) {
  return (
    <div
      className={embedded ? "flex flex-col gap-3.5 border-t px-4 py-3" : "flex flex-col gap-3.5 rounded-[18px] border-[1.5px] p-5"}
      style={{ borderColor: DF_BORDER }}
    >
      <span className="text-right text-[10.5px] font-extrabold uppercase tracking-[1.5px]" style={{ color: DF_ACCENT }}>
        الطلب ({items.length})
      </span>
      {items.map((item) => {
        const selections = formatOrderSelections(item.selectedIngredients)
        return (
          <div key={item.cartKey} className="flex items-start justify-between gap-3">
            <span className="shrink-0 text-[14px] font-bold" style={{ color: DF_INK }}>
              <PriceWithRiyalLogo value={item.price * item.quantity} />
            </span>
            <div className="min-w-0 text-[14px]" style={{ color: "oklch(40% 0.01 270)" }}>
              <p className="m-0">{item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}</p>
              {selections ? <p className="mb-0 mt-1 text-xs leading-relaxed">{selections}</p> : null}
            </div>
          </div>
        )
      })}
      <div className="my-0.5 h-px" style={{ background: DF_DIVIDER }} />
      {!isPickup && deliveryFee > 0 ? (
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold" style={{ color: "oklch(40% 0.01 270)" }}>
            <PriceWithRiyalLogo value={deliveryFee} />
          </span>
          <span className="text-[13px]" style={{ color: "oklch(52% 0.012 270)" }}>
            رسوم التوصيل
          </span>
        </div>
      ) : null}
      {totalDiscount > 0 ? (
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-bold" style={{ color: "oklch(55% 0.14 150)" }}>
            − <PriceWithRiyalLogo value={totalDiscount} />
          </span>
          <span className="text-[13px]" style={{ color: "oklch(52% 0.012 270)" }}>
            الخصم
          </span>
        </div>
      ) : null}
      {!embedded ? <div className="flex items-center justify-between">
        <span className="font-serif-text text-[18px] font-black" style={{ color: DF_INK }}>
          {isFinalTotalReady ? <PriceWithRiyalLogo value={grandTotal} /> : <PriceWithRiyalLogo value={totalPrice} />}
        </span>
        <span className="text-[14px] font-bold" style={{ color: DF_INK }}>
          {isFinalTotalReady ? "الإجمالي" : "المجموع قبل التوصيل"}
        </span>
      </div> : null}
    </div>
  )
}

function ReviewScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
  const {
    isPickup,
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
    onRemoveUnavailable,
    manualWhatsAppUrl,
    checkoutIssue,
    onDismissCheckoutIssue,
    missingCheckoutSteps,
    onBack,
  } = props
  const methodSummary = isPickup ? "استلام من المحل" : "توصيل للمنزل"
  const contactSummary = `${deliveryInfo.name || "بدون اسم"} · ${deliveryInfo.phone || "بدون رقم"}`
  const scheduleSummary = deliveryInfo.scheduledTime || "لم يُحدَّد موعد بعد"

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: DF_SURFACE }}>
      <StepDots step={3} onBack={onBack} />
      <div className="flex-shrink-0 px-6 pb-5">
        <h1 className="font-serif-text m-0 text-right text-[28px] font-black leading-[1.15]" style={{ color: DF_INK }}>
          راجع طلبك قبل التأكيد
        </h1>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-6 pb-5">
        <div className="flex flex-col gap-2.5 rounded-[18px] p-5" style={{ background: DF_INK }}>
          <span className="text-right text-[10.5px] font-extrabold uppercase tracking-[1.5px]" style={{ color: DF_DARK_LABEL }}>
            طريقة الاستلام
          </span>
          <div className="flex items-center justify-between">
            <span className="text-[13px]" style={{ color: "oklch(70% 0.19 8)" }}>
              ←
            </span>
            <span className="text-[15px] font-extrabold text-white">{methodSummary}</span>
          </div>
          <span className="text-right text-[12px]" style={{ color: "rgba(255,255,255,0.65)" }}>
            {contactSummary}
          </span>
          <span
            className="text-right text-[12px]"
            style={{ color: deliveryInfo.scheduledTime ? "rgba(255,255,255,0.65)" : "oklch(70% 0.19 8)" }}
          >
            {scheduleSummary}
          </span>
        </div>

        <div className="md:hidden"><OrderSummary {...props} /></div>

        <div className="flex flex-col gap-2.5 rounded-[18px] p-5" style={{ border: `1.5px solid ${DF_BORDER}` }}>
          <span className="text-right text-[10.5px] font-extrabold uppercase tracking-[1.5px]" style={{ color: DF_ACCENT }}>
            كود الخصم
          </span>
          {appliedCouponCode ? (
            <div className="flex items-center justify-between rounded-[14px] px-4 py-3" style={{ background: "oklch(95% 0.05 150)" }}>
              <button
                type="button"
                onClick={onClearCoupon}
                className="border-none bg-transparent p-0 text-[12px] font-bold underline"
                style={{ color: "oklch(40% 0.1 150)" }}
              >
                إزالة
              </button>
              <span className="text-[13px] font-bold" style={{ color: "oklch(35% 0.12 150)" }}>
                {appliedCouponCode} ✓
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onApplyCoupon}
                className="flex h-11 flex-shrink-0 items-center justify-center rounded-[12px] border-none px-4 text-[12.5px] font-extrabold text-white"
                style={{ background: DF_INK }}
              >
                تطبيق
              </button>
              <input
                type="text"
                value={couponInput}
                onChange={(e) => onCouponInputChange(e.target.value)}
                aria-label="كود الخصم"
                placeholder="أدخل كود الخصم"
                dir="rtl"
                className="h-11 min-w-0 flex-1 rounded-[12px] border-none px-4 text-right text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 md:text-[13px]"
                style={{ background: DF_BLOCK_INACTIVE_BG, color: DF_INK }}
              />
            </div>
          )}
          {couponStatus ? (
            <p
              className="m-0 text-right text-[11.5px] font-bold"
              style={{
                color:
                  couponStatusTone === "success"
                    ? "oklch(40% 0.1 150)"
                    : couponStatusTone === "error"
                      ? "oklch(45% 0.15 25)"
                      : DF_STEP_LABEL,
              }}
            >
              {couponStatus}
            </p>
          ) : null}
        </div>

        {checkoutIssue ? (
          <div
            className="rounded-[16px] px-4 py-3 text-right"
            style={{
              background: checkoutIssue.tone === "error" ? "oklch(95% 0.03 25)" : "oklch(96% 0.03 80)",
              color: checkoutIssue.tone === "error" ? "oklch(45% 0.15 25)" : "oklch(45% 0.1 70)",
            }}
          >
            <p role="alert" className="m-0 text-[12.5px] font-bold">{checkoutIssue.message}</p>
            {onRemoveUnavailable ? (
              <button type="button" onClick={onRemoveUnavailable} className="me-4 mt-2 rounded-lg border border-current px-3 py-2 text-xs font-bold">
                حذف الأصناف غير المتاحة
              </button>
            ) : (
              <button type="button" onClick={onDismissCheckoutIssue} className="mt-2 border-none bg-transparent p-0 text-[11.5px] font-bold underline">
                إخفاء التنبيه
              </button>
            )}
          </div>
        ) : null}

        {manualWhatsAppUrl ? (
          <a
            href={manualWhatsAppUrl}
            onClick={() => recordCheckoutEvent("whatsapp_manual_clicked")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center rounded-[16px] px-4 py-3 text-[13px] font-bold no-underline"
            style={{ background: "oklch(93% 0.08 150)", color: "oklch(35% 0.12 150)" }}
          >
            فتح واتساب يدويًا
          </a>
        ) : null}

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-right text-[11.5px]" style={{ color: DF_STEP_LABEL }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>
      <div className="flex-shrink-0 px-6 pt-2" style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}>
        <p id="checkout-whatsapp-instructions" className="mb-2 text-center text-sm" style={{ color: DF_INK }}>
          اضغط «إرسال» داخل واتساب لإتمام الطلب.
        </p>
        <button
          type="button"
          onClick={onConfirmOrder}
          aria-describedby="checkout-whatsapp-instructions"
          disabled={isSubmitting || Boolean(onRemoveUnavailable)}
          className="h-[58px] w-full rounded-2xl border-none text-[15px] font-extrabold text-white disabled:opacity-60"
          style={{ background: DF_ACCENT }}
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

  // Confirm re-validates on click (a field can go stale between reaching review and
  // confirming — e.g. a selected delivery slot falling outside the live availability
  // window). If that happens while showing the review screen, the field-level error only
  // renders on the details screen, so bounce back there instead of leaving confirm looking
  // like a dead button with no visible feedback.
  useEffect(() => {
    if (phase === "flow" && props.step === 3 && props.missingCheckoutSteps.length > 0) {
      props.onGoToDetails()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, props.step, props.missingCheckoutSteps])

  return (
    <div dir="rtl" className="min-h-dvh" style={{ background: DF_SURFACE }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[398px] rounded-2xl px-4 py-3 text-center text-[13px] font-bold text-white shadow-lg motion-safe:animate-fade-in"
          style={{ background: DF_INK, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {props.actionFeedback}
        </div>
      ) : null}
      <div className="mx-auto max-w-[430px] md:grid md:max-w-4xl md:grid-cols-[3fr_2fr] md:gap-8 md:px-6">
        <div className="relative h-dvh min-w-0 overflow-hidden">
          {phase === "fulfillment" ? (
            <FulfillmentScreen isPickup={props.isPickup} onSelectFulfillment={handleSelectFulfillment} />
          ) : props.step === 2 ? (
            <DetailsScreen {...props} onBack={() => setPhase("fulfillment")} />
          ) : (
            <ReviewScreen {...props} onBack={props.onGoToDetails} />
          )}
        </div>

        <aside aria-label="ملخص الطلب" className="hidden md:block md:max-h-dvh md:overflow-auto md:pt-20">
          <OrderSummary {...props} />
        </aside>
      </div>

      {/* Portaled to document.body: mounting TimePicker's dialog anywhere inside this tree
          traps its position:fixed modal inside an ancestor's local stacking context (Chromium
          promotes animated/opacity-transitioning ancestors to their own compositing layer),
          making it invisible or unclickable behind other screens despite z-index:200. A portal
          sidesteps that entirely. Real TimePicker drives value/slots/validation; its own
          trigger button is hidden (zero-size, plain overflow:hidden) since we open it via
          openSignal from our own "الموعد" row instead. */}
      {mounted
        ? createPortal(
            <div style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
              <TimePicker
                value={props.scheduledTime}
                onChange={props.onScheduleChange}
                minMinutes={props.minimumLeadTimeMinutes}
                required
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

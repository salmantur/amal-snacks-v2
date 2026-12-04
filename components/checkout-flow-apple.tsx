"use client"

import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, Check, ChevronLeft, MapPin, ShoppingBag, Sparkles, Tag, Truck } from "lucide-react"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

// Authentic Apple.com Checkout Tokens (SF Pro Arabic on iOS + pure white selected option rings)
const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'
const APPLE_WHITE = "#FFFFFF"
const APPLE_GRAY = "#F5F5F7"
const APPLE_INK = "#1D1D1F"
const APPLE_MUTED = "#6E6E73"
const APPLE_BLUE = "#0071E3"
const APPLE_BORDER_SOFT = "#E8E8ED"
const APPLE_BORDER = "#D2D2D7"
const APPLE_BORDER_STRONG = "#86868B"
const APPLE_GREEN = "#1E6B45"
const APPLE_GREEN_TINT = "#ECF6F0"
const APPLE_GREEN_BORDER = "#CBE6D6"
const APPLE_ERROR = "#C93400"

type ScreenPhase = "fulfillment" | "flow"

function AppleStepHeader({ step, onBack }: { step: 1 | 2 | 3; onBack?: () => void }) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-between gap-3 border-b px-5 pb-3 pt-3"
      style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_WHITE }}
    >
      <div className="flex items-center gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent p-0"
          >
            <span className="text-[18px] font-medium leading-none" style={{ color: APPLE_BLUE }}>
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
                width: idx === step ? 24 : 8,
                background: idx <= step ? APPLE_BLUE : APPLE_BORDER_SOFT,
              }}
            />
          ))}
        </div>
      </div>

      <span className="whitespace-nowrap text-[12px] font-normal tabular-nums" style={{ color: APPLE_MUTED }}>
        خطوة {step} من 3
      </span>
    </div>
  )
}

function AppleFulfillmentScreen({
  isPickup,
  onSelectFulfillment,
}: {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void
}) {
  const isDel = !isPickup

  const renderCheck = (active: boolean) => (
    <span
      className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full"
      style={
        active
          ? { background: APPLE_BLUE, color: "#FFFFFF" }
          : { background: APPLE_WHITE, border: `1px solid ${APPLE_BORDER_STRONG}`, color: "transparent" }
      }
    >
      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
    </span>
  )

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: APPLE_WHITE }}>
      <AppleStepHeader step={1} />
      <div className="flex-shrink-0 px-5 pb-2 pt-5 text-start">
        <h1 className="m-0 text-[28px] font-semibold leading-[1.18]" style={{ color: APPLE_INK }}>
          كيف تحب تستلم طلبك؟
        </h1>
      </div>

      {/* Exact Apple "Choose your model" pure white cards with 2px #0071E3 selection ring */}
      <div
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-5 py-3"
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
          className="cursor-pointer rounded-[12px] bg-white p-5 transition-all"
          style={{
            border: isDel ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <Truck className="mt-0.5 h-6 w-6 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
              <div>
                <h2 className="m-0 text-[17px] font-semibold" style={{ color: APPLE_INK }}>توصيل للمنزل</h2>
                <p className="mt-1 text-[13.5px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
                  الدمام، الخبر، الظهران حسب الموعد المختار
                </p>
              </div>
            </div>
            {renderCheck(isDel)}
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
          className="cursor-pointer rounded-[12px] bg-white p-5 transition-all"
          style={{
            border: isPickup ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <ShoppingBag className="mt-0.5 h-6 w-6 flex-shrink-0" strokeWidth={1.5} style={{ color: APPLE_INK }} />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="m-0 text-[17px] font-semibold" style={{ color: APPLE_INK }}>استلام من المحل</h2>
                  <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: APPLE_GREEN_TINT, color: APPLE_GREEN }}>
                    مجاني
                  </span>
                </div>
                <p className="mt-1 text-[13.5px] font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>
                  بدون رسوم توصيل · جاهز في موعدك المحدد
                </p>
              </div>
            </div>
            {renderCheck(isPickup)}
          </div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-3"
        style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_WHITE, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={() => onSelectFulfillment(isPickup ? "pickup" : "delivery")}
          className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[10px] border-none text-[15.5px] font-normal text-white"
          style={{ background: APPLE_BLUE }}
        >
          الاستمرار <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function AppleDetailsScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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
  const earliestSlotLabel =
    firstDay && firstDay.slots[0] ? `${firstDay.dayLabel} ${firstDay.dateLabel} - ${firstDay.slots[0]}` : null
  const isEarliestSelected = Boolean(earliestSlotLabel && scheduledTime === earliestSlotLabel)
  const canShowSchedule = isPickup || Boolean(selectedArea)
  const deliveryUnavailable = !loadingDeliveryAreas && deliveryAreas.length === 0

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: APPLE_WHITE }}>
      <AppleStepHeader step={2} onBack={onBack} />
      <div className="flex-shrink-0 px-5 pb-2 pt-4 text-start">
        <h1 className="m-0 text-[26px] font-semibold leading-[1.18]" style={{ color: APPLE_INK }}>
          أدخل تفاصيل الطلب
        </h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-3">
        {!isPickup ? (
          <div ref={areaSectionRef} className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setZonePickerOpen((v) => !v)}
              aria-expanded={zonePickerOpen}
              disabled={loadingDeliveryAreas || deliveryUnavailable}
              className="flex min-h-[62px] w-full items-center justify-between gap-3 rounded-[12px] bg-white px-4 py-3 text-start disabled:opacity-60"
              style={{
                border: areaError ? `2px solid ${APPLE_ERROR}` : selectedArea ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
              }}
            >
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 flex-shrink-0" strokeWidth={1.5} style={{ color: selectedArea ? APPLE_BLUE : APPLE_INK }} />
                <div>
                  <span className="block text-[11.5px] font-normal" style={{ color: APPLE_MUTED }}>منطقة التوصيل</span>
                  <span className="mt-0.5 block text-[15px] font-semibold" style={{ color: selectedArea ? APPLE_INK : APPLE_MUTED }}>
                    {selectedArea?.name ?? "اختر منطقة التوصيل"}
                  </span>
                </div>
              </div>
              <ChevronLeft
                className="h-5 w-5 flex-shrink-0 transition-transform"
                style={{ color: APPLE_MUTED, transform: zonePickerOpen ? "rotate(-90deg)" : "none" }}
              />
            </button>

            {loadingDeliveryAreas ? <p role="status" className="m-0 px-1 text-start text-sm" style={{ color: APPLE_MUTED }}>جاري تحميل مناطق التوصيل…</p> : null}

            {selectedArea ? (
              <p
                role="status"
                className="m-0 flex items-center justify-between rounded-[12px] px-4 py-2.5 text-[14px] font-normal"
                style={{ background: APPLE_GRAY, color: APPLE_INK }}
              >
                <span>رسوم التوصيل</span>
                <PriceWithRiyalLogo value={deliveryFee} className="font-semibold" />
              </p>
            ) : null}

            {deliveryUnavailable ? (
              <div className="rounded-[12px] p-4 text-start text-sm" style={{ background: APPLE_GRAY, color: APPLE_INK }}>
                <p className="m-0 font-semibold">التوصيل غير متاح حاليًا</p>
                {!loadingSchedule && earliestSlotLabel ? (
                  <button
                    type="button"
                    onClick={() => onSelectFulfillment("pickup")}
                    className="mt-2 inline-flex min-h-11 items-center rounded-[10px] border-none px-4 text-sm font-normal text-white"
                    style={{ background: APPLE_BLUE }}
                  >
                    الاستلام من المحل
                  </button>
                ) : null}
              </div>
            ) : null}

            {areaError ? <p className="m-0 px-1 text-start text-xs font-medium" style={{ color: APPLE_ERROR }}>{areaError}</p> : null}

            {zonePickerOpen ? (
              <div className="max-h-[220px] overflow-y-auto rounded-[12px] bg-white" style={{ border: `1px solid ${APPLE_BORDER}` }}>
                {deliveryAreas.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => {
                      onPickArea(area.name)
                      setZonePickerOpen(false)
                    }}
                    className="flex min-h-12 w-full items-center justify-between border-0 border-b px-4 py-3 text-start"
                    style={{
                      borderColor: APPLE_BORDER_SOFT,
                      background: selectedArea?.id === area.id ? APPLE_GRAY : APPLE_WHITE,
                    }}
                  >
                    <span className="text-[14.5px] font-medium" style={{ color: APPLE_INK }}>{area.name}</span>
                    <PriceWithRiyalLogo value={area.price} className="text-[13.5px] font-semibold text-[#0071E3]" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Schedule + 1-Tap Nearest Slot */}
        <div ref={scheduleSectionRef} className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenSchedulePicker}
            disabled={loadingSchedule || !earliestSlotLabel}
            className="flex min-h-[62px] w-full items-center justify-between gap-3 rounded-[12px] bg-white px-4 py-3 text-start disabled:opacity-60"
            style={{
              border: scheduleError ? `2px solid ${APPLE_ERROR}` : scheduledTime ? `2px solid ${APPLE_BLUE}` : `1px solid ${APPLE_BORDER_STRONG}`,
            }}
          >
            <div className="flex items-center gap-3">
              <CalendarDays className="h-5 w-5 flex-shrink-0" strokeWidth={1.5} style={{ color: scheduledTime ? APPLE_BLUE : APPLE_INK }} />
              <div>
                <span className="block text-[11.5px] font-normal" style={{ color: APPLE_MUTED }}>
                  {isPickup ? "موعد الاستلام" : "موعد التوصيل"}
                </span>
                <span className="mt-0.5 block text-[15px] font-semibold" style={{ color: scheduledTime ? APPLE_INK : APPLE_MUTED }}>
                  {scheduledTime || "اختر الموعد المناسب"}
                </span>
              </div>
            </div>
            <ChevronLeft className="h-5 w-5 flex-shrink-0" style={{ color: APPLE_MUTED }} />
          </button>

          {canShowSchedule ? (
            loadingSchedule ? (
              <p role="status" className="m-0 px-1 text-start text-sm" style={{ color: APPLE_MUTED }}>جاري التحقق من المواعيد…</p>
            ) : earliestSlotLabel ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2.5 rounded-[12px] px-3.5 py-2.5"
                style={{ background: APPLE_GREEN_TINT, border: `1px solid ${APPLE_GREEN_BORDER}` }}
              >
                <div className="flex min-w-0 items-center gap-2 text-start">
                  <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: APPLE_GREEN }} aria-hidden="true" />
                  <span className="text-[12.5px] font-medium" style={{ color: APPLE_GREEN }}>
                    {isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: {earliestSlotLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onScheduleChange(earliestSlotLabel)}
                  className="flex min-h-9 flex-shrink-0 items-center rounded-full border-none px-3.5 text-xs font-medium text-white"
                  style={{ background: isEarliestSelected ? APPLE_INK : APPLE_GREEN }}
                >
                  {isEarliestSelected ? "تم ✓" : "اختر"}
                </button>
              </div>
            ) : (
              <p role="status" className="m-0 px-1 text-start text-sm font-medium" style={{ color: APPLE_ERROR }}>
                لا توجد مواعيد متاحة حاليًا
              </p>
            )
          ) : null}

          {scheduleError ? <p className="m-0 px-1 text-start text-xs font-medium" style={{ color: APPLE_ERROR }}>{scheduleError}</p> : null}
          {canShowSchedule && !loadingSchedule && earliestSlotLabel ? (
            <p className="m-0 px-1 text-start text-xs" style={{ color: APPLE_MUTED }}>{deliveryAccuracyText}</p>
          ) : null}
        </div>

        {/* Clean Apple Light Contact Form */}
        <div
          ref={detailsSectionRef}
          className="flex flex-col gap-3.5 rounded-[16px] p-4"
          style={{ background: APPLE_GRAY }}
        >
          <span className="text-start text-[12px] font-semibold" style={{ color: APPLE_MUTED }}>بيانات التواصل</span>

          <div>
            <label htmlFor="checkout-name" className="mb-1.5 block text-start text-[13px] font-medium" style={{ color: APPLE_INK }}>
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
              placeholder="الاسم الكامل"
              className="h-12 w-full rounded-[12px] bg-white px-3.5 text-start text-base font-normal outline-none focus:ring-2 focus:ring-[#0071E3]/30"
              style={{ color: APPLE_INK, border: `1px solid ${nameError ? APPLE_ERROR : APPLE_BORDER_STRONG}` }}
            />
            {nameError ? <p id="checkout-name-error" className="m-0 mt-1 text-start text-xs font-medium" style={{ color: APPLE_ERROR }}>{nameError}</p> : null}
          </div>

          <div>
            <label htmlFor="checkout-phone" className="mb-1.5 block text-start text-[13px] font-medium" style={{ color: APPLE_INK }}>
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
              className="h-12 w-full rounded-[12px] bg-white px-3.5 text-start text-base font-normal tabular-nums outline-none focus:ring-2 focus:ring-[#0071E3]/30"
              style={{ color: APPLE_INK, border: `1px solid ${phoneError ? APPLE_ERROR : APPLE_BORDER_STRONG}` }}
            />
            {phoneError ? <p id="checkout-phone-error" className="m-0 mt-1 text-start text-xs font-medium" style={{ color: APPLE_ERROR }}>{phoneError}</p> : null}
          </div>
        </div>

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-xs" style={{ color: APPLE_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-3"
        style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_WHITE, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={onGoToReview}
          className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[10px] border-none text-[15.5px] font-normal text-white"
          style={{ background: APPLE_BLUE }}
        >
          مراجعة الطلب <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

/**
 * Exact Apple Bag Receipt Ledger (Apple Screenshot 2)
 */
function AppleOrderSummary({
  isPickup,
  items,
  totalPrice,
  deliveryFee,
  totalDiscount,
  grandTotal,
  isFinalTotalReady,
}: DeliveryFlowEditorialProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-white p-5" style={{ border: `1px solid ${APPLE_BORDER}` }}>
      <div className="flex items-center justify-between">
        <span className="text-[14px] font-semibold" style={{ color: APPLE_INK }}>ملخص السلة</span>
        <span className="text-xs font-normal tabular-nums" style={{ color: APPLE_MUTED }}>{items.length} أصناف</span>
      </div>

      <div className="space-y-3 pt-1">
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-start">
                <p className="m-0 text-[14.5px] font-medium" style={{ color: APPLE_INK }}>
                  {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                </p>
                {selections ? <p className="mb-0 mt-1 text-xs font-normal leading-relaxed" style={{ color: APPLE_MUTED }}>{selections}</p> : null}
              </div>
              <PriceWithRiyalLogo value={item.price * item.quantity} className="shrink-0 text-[14.5px] font-medium text-[#1D1D1F]" />
            </div>
          )
        })}
      </div>

      <div className="my-1 h-px" style={{ background: APPLE_BORDER }} />

      <div className="space-y-2 text-[14.5px] font-normal">
        <div className="flex items-center justify-between">
          <span style={{ color: APPLE_INK }}>المجموع الفرعي</span>
          <PriceWithRiyalLogo value={totalPrice} className="text-[#1D1D1F]" />
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: APPLE_INK }}>رسوم التوصيل</span>
          {isPickup ? (
            <span className="font-medium" style={{ color: APPLE_GREEN }}>مجاني</span>
          ) : deliveryFee > 0 ? (
            <PriceWithRiyalLogo value={deliveryFee} className="text-[#1D1D1F]" />
          ) : (
            <span style={{ color: APPLE_MUTED }}>حسب المنطقة</span>
          )}
        </div>
        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: APPLE_INK }}>الخصم</span>
            <span className="font-medium" style={{ color: APPLE_GREEN }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-1 h-px" style={{ background: APPLE_BORDER }} />

      <div className="flex items-center justify-between">
        <span className="text-[19px] font-semibold" style={{ color: APPLE_INK }}>
          {isFinalTotalReady ? "الإجمالي" : "المجموع قبل التوصيل"}
        </span>
        <span className="text-[22px] font-semibold" style={{ color: APPLE_INK }}>
          {isFinalTotalReady ? <PriceWithRiyalLogo value={grandTotal} /> : <PriceWithRiyalLogo value={totalPrice} />}
        </span>
      </div>
    </div>
  )
}

function AppleReviewScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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

  const methodSummary = isPickup ? "استلام من المحل" : selectedArea?.name ? `توصيل إلى ${selectedArea.name}` : "توصيل للمنزل"

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: APPLE_WHITE }}>
      <AppleStepHeader step={3} onBack={onBack} />
      <div className="flex-shrink-0 px-5 pb-2 pt-4 text-start">
        <h1 className="m-0 text-[26px] font-semibold leading-[1.18]" style={{ color: APPLE_INK }}>
          مراجعة الطلب
        </h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-3">
        <div className="flex flex-col gap-2.5 rounded-[16px] p-4 text-start" style={{ background: APPLE_GRAY }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {isPickup ? <ShoppingBag className="h-5 w-5" strokeWidth={1.5} style={{ color: APPLE_INK }} /> : <Truck className="h-5 w-5" strokeWidth={1.5} style={{ color: APPLE_INK }} />}
              <span className="text-[15px] font-semibold" style={{ color: APPLE_INK }}>{methodSummary}</span>
            </div>
            <button type="button" onClick={onBack} className="min-h-9 border-none bg-transparent px-2 text-xs font-normal" style={{ color: APPLE_BLUE }}>
              تعديل
            </button>
          </div>
          <div className="text-[13.5px] font-normal" style={{ color: APPLE_MUTED }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium" style={{ color: APPLE_INK }}>{deliveryInfo.name || "بدون اسم"}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="tabular-nums">{deliveryInfo.phone || "بدون رقم"}</span>
            </div>
            <p className="m-0 mt-1">{deliveryInfo.scheduledTime || "لم يُحدَّد موعد بعد"}</p>
          </div>
        </div>

        <div className="md:hidden">
          <AppleOrderSummary {...props} />
        </div>

        <div className="flex flex-col gap-2.5 rounded-[16px] bg-white p-4" style={{ border: `1px solid ${APPLE_BORDER}` }}>
          <div className="flex items-center gap-2 text-start">
            <Tag className="h-4 w-4" strokeWidth={1.5} style={{ color: APPLE_MUTED }} aria-hidden="true" />
            <span className="text-[13.5px] font-semibold" style={{ color: APPLE_INK }}>كود الخصم</span>
          </div>

          {appliedCouponCode ? (
            <div className="flex items-center justify-between rounded-[12px] px-4 py-2" style={{ background: APPLE_GREEN_TINT, border: `1px solid ${APPLE_GREEN_BORDER}` }}>
              <span dir="ltr" className="text-[13.5px] font-semibold tabular-nums" style={{ color: APPLE_GREEN }}>{appliedCouponCode} ✓</span>
              <button type="button" onClick={onClearCoupon} className="min-h-11 border-none bg-transparent px-2 text-xs font-medium underline" style={{ color: APPLE_GREEN }}>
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
                className="h-11 min-w-0 flex-1 rounded-[10px] px-3.5 text-start text-base font-normal uppercase tabular-nums outline-none"
                style={{ background: APPLE_GRAY, color: APPLE_INK, border: `1px solid ${APPLE_BORDER}` }}
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className="flex h-11 flex-shrink-0 items-center justify-center rounded-[10px] border-none px-4 text-sm font-normal text-white"
                style={{ background: APPLE_INK }}
              >
                تطبيق
              </button>
            </div>
          )}
          {couponStatus ? (
            <p className="m-0 text-start text-xs font-medium" style={{ color: couponStatusTone === "success" ? APPLE_GREEN : couponStatusTone === "error" ? APPLE_ERROR : APPLE_MUTED }}>
              {couponStatus}
            </p>
          ) : null}
        </div>

        {checkoutIssue ? (
          <div className="rounded-[12px] p-4 text-start" style={{ background: "#FFF4ED", color: APPLE_ERROR }}>
            <p className="m-0 text-xs font-medium leading-relaxed">{checkoutIssue.message}</p>
            <button type="button" onClick={onDismissCheckoutIssue} className="mt-1.5 min-h-9 border-none bg-transparent p-0 text-xs font-medium underline">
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
            className="flex min-h-12 items-center justify-center rounded-[10px] px-4 py-3 text-sm font-medium no-underline"
            style={{ background: APPLE_GREEN_TINT, color: APPLE_GREEN, border: `1px solid ${APPLE_GREEN_BORDER}` }}
          >
            فتح واتساب يدويًا
          </a>
        ) : null}

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-xs" style={{ color: APPLE_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-2.5"
        style={{ borderColor: APPLE_BORDER_SOFT, background: APPLE_WHITE, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <p id="checkout-whatsapp-instructions" className="mb-2 text-center text-[13px] font-normal" style={{ color: APPLE_MUTED }}>
          اضغط «إرسال» داخل واتساب لإتمام الطلب.
        </p>
        <button
          type="button"
          onClick={onConfirmOrder}
          aria-describedby="checkout-whatsapp-instructions"
          disabled={isSubmitting}
          className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[10px] border-none text-[15.5px] font-normal text-white disabled:opacity-60"
          style={{ background: APPLE_BLUE }}
        >
          {checkoutButtonLabel} <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

export function CheckoutFlowApple(props: DeliveryFlowEditorialProps) {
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
    <div dir="rtl" className="min-h-0 flex-1" style={{ background: APPLE_WHITE, fontFamily: APPLE_FONT }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[398px] rounded-[14px] px-4 py-3 text-center text-[13px] font-medium text-white shadow-lg motion-safe:animate-fade-in"
          style={{ background: APPLE_INK, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <div className="mx-auto h-full max-w-[460px] md:grid md:max-w-4xl md:grid-cols-[3fr_2fr] md:gap-8 md:px-6">
        <div className="relative h-full min-w-0 overflow-hidden">
          {phase === "fulfillment" ? (
            <AppleFulfillmentScreen isPickup={props.isPickup} onSelectFulfillment={handleSelectFulfillment} />
          ) : props.step === 2 ? (
            <AppleDetailsScreen {...props} onBack={() => setPhase("fulfillment")} />
          ) : (
            <AppleReviewScreen {...props} onBack={props.onGoToDetails} />
          )}
        </div>

        <aside aria-label="ملخص الطلب" className="hidden md:block md:max-h-full md:overflow-auto md:pt-12">
          <AppleOrderSummary {...props} />
        </aside>
      </div>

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

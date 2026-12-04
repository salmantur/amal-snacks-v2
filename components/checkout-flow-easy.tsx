"use client"

import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, Check, ChevronRight, ShoppingBag, Sparkles, Truck } from "lucide-react"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

// Minimal Button-First Warm Amal Palette (Locked 60-30-10)
const FONT_STACK = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'
const CANVAS = "#FAF8F5"
const SURFACE = "#FFFFFF"
const SAND = "#F2EDE4"
const LINE = "#E5DFD6"
const INK = "#1A1718"
const MUTED = "#6B6566"
const BERRY = "#C23862"
const BLUSH = "#FDF1F4"
const GREEN = "#2E6F52"
const GREEN_SOFT = "#EEF6F2"
const ERROR = "#B52B1D"

type ScreenPhase = "fulfillment" | "flow"

function TapStepHeader({ step, onBack }: { step: 1 | 2 | 3; onBack?: () => void }) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-between gap-3 border-b px-4 py-2.5"
      style={{ borderColor: LINE, background: SURFACE }}
    >
      <div className="flex items-center gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-2 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent"
            style={{ color: INK }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
          </button>
        ) : null}

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {([1, 2, 3] as const).map((idx) => (
            <span
              key={idx}
              className="h-2 rounded-full transition-all"
              style={{
                width: idx === step ? 28 : 10,
                background: idx <= step ? BERRY : LINE,
              }}
            />
          ))}
        </div>
      </div>

      <span className="text-[13px] font-bold tabular-nums" style={{ color: MUTED }}>
        {step} / 3
      </span>
    </div>
  )
}

function TapFulfillmentScreen({
  isPickup,
  onSelectFulfillment,
}: {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void
}) {
  const isDel = !isPickup

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: CANVAS }}>
      <TapStepHeader step={1} />

      <div
        className="flex min-h-0 flex-1 flex-col justify-center gap-4 overflow-y-auto overscroll-contain px-4 py-6"
        role="radiogroup"
        aria-label="طريقة الاستلام"
      >
        <div className="grid grid-cols-2 gap-3">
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
            className="flex min-h-[168px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[22px] p-4 text-center transition-all"
            style={{
              background: isDel ? BLUSH : SURFACE,
              border: isDel ? `2px solid ${BERRY}` : `1px solid ${LINE}`,
            }}
          >
            <div
              className="flex h-14 w-14 items-center justify-center rounded-[16px]"
              style={{ background: isDel ? BERRY : SAND, color: isDel ? "#FFFFFF" : INK }}
            >
              <Truck className="h-7 w-7" strokeWidth={2} />
            </div>
            <span className="text-[18px] font-bold" style={{ color: isDel ? BERRY : INK }}>
              توصيل
            </span>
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
            className="flex min-h-[168px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[22px] p-4 text-center transition-all"
            style={{
              background: isPickup ? BLUSH : SURFACE,
              border: isPickup ? `2px solid ${BERRY}` : `1px solid ${LINE}`,
            }}
          >
            <div
              className="flex h-14 w-14 items-center justify-center rounded-[16px]"
              style={{ background: isPickup ? BERRY : SAND, color: isPickup ? "#FFFFFF" : INK }}
            >
              <ShoppingBag className="h-7 w-7" strokeWidth={2} />
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-[18px] font-bold" style={{ color: isPickup ? BERRY : INK }}>
                استلام
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11.5px] font-bold"
                style={{ background: GREEN_SOFT, color: GREEN }}
              >
                مجاني
              </span>
            </div>
          </div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t px-4 pt-3"
        style={{
          borderColor: LINE,
          background: SURFACE,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <button
          type="button"
          onClick={() => onSelectFulfillment(isPickup ? "pickup" : "delivery")}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-none text-[16px] font-bold text-white"
          style={{ background: BERRY }}
        >
          الاستمرار <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function TapDetailsScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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
    scheduleError,
    areaSectionRef,
    scheduleSectionRef,
    detailsSectionRef,
    onGoToReview,
    onBack,
  } = props

  const firstDay = scheduleDays[0]
  const earliestSlotLabel =
    firstDay && firstDay.slots[0] ? `${firstDay.dayLabel} ${firstDay.dateLabel} - ${firstDay.slots[0]}` : null
  const isEarliestSelected = Boolean(earliestSlotLabel && scheduledTime === earliestSlotLabel)
  const canShowSchedule = isPickup || Boolean(selectedArea)
  const deliveryUnavailable = !loadingDeliveryAreas && deliveryAreas.length === 0

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: CANVAS }}>
      <TapStepHeader step={2} onBack={onBack} />

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-4">
        {/* Direct Tappable Area Buttons (No Dropdown Needed) */}
        {!isPickup ? (
          <div ref={areaSectionRef} className="flex flex-col gap-2">
            <span className="text-start text-[13.5px] font-bold" style={{ color: MUTED }}>
              المنطقة
            </span>

            {loadingDeliveryAreas ? (
              <p role="status" className="m-0 text-start text-sm" style={{ color: MUTED }}>
                جاري التحميل…
              </p>
            ) : deliveryUnavailable ? (
              <div className="rounded-[16px] bg-white p-4 text-start" style={{ border: `1px solid ${LINE}` }}>
                <p className="m-0 text-sm font-bold" style={{ color: INK }}>
                  التوصيل غير متاح حاليًا
                </p>
                {!loadingSchedule && earliestSlotLabel ? (
                  <button
                    type="button"
                    onClick={() => onSelectFulfillment("pickup")}
                    className="mt-2.5 flex h-11 items-center rounded-[12px] border-none px-4 text-sm font-bold text-white"
                    style={{ background: BERRY }}
                  >
                    الاستلام من المحل
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {deliveryAreas.map((area) => {
                  const active = selectedArea?.id === area.id
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => onPickArea(area.name)}
                      aria-pressed={active}
                      className="flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-[16px] px-2.5 py-2 text-center transition-all"
                      style={{
                        background: active ? BLUSH : SURFACE,
                        border: active ? `2px solid ${BERRY}` : `1px solid ${LINE}`,
                      }}
                    >
                      <span className="text-[14px] font-bold leading-snug" style={{ color: active ? BERRY : INK }}>
                        {area.name}
                      </span>
                      <span className="text-[12.5px] font-bold" style={{ color: active ? BERRY : MUTED }}>
                        <PriceWithRiyalLogo value={area.price} />
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {selectedArea ? (
              <p
                role="status"
                className="m-0 flex items-center justify-between rounded-[12px] px-3.5 py-2 text-[13.5px] font-bold"
                style={{ background: SAND, color: INK }}
              >
                <span>رسوم التوصيل</span>
                <PriceWithRiyalLogo value={deliveryFee} className="text-[#C23862]" />
              </p>
            ) : null}

            {areaError ? (
              <p className="m-0 text-start text-xs font-bold" style={{ color: ERROR }}>
                {areaError}
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Direct Tappable Time Buttons */}
        <div ref={scheduleSectionRef} className="flex flex-col gap-2">
          <span className="text-start text-[13.5px] font-bold" style={{ color: MUTED }}>
            الوقت
          </span>

          {canShowSchedule ? (
            loadingSchedule ? (
              <p role="status" className="m-0 text-start text-sm" style={{ color: MUTED }}>
                جاري التحقق…
              </p>
            ) : earliestSlotLabel ? (
              <div className="flex flex-col gap-2">
                <div
                  role="status"
                  className="flex items-center justify-between gap-2 rounded-[16px] px-3.5 py-2.5"
                  style={{
                    background: isEarliestSelected ? GREEN_SOFT : SURFACE,
                    border: isEarliestSelected ? `2px solid ${GREEN}` : `1px solid ${LINE}`,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-2 text-start">
                    <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: GREEN }} aria-hidden="true" />
                    <span className="text-[13.5px] font-bold" style={{ color: INK }}>
                      {isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: {earliestSlotLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onScheduleChange(earliestSlotLabel)}
                    className="flex h-10 flex-shrink-0 items-center rounded-[10px] border-none px-3.5 text-[13px] font-bold text-white"
                    style={{ background: GREEN }}
                  >
                    {isEarliestSelected ? <Check className="h-4 w-4" /> : "اختر"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenSchedulePicker}
                  className="flex min-h-[50px] w-full items-center justify-between rounded-[14px] bg-white px-4 text-start"
                  style={{
                    border:
                      scheduleError
                        ? `2px solid ${ERROR}`
                        : scheduledTime && !isEarliestSelected
                          ? `2px solid ${BERRY}`
                          : `1px solid ${LINE}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4" style={{ color: BERRY }} aria-hidden="true" />
                    <span className="text-[14px] font-bold" style={{ color: INK }}>
                      {scheduledTime && !isEarliestSelected ? scheduledTime : "وقت آخر"}
                    </span>
                  </div>
                  <span className="text-[13px] font-bold" style={{ color: BERRY }}>
                    تغيير
                  </span>
                </button>
              </div>
            ) : (
              <p role="status" className="m-0 text-start text-sm font-bold" style={{ color: ERROR }}>
                لا توجد مواعيد متاحة
              </p>
            )
          ) : (
            <button
              type="button"
              onClick={onOpenSchedulePicker}
              disabled={loadingSchedule || !earliestSlotLabel}
              className="flex min-h-[52px] w-full items-center justify-between rounded-[14px] bg-white px-4 text-start disabled:opacity-55"
              style={{ border: `1px solid ${LINE}` }}
            >
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4" style={{ color: MUTED }} aria-hidden="true" />
                <span className="text-[14px] font-bold" style={{ color: scheduledTime ? INK : MUTED }}>
                  {scheduledTime || "اختر الوقت"}
                </span>
              </div>
            </button>
          )}

          {scheduleError ? (
            <p className="m-0 text-start text-xs font-bold" style={{ color: ERROR }}>
              {scheduleError}
            </p>
          ) : null}
        </div>

        {/* Minimal 2-Field Contact Box */}
        <div ref={detailsSectionRef} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="checkout-name" className="mb-1 block text-start text-[13px] font-bold" style={{ color: MUTED }}>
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
              placeholder="الاسم"
              className="h-12 w-full rounded-[12px] bg-white px-3.5 text-start text-base font-medium outline-none"
              style={{ color: INK, border: nameError ? `2px solid ${ERROR}` : `1px solid ${LINE}` }}
            />
            {nameError ? (
              <p id="checkout-name-error" className="m-0 mt-1 text-start text-xs font-bold" style={{ color: ERROR }}>
                {nameError}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="checkout-phone" className="mb-1 block text-start text-[13px] font-bold" style={{ color: MUTED }}>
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
              className="h-12 w-full rounded-[12px] bg-white px-3.5 text-start text-base font-medium tabular-nums outline-none"
              style={{ color: INK, border: phoneError ? `2px solid ${ERROR}` : `1px solid ${LINE}` }}
            />
            {phoneError ? (
              <p id="checkout-phone-error" className="m-0 mt-1 text-start text-xs font-bold" style={{ color: ERROR }}>
                {phoneError}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t px-4 pt-3"
        style={{
          borderColor: LINE,
          background: SURFACE,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <button
          type="button"
          onClick={onGoToReview}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-none text-[16px] font-bold text-white"
          style={{ background: BERRY }}
        >
          مراجعة الطلب <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function TapOrderSummary({
  isPickup,
  items,
  totalPrice,
  deliveryFee,
  totalDiscount,
  grandTotal,
  isFinalTotalReady,
}: DeliveryFlowEditorialProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[20px] bg-white p-4" style={{ border: `1px solid ${LINE}` }}>
      <div className="space-y-2.5">
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-start">
                <p className="m-0 text-[15px] font-bold" style={{ color: INK }}>
                  {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                </p>
                {selections ? (
                  <p className="mb-0 mt-0.5 text-[12.5px]" style={{ color: MUTED }}>
                    {selections}
                  </p>
                ) : null}
              </div>
              <PriceWithRiyalLogo value={item.price * item.quantity} className="shrink-0 text-[15px] font-bold text-[#1A1718]" />
            </div>
          )
        })}
      </div>

      <div className="h-px" style={{ background: LINE }} />

      <div className="space-y-1.5 text-[14px]">
        <div className="flex items-center justify-between">
          <span style={{ color: MUTED }}>المجموع</span>
          <PriceWithRiyalLogo value={totalPrice} className="font-bold text-[#1A1718]" />
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: MUTED }}>التوصيل</span>
          {isPickup ? (
            <span className="font-bold" style={{ color: GREEN }}>مجاني</span>
          ) : deliveryFee > 0 ? (
            <PriceWithRiyalLogo value={deliveryFee} className="font-bold text-[#1A1718]" />
          ) : (
            <span style={{ color: MUTED }}>—</span>
          )}
        </div>
        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: MUTED }}>الخصم</span>
            <span className="font-bold" style={{ color: GREEN }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="h-px" style={{ background: LINE }} />

      <div className="flex items-center justify-between">
        <span className="text-[17px] font-bold" style={{ color: INK }}>
          الإجمالي
        </span>
        <span className="text-[20px] font-extrabold" style={{ color: BERRY }}>
          {isFinalTotalReady ? <PriceWithRiyalLogo value={grandTotal} /> : <PriceWithRiyalLogo value={totalPrice} />}
        </span>
      </div>
    </div>
  )
}

function TapReviewScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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
    onBack,
  } = props

  const methodSummary = isPickup ? "استلام من المحل" : selectedArea?.name ? `توصيل · ${selectedArea.name}` : "توصيل"

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: CANVAS }}>
      <TapStepHeader step={3} onBack={onBack} />

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-4 py-4">
        {/* Compact Summary Row */}
        <div className="flex items-start justify-between gap-3 rounded-[18px] bg-white p-4 text-start" style={{ border: `1px solid ${LINE}` }}>
          <div className="space-y-1 text-[14px]">
            <p className="m-0 font-bold" style={{ color: INK }}>{methodSummary}</p>
            <p className="m-0 font-medium" style={{ color: MUTED }}>{deliveryInfo.scheduledTime || "—"}</p>
            <p className="m-0 text-[13.5px]" style={{ color: MUTED }}>
              {deliveryInfo.name} · <span dir="ltr" className="tabular-nums">{deliveryInfo.phone}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="h-9 flex-shrink-0 rounded-[10px] border-none px-3 text-[13px] font-bold"
            style={{ background: SAND, color: INK }}
          >
            تعديل
          </button>
        </div>

        <div className="md:hidden">
          <TapOrderSummary {...props} />
        </div>

        {/* Single-Row Coupon */}
        {appliedCouponCode ? (
          <div className="flex items-center justify-between rounded-[14px] px-4 py-2.5" style={{ background: GREEN_SOFT }}>
            <span dir="ltr" className="text-[14px] font-bold tabular-nums" style={{ color: GREEN }}>
              {appliedCouponCode} ✓
            </span>
            <button type="button" onClick={onClearCoupon} className="h-9 border-none bg-transparent text-xs font-bold underline" style={{ color: GREEN }}>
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
              placeholder="كود الخصم"
              aria-label="كود الخصم"
              dir="ltr"
              className="h-11 min-w-0 flex-1 rounded-[12px] bg-white px-3.5 text-start text-base uppercase tabular-nums outline-none"
              style={{ color: INK, border: `1px solid ${LINE}` }}
            />
            <button
              type="button"
              onClick={onApplyCoupon}
              className="h-11 flex-shrink-0 rounded-[12px] border-none px-4 text-sm font-bold text-white"
              style={{ background: INK }}
            >
              تطبيق
            </button>
          </div>
        )}

        {couponStatus ? (
          <p
            className="m-0 px-1 text-start text-xs font-bold"
            style={{ color: couponStatusTone === "success" ? GREEN : couponStatusTone === "error" ? ERROR : MUTED }}
          >
            {couponStatus}
          </p>
        ) : null}

        {checkoutIssue ? (
          <div className="rounded-[14px] bg-[#FEF1EF] p-3.5 text-start" style={{ color: ERROR }}>
            <p className="m-0 text-xs font-bold">{checkoutIssue.message}</p>
            <button type="button" onClick={onDismissCheckoutIssue} className="mt-1 border-none bg-transparent p-0 text-xs font-bold underline">
              إخفاء
            </button>
          </div>
        ) : null}

        {manualWhatsAppUrl ? (
          <a
            href={manualWhatsAppUrl}
            onClick={() => recordCheckoutEvent("whatsapp_manual_clicked")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center rounded-[14px] text-sm font-bold no-underline"
            style={{ background: GREEN_SOFT, color: GREEN }}
          >
            فتح واتساب
          </a>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t px-4 pt-2.5"
        style={{
          borderColor: LINE,
          background: SURFACE,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <p id="checkout-whatsapp-instructions" className="mb-2 text-center text-[12.5px] font-medium" style={{ color: MUTED }}>
          اضغط «إرسال» داخل واتساب لإتمام الطلب.
        </p>
        <button
          type="button"
          onClick={onConfirmOrder}
          aria-describedby="checkout-whatsapp-instructions"
          disabled={isSubmitting}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-none text-[16px] font-bold text-white disabled:opacity-60"
          style={{ background: GREEN }}
        >
          {checkoutButtonLabel} <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

export function CheckoutFlowEasy(props: DeliveryFlowEditorialProps) {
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
    <div dir="rtl" className="min-h-0 flex-1" style={{ background: CANVAS, fontFamily: FONT_STACK }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[360px] rounded-full px-4 py-2.5 text-center text-[13.5px] font-bold text-white shadow-lg"
          style={{ background: INK, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <div className="mx-auto h-full max-w-[460px] md:grid md:max-w-4xl md:grid-cols-[3fr_2fr] md:gap-8 md:px-6">
        <div className="relative h-full min-w-0 overflow-hidden">
          {phase === "fulfillment" ? (
            <TapFulfillmentScreen isPickup={props.isPickup} onSelectFulfillment={handleSelectFulfillment} />
          ) : props.step === 2 ? (
            <TapDetailsScreen {...props} onBack={() => setPhase("fulfillment")} />
          ) : (
            <TapReviewScreen {...props} onBack={props.onGoToDetails} />
          )}
        </div>

        <aside aria-label="ملخص الطلب" className="hidden md:block md:max-h-full md:overflow-auto md:pt-12">
          <TapOrderSummary {...props} />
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

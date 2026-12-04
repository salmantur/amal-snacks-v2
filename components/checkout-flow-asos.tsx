"use client"

import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, Check, ChevronLeft, MapPin, ShoppingBag, Sparkles, Tag, Truck } from "lucide-react"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

// Pure ASOS Dark-Editorial Checkout Tokens
const ASOS_BG = "#121212"
const ASOS_BLACK = "#000000"
const ASOS_SURFACE = "#1C1C1E"
const ASOS_BORDER = "#2C2C2E"
const ASOS_INK = "#FFFFFF"
const ASOS_TEXT_SOFT = "#D4D4D8"
const ASOS_MUTED = "#A1A1AA"
const ASOS_GREEN = "#018849"
const ASOS_GREEN_LIGHT = "#34D399"
const ASOS_ERROR = "#F87171"

type ScreenPhase = "fulfillment" | "flow"

function AsosStepHeader({ step, onBack }: { step: 1 | 2 | 3; onBack?: () => void }) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-between gap-3 border-b px-4 pb-3 pt-3"
      style={{ borderColor: ASOS_BORDER, background: ASOS_BLACK }}
    >
      <div className="flex items-center gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="رجوع"
            className="-ms-1 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border-none bg-transparent text-white"
          >
            <span className="text-[18px] font-black leading-none">→</span>
          </button>
        ) : null}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {([1, 2, 3] as const).map((idx) => (
            <span
              key={idx}
              className="h-1 transition-all"
              style={{
                width: idx === step ? 28 : 12,
                background: idx <= step ? "#FFFFFF" : ASOS_BORDER,
              }}
            />
          ))}
        </div>
      </div>

      <span className="whitespace-nowrap text-[11.5px] font-black tabular-nums" style={{ color: ASOS_MUTED }}>
        الخطوة {step} / 3
      </span>
    </div>
  )
}

function AsosFulfillmentScreen({
  isPickup,
  onSelectFulfillment,
}: {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void
}) {
  const isDel = !isPickup

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: ASOS_BG, color: ASOS_INK }}>
      <AsosStepHeader step={1} />
      <div className="flex-shrink-0 px-5 pb-2 pt-4 text-start">
        <span className="text-[11px] font-black" style={{ color: ASOS_MUTED }}>إتمام الطلب</span>
        <h1 className="font-serif-text mt-1 text-[28px] font-black leading-[1.15] text-white">
          كيف تحب تستلم طلبك؟
        </h1>
      </div>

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
          className="cursor-pointer p-5 transition-all"
          style={{
            background: isDel ? "#FFFFFF" : ASOS_SURFACE,
            color: isDel ? "#000000" : "#FFFFFF",
            border: isDel ? "2px solid #FFFFFF" : `1px solid ${ASOS_BORDER}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <Truck className="mt-0.5 h-6 w-6 flex-shrink-0" strokeWidth={1.8} />
              <div>
                <h2 className="m-0 text-[17px] font-black">توصيل للمنزل</h2>
                <p className="mt-1 text-[13px]" style={{ color: isDel ? "#52525B" : ASOS_MUTED }}>
                  الدمام، الخبر، الظهران حسب الموعد المختار
                </p>
              </div>
            </div>
            <span
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full"
              style={isDel ? { background: "#000000", color: "#FFFFFF" } : { border: `1.5px solid ${ASOS_BORDER}`, color: "transparent" }}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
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
          className="cursor-pointer p-5 transition-all"
          style={{
            background: isPickup ? "#FFFFFF" : ASOS_SURFACE,
            color: isPickup ? "#000000" : "#FFFFFF",
            border: isPickup ? "2px solid #FFFFFF" : `1px solid ${ASOS_BORDER}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <ShoppingBag className="mt-0.5 h-6 w-6 flex-shrink-0" strokeWidth={1.8} />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="m-0 text-[17px] font-black">استلام من المحل</h2>
                  <span
                    className="px-2 py-0.5 text-[10.5px] font-black text-white"
                    style={{ background: ASOS_GREEN }}
                  >
                    مجاني
                  </span>
                </div>
                <p className="mt-1 text-[13px]" style={{ color: isPickup ? "#52525B" : ASOS_MUTED }}>
                  بدون رسوم توصيل · استلم طلبك في موعدك
                </p>
              </div>
            </div>
            <span
              className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full"
              style={isPickup ? { background: "#000000", color: "#FFFFFF" } : { border: `1.5px solid ${ASOS_BORDER}`, color: "transparent" }}
            >
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
          </div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-3"
        style={{ borderColor: ASOS_BORDER, background: ASOS_BLACK, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={() => onSelectFulfillment(isPickup ? "pickup" : "delivery")}
          className="flex h-[52px] w-full items-center justify-center gap-2 border-none text-[15px] font-black text-white"
          style={{ background: ASOS_GREEN }}
        >
          الاستمرار <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function AsosDetailsScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: ASOS_BG, color: ASOS_INK }}>
      <AsosStepHeader step={2} onBack={onBack} />
      <div className="flex-shrink-0 px-5 pb-2 pt-3 text-start">
        <h1 className="font-serif-text m-0 text-[26px] font-black text-white">تفاصيل الطلب</h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-3">
        {!isPickup ? (
          <div ref={areaSectionRef} className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setZonePickerOpen((v) => !v)}
              aria-expanded={zonePickerOpen}
              disabled={loadingDeliveryAreas || deliveryUnavailable}
              className="flex min-h-[62px] w-full items-center justify-between gap-3 px-4 py-3 text-start disabled:opacity-60"
              style={{
                background: ASOS_SURFACE,
                border: areaError ? `1.5px solid ${ASOS_ERROR}` : selectedArea ? "1.5px solid #FFFFFF" : `1px solid ${ASOS_BORDER}`,
              }}
            >
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 flex-shrink-0 text-white" />
                <div>
                  <span className="block text-[11px] font-bold" style={{ color: ASOS_MUTED }}>منطقة التوصيل</span>
                  <span className="mt-0.5 block text-[15px] font-black" style={{ color: selectedArea ? "#FFFFFF" : ASOS_MUTED }}>
                    {selectedArea?.name ?? "اختر منطقة التوصيل"}
                  </span>
                </div>
              </div>
              <ChevronLeft
                className="h-5 w-5 flex-shrink-0 text-white transition-transform"
                style={{ transform: zonePickerOpen ? "rotate(-90deg)" : "none" }}
              />
            </button>

            {loadingDeliveryAreas ? <p role="status" className="m-0 px-1 text-start text-sm" style={{ color: ASOS_MUTED }}>جاري تحميل مناطق التوصيل…</p> : null}

            {selectedArea ? (
              <p
                role="status"
                className="m-0 flex items-center justify-between px-4 py-2.5 text-[13.5px] font-bold text-white"
                style={{ background: ASOS_BLACK, border: `1px solid ${ASOS_BORDER}` }}
              >
                <span>رسوم التوصيل</span>
                <PriceWithRiyalLogo value={deliveryFee} className="font-black" />
              </p>
            ) : null}

            {deliveryUnavailable ? (
              <div className="p-4 text-start text-sm text-white" style={{ background: ASOS_SURFACE, border: `1px solid ${ASOS_BORDER}` }}>
                <p className="m-0 font-bold">التوصيل غير متاح حاليًا</p>
                {!loadingSchedule && earliestSlotLabel ? (
                  <button
                    type="button"
                    onClick={() => onSelectFulfillment("pickup")}
                    className="mt-2 inline-flex min-h-11 items-center border-none bg-white px-4 text-sm font-black text-black"
                  >
                    الاستلام من المحل
                  </button>
                ) : null}
              </div>
            ) : null}

            {areaError ? <p className="m-0 px-1 text-start text-xs font-bold" style={{ color: ASOS_ERROR }}>{areaError}</p> : null}

            {zonePickerOpen ? (
              <div className="max-h-[220px] overflow-y-auto" style={{ background: ASOS_SURFACE, border: `1px solid ${ASOS_BORDER}` }}>
                {deliveryAreas.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => {
                      onPickArea(area.name)
                      setZonePickerOpen(false)
                    }}
                    className="flex min-h-12 w-full items-center justify-between border-0 border-b px-4 py-3 text-start text-white"
                    style={{
                      borderColor: ASOS_BORDER,
                      background: selectedArea?.id === area.id ? "rgba(255,255,255,0.1)" : "transparent",
                    }}
                  >
                    <span className="text-[14.5px] font-bold">{area.name}</span>
                    <PriceWithRiyalLogo value={area.price} className="text-[13.5px] font-black text-white" />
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
            className="flex min-h-[62px] w-full items-center justify-between gap-3 px-4 py-3 text-start disabled:opacity-60"
            style={{
              background: ASOS_SURFACE,
              border: scheduleError ? `1.5px solid ${ASOS_ERROR}` : scheduledTime ? "1.5px solid #FFFFFF" : `1px solid ${ASOS_BORDER}`,
            }}
          >
            <div className="flex items-center gap-3">
              <CalendarDays className="h-5 w-5 flex-shrink-0 text-white" />
              <div>
                <span className="block text-[11px] font-bold" style={{ color: ASOS_MUTED }}>
                  {isPickup ? "موعد الاستلام" : "موعد التوصيل"}
                </span>
                <span className="mt-0.5 block text-[15px] font-black" style={{ color: scheduledTime ? "#FFFFFF" : ASOS_MUTED }}>
                  {scheduledTime || "اختر الموعد المناسب"}
                </span>
              </div>
            </div>
            <ChevronLeft className="h-5 w-5 flex-shrink-0 text-white" />
          </button>

          {canShowSchedule ? (
            loadingSchedule ? (
              <p role="status" className="m-0 px-1 text-start text-sm" style={{ color: ASOS_MUTED }}>جاري التحقق من المواعيد…</p>
            ) : earliestSlotLabel ? (
              <div
                role="status"
                className="flex items-center justify-between gap-2.5 px-3.5 py-2.5"
                style={{ background: "rgba(1,136,73,0.18)", border: `1px solid ${ASOS_GREEN}` }}
              >
                <div className="flex min-w-0 items-center gap-2 text-start">
                  <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: ASOS_GREEN_LIGHT }} aria-hidden="true" />
                  <span className="text-[12.5px] font-bold text-white">
                    {isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: {earliestSlotLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onScheduleChange(earliestSlotLabel)}
                  className="flex min-h-9 flex-shrink-0 items-center border-none px-3.5 text-xs font-black"
                  style={isEarliestSelected ? { background: "#FFFFFF", color: "#000000" } : { background: ASOS_GREEN, color: "#FFFFFF" }}
                >
                  {isEarliestSelected ? "تم ✓" : "اختر"}
                </button>
              </div>
            ) : (
              <p role="status" className="m-0 px-1 text-start text-sm font-bold" style={{ color: ASOS_ERROR }}>
                لا توجد مواعيد متاحة حاليًا
              </p>
            )
          ) : null}

          {scheduleError ? <p className="m-0 px-1 text-start text-xs font-bold" style={{ color: ASOS_ERROR }}>{scheduleError}</p> : null}
          {canShowSchedule && !loadingSchedule && earliestSlotLabel ? (
            <p className="m-0 px-1 text-start text-xs" style={{ color: ASOS_MUTED }}>{deliveryAccuracyText}</p>
          ) : null}
        </div>

        {/* High-Contrast Light Form Card inside ASOS Dark Shell (crisp white inputs for peak mobile legibility) */}
        <div
          ref={detailsSectionRef}
          className="flex flex-col gap-3.5 bg-white p-4 text-[#121212]"
        >
          <span className="text-start text-[11.5px] font-black text-[#52525B]">بيانات التواصل</span>

          <div>
            <label htmlFor="checkout-name" className="mb-1.5 block text-start text-[13px] font-extrabold text-[#121212]">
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
              className="h-12 w-full bg-[#F4F4F5] px-3.5 text-start text-base font-medium text-[#121212] outline-none focus:bg-white focus:ring-2 focus:ring-black"
              style={{ border: `1.5px solid ${nameError ? "#E11D48" : "#D4D4D8"}` }}
            />
            {nameError ? <p id="checkout-name-error" className="m-0 mt-1 text-start text-xs font-bold text-[#E11D48]">{nameError}</p> : null}
          </div>

          <div>
            <label htmlFor="checkout-phone" className="mb-1.5 block text-start text-[13px] font-extrabold text-[#121212]">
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
              className="h-12 w-full bg-[#F4F4F5] px-3.5 text-start text-base font-medium tabular-nums text-[#121212] outline-none focus:bg-white focus:ring-2 focus:ring-black"
              style={{ border: `1.5px solid ${phoneError ? "#E11D48" : "#D4D4D8"}` }}
            />
            {phoneError ? <p id="checkout-phone-error" className="m-0 mt-1 text-start text-xs font-bold text-[#E11D48]">{phoneError}</p> : null}
          </div>
        </div>

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-xs" style={{ color: ASOS_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-3"
        style={{ borderColor: ASOS_BORDER, background: ASOS_BLACK, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={onGoToReview}
          className="flex h-[52px] w-full items-center justify-center gap-2 border-none text-[15px] font-black text-white"
          style={{ background: ASOS_GREEN }}
        >
          مراجعة الطلب <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function AsosOrderSummary({
  isPickup,
  items,
  totalPrice,
  deliveryFee,
  totalDiscount,
  grandTotal,
  isFinalTotalReady,
}: DeliveryFlowEditorialProps) {
  return (
    <div className="flex flex-col gap-3 p-5" style={{ background: ASOS_SURFACE, border: `1px solid ${ASOS_BORDER}` }}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-black text-white">ملخص الطلب</span>
        <span className="text-xs font-bold tabular-nums" style={{ color: ASOS_MUTED }}>{items.length} أصناف</span>
      </div>

      <div className="space-y-3 pt-1">
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-start">
                <p className="m-0 text-[14px] font-bold text-white">
                  {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                </p>
                {selections ? <p className="mb-0 mt-1 text-xs leading-relaxed" style={{ color: ASOS_MUTED }}>{selections}</p> : null}
              </div>
              <PriceWithRiyalLogo value={item.price * item.quantity} className="shrink-0 text-[14px] font-black text-white" />
            </div>
          )
        })}
      </div>

      <div className="my-1 h-px" style={{ background: ASOS_BORDER }} />

      <div className="space-y-2 text-[13.5px]">
        <div className="flex items-center justify-between">
          <span style={{ color: ASOS_TEXT_SOFT }}>المجموع الفرعي</span>
          <PriceWithRiyalLogo value={totalPrice} className="font-bold text-white" />
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: ASOS_TEXT_SOFT }}>رسوم التوصيل</span>
          {isPickup ? (
            <span className="font-black" style={{ color: ASOS_GREEN_LIGHT }}>مجاني</span>
          ) : deliveryFee > 0 ? (
            <PriceWithRiyalLogo value={deliveryFee} className="font-bold text-white" />
          ) : (
            <span style={{ color: ASOS_MUTED }}>حسب المنطقة</span>
          )}
        </div>
        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: ASOS_TEXT_SOFT }}>الخصم</span>
            <span className="font-black" style={{ color: ASOS_GREEN_LIGHT }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-1 h-px" style={{ background: ASOS_BORDER }} />

      <div className="flex items-center justify-between">
        <span className="text-[16px] font-black text-white">
          {isFinalTotalReady ? "الإجمالي" : "المجموع قبل التوصيل"}
        </span>
        <span className="text-[22px] font-black text-white">
          {isFinalTotalReady ? <PriceWithRiyalLogo value={grandTotal} /> : <PriceWithRiyalLogo value={totalPrice} />}
        </span>
      </div>
    </div>
  )
}

function AsosReviewScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: ASOS_BG, color: ASOS_INK }}>
      <AsosStepHeader step={3} onBack={onBack} />
      <div className="flex-shrink-0 px-5 pb-2 pt-3 text-start">
        <h1 className="font-serif-text m-0 text-[26px] font-black text-white">مراجعة الطلب</h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-3">
        <div className="flex flex-col gap-2.5 p-4 text-start" style={{ background: ASOS_SURFACE, border: `1px solid ${ASOS_BORDER}` }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {isPickup ? <ShoppingBag className="h-5 w-5 text-white" /> : <Truck className="h-5 w-5 text-white" />}
              <span className="text-[15px] font-black text-white">{methodSummary}</span>
            </div>
            <button type="button" onClick={onBack} className="min-h-9 border-none bg-transparent px-2 text-xs font-black text-white underline">
              تعديل
            </button>
          </div>
          <div className="text-[13px]" style={{ color: ASOS_MUTED }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-white">{deliveryInfo.name || "بدون اسم"}</span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="tabular-nums text-white">{deliveryInfo.phone || "بدون رقم"}</span>
            </div>
            <p className="m-0 mt-1">{deliveryInfo.scheduledTime || "لم يُحدَّد موعد بعد"}</p>
          </div>
        </div>

        <div className="md:hidden">
          <AsosOrderSummary {...props} />
        </div>

        <div className="flex flex-col gap-2.5 p-4" style={{ background: ASOS_SURFACE, border: `1px solid ${ASOS_BORDER}` }}>
          <div className="flex items-center gap-2 text-start">
            <Tag className="h-4 w-4 text-white" aria-hidden="true" />
            <span className="text-[13px] font-black text-white">كود الخصم</span>
          </div>

          {appliedCouponCode ? (
            <div className="flex items-center justify-between px-4 py-2" style={{ background: "rgba(1,136,73,0.2)", border: `1px solid ${ASOS_GREEN}` }}>
              <span dir="ltr" className="text-[13.5px] font-black tabular-nums text-white">{appliedCouponCode} ✓</span>
              <button type="button" onClick={onClearCoupon} className="min-h-11 border-none bg-transparent px-2 text-xs font-black text-white underline">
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
                className="h-11 min-w-0 flex-1 bg-white px-3.5 text-start text-base font-bold uppercase tabular-nums text-[#121212] outline-none"
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className="flex h-11 flex-shrink-0 items-center justify-center border border-white bg-white px-4 text-sm font-black text-black"
              >
                تطبيق
              </button>
            </div>
          )}
          {couponStatus ? (
            <p className="m-0 text-start text-xs font-bold" style={{ color: couponStatusTone === "success" ? ASOS_GREEN_LIGHT : couponStatusTone === "error" ? ASOS_ERROR : ASOS_MUTED }}>
              {couponStatus}
            </p>
          ) : null}
        </div>

        {checkoutIssue ? (
          <div className="border p-4 text-start" style={{ borderColor: ASOS_ERROR, background: "rgba(251,113,133,0.12)", color: "#FFE4E6" }}>
            <p className="m-0 text-xs font-bold leading-relaxed">{checkoutIssue.message}</p>
            <button type="button" onClick={onDismissCheckoutIssue} className="mt-1.5 min-h-9 border-none bg-transparent p-0 text-xs font-bold text-white underline">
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
            className="flex min-h-12 items-center justify-center px-4 py-3 text-sm font-black text-white no-underline"
            style={{ background: ASOS_GREEN }}
          >
            فتح واتساب يدويًا
          </a>
        ) : null}

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-xs" style={{ color: ASOS_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t px-5 pt-2.5"
        style={{ borderColor: ASOS_BORDER, background: ASOS_BLACK, paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <p id="checkout-whatsapp-instructions" className="mb-2 text-center text-[13px]" style={{ color: ASOS_MUTED }}>
          اضغط «إرسال» داخل واتساب لإتمام الطلب.
        </p>
        <button
          type="button"
          onClick={onConfirmOrder}
          aria-describedby="checkout-whatsapp-instructions"
          disabled={isSubmitting}
          className="flex h-[54px] w-full items-center justify-center gap-2 border-none text-[15.5px] font-black text-white disabled:opacity-60"
          style={{ background: ASOS_GREEN }}
        >
          {checkoutButtonLabel} <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

export function CheckoutFlowAsos(props: DeliveryFlowEditorialProps) {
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
    <div dir="rtl" className="min-h-0 flex-1" style={{ background: ASOS_BG }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[398px] bg-white px-4 py-3 text-center text-[13px] font-black text-black shadow-lg motion-safe:animate-fade-in"
          style={{ top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <div className="mx-auto h-full max-w-[460px] md:grid md:max-w-4xl md:grid-cols-[3fr_2fr] md:gap-8 md:px-6">
        <div className="relative h-full min-w-0 overflow-hidden">
          {phase === "fulfillment" ? (
            <AsosFulfillmentScreen isPickup={props.isPickup} onSelectFulfillment={handleSelectFulfillment} />
          ) : props.step === 2 ? (
            <AsosDetailsScreen {...props} onBack={() => setPhase("fulfillment")} />
          ) : (
            <AsosReviewScreen {...props} onBack={props.onGoToDetails} />
          )}
        </div>

        <aside aria-label="ملخص الطلب" className="hidden md:block md:max-h-full md:overflow-auto md:pt-12">
          <AsosOrderSummary {...props} />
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

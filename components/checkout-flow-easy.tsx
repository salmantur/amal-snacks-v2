"use client"

import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { CalendarDays, Check, ChevronLeft, ChevronRight, MapPin, ShoppingBag, Sparkles, Tag, Truck } from "lucide-react"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

// Senior-Friendly AAA High-Contrast Warm Paper Tokens
const EASY_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'
const EASY_CANVAS = "#FFFDF9"
const EASY_SURFACE = "#F4EFE6"
const EASY_CARD = "#FFFFFF"
const EASY_INK = "#111111"
const EASY_MUTED = "#4A4543"
const EASY_BORDER = "#CFC6B8"
const EASY_BERRY = "#A82B52"
const EASY_BLUSH = "#FDF1F4"
const EASY_GREEN = "#19613D"
const EASY_GREEN_SOFT = "#EAF6EF"
const EASY_ERROR = "#B52B1D"
const EASY_ERROR_SOFT = "#FEF1EF"

type ScreenPhase = "fulfillment" | "flow"

function EasyStepHeader({ step, onBack }: { step: 1 | 2 | 3; onBack?: () => void }) {
  return (
    <div
      className="flex flex-shrink-0 items-center justify-between gap-3 border-b-[1.5px] px-4 py-3"
      style={{ borderColor: EASY_BORDER, background: EASY_CARD }}
    >
      <div className="flex items-center gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-11 flex-shrink-0 items-center gap-1 rounded-[12px] px-3 text-[15px] font-bold"
            style={{ background: EASY_SURFACE, border: `1.5px solid ${EASY_BORDER}`, color: EASY_INK }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
            <span>رجوع</span>
          </button>
        ) : null}

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {([1, 2, 3] as const).map((idx) => (
            <span
              key={idx}
              className="h-2.5 rounded-full transition-all"
              style={{
                width: idx === step ? 28 : 12,
                background: idx <= step ? EASY_BERRY : EASY_BORDER,
              }}
            />
          ))}
        </div>
      </div>

      <span
        className="whitespace-nowrap rounded-full px-3 py-1 text-[13.5px] font-extrabold tabular-nums"
        style={{ background: EASY_SURFACE, color: EASY_INK }}
      >
        خطوة {step} من 3
      </span>
    </div>
  )
}

function EasyFulfillmentScreen({
  isPickup,
  onSelectFulfillment,
}: {
  isPickup: boolean
  onSelectFulfillment: (method: "delivery" | "pickup") => void
}) {
  const isDel = !isPickup

  const renderCheck = (active: boolean) => (
    <span
      className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
      style={
        active
          ? { background: EASY_BERRY, color: "#FFFFFF" }
          : { background: EASY_CARD, border: `2px solid ${EASY_BORDER}`, color: "transparent" }
      }
    >
      <Check className="h-4 w-4" strokeWidth={3} />
    </span>
  )

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: EASY_CANVAS }}>
      <EasyStepHeader step={1} />
      <div className="flex-shrink-0 px-4 pb-1 pt-4 text-start">
        <h1 className="m-0 text-[25px] font-extrabold leading-tight" style={{ color: EASY_INK }}>
          كيف تحب تستلم طلبك؟
        </h1>
        <p className="m-0 mt-1.5 text-[15px] font-medium" style={{ color: EASY_MUTED }}>
          اختر الطريقة المناسبة ثم اضغط «الاستمرار» بالأسفل
        </p>
      </div>

      <div
        className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto overscroll-contain px-4 py-3"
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
          className="cursor-pointer rounded-[18px] p-4 transition-all"
          style={{
            background: isDel ? EASY_BLUSH : EASY_CARD,
            border: isDel ? `2.5px solid ${EASY_BERRY}` : `1.5px solid ${EASY_BORDER}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <div
                className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[14px]"
                style={{ background: isDel ? EASY_BERRY : EASY_SURFACE, color: isDel ? "#FFFFFF" : EASY_INK }}
              >
                <Truck className="h-6 w-6" strokeWidth={2} />
              </div>
              <div>
                <h2 className="m-0 text-[19px] font-extrabold" style={{ color: isDel ? EASY_BERRY : EASY_INK }}>
                  توصيل للمنزل
                </h2>
                <p className="m-0 mt-1 text-[15px] font-medium leading-relaxed" style={{ color: EASY_MUTED }}>
                  نوصل للدمام، الخبر، والظهران حسب الموعد المختار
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
          className="cursor-pointer rounded-[18px] p-4 transition-all"
          style={{
            background: isPickup ? EASY_BLUSH : EASY_CARD,
            border: isPickup ? `2.5px solid ${EASY_BERRY}` : `1.5px solid ${EASY_BORDER}`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 text-start">
              <div
                className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-[14px]"
                style={{ background: isPickup ? EASY_BERRY : EASY_SURFACE, color: isPickup ? "#FFFFFF" : EASY_INK }}
              >
                <ShoppingBag className="h-6 w-6" strokeWidth={2} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="m-0 text-[19px] font-extrabold" style={{ color: isPickup ? EASY_BERRY : EASY_INK }}>
                    استلام من المحل
                  </h2>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[13px] font-extrabold"
                    style={{ background: EASY_GREEN_SOFT, color: EASY_GREEN }}
                  >
                    مجاني
                  </span>
                </div>
                <p className="m-0 mt-1 text-[15px] font-medium leading-relaxed" style={{ color: EASY_MUTED }}>
                  بدون رسوم توصيل — تستلم طلبك جاهز في موعدك
                </p>
              </div>
            </div>
            {renderCheck(isPickup)}
          </div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t-[1.5px] px-4 pt-3"
        style={{
          borderColor: EASY_BORDER,
          background: EASY_CARD,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <button
          type="button"
          onClick={() => onSelectFulfillment(isPickup ? "pickup" : "delivery")}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[16px] border-none text-[18px] font-extrabold text-white"
          style={{ background: EASY_BERRY }}
        >
          الاستمرار <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function EasyDetailsScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: EASY_CANVAS }}>
      <EasyStepHeader step={2} onBack={onBack} />
      <div className="flex-shrink-0 px-4 pb-1 pt-4 text-start">
        <h1 className="m-0 text-[24px] font-extrabold leading-tight" style={{ color: EASY_INK }}>
          أدخل تفاصيل الطلب
        </h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-3">
        {!isPickup ? (
          <div ref={areaSectionRef} className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => setZonePickerOpen((v) => !v)}
              aria-expanded={zonePickerOpen}
              disabled={loadingDeliveryAreas || deliveryUnavailable}
              className="flex min-h-[70px] w-full items-center justify-between gap-3 rounded-[16px] bg-white px-4 py-3 text-start disabled:opacity-60"
              style={{
                border: areaError
                  ? `2.5px solid ${EASY_ERROR}`
                  : selectedArea
                    ? `2.5px solid ${EASY_BERRY}`
                    : `1.5px solid ${EASY_BORDER}`,
              }}
            >
              <div className="flex items-center gap-3">
                <MapPin className="h-6 w-6 flex-shrink-0" strokeWidth={2} style={{ color: selectedArea ? EASY_BERRY : EASY_INK }} />
                <div>
                  <span className="block text-[13.5px] font-bold" style={{ color: EASY_MUTED }}>
                    منطقة التوصيل
                  </span>
                  <span className="mt-0.5 block text-[17px] font-extrabold" style={{ color: selectedArea ? EASY_INK : EASY_MUTED }}>
                    {selectedArea?.name ?? "اضغط لاختيار منطقة التوصيل"}
                  </span>
                </div>
              </div>
              <ChevronLeft
                className="h-6 w-6 flex-shrink-0 transition-transform"
                style={{ color: EASY_INK, transform: zonePickerOpen ? "rotate(-90deg)" : "none" }}
              />
            </button>

            {loadingDeliveryAreas ? (
              <p role="status" className="m-0 px-1 text-start text-[15px] font-bold" style={{ color: EASY_MUTED }}>
                جاري تحميل مناطق التوصيل…
              </p>
            ) : null}

            {selectedArea ? (
              <p
                role="status"
                className="m-0 flex items-center justify-between rounded-[14px] px-4 py-3 text-[16px] font-bold"
                style={{ background: EASY_SURFACE, border: `1.5px solid ${EASY_BORDER}`, color: EASY_INK }}
              >
                <span>رسوم التوصيل</span>
                <PriceWithRiyalLogo value={deliveryFee} className="text-[17px] font-extrabold text-[#A82B52]" />
              </p>
            ) : null}

            {deliveryUnavailable ? (
              <div
                className="rounded-[16px] p-4 text-start text-[15.5px]"
                style={{ background: EASY_SURFACE, border: `1.5px solid ${EASY_BORDER}`, color: EASY_INK }}
              >
                <p className="m-0 font-extrabold">التوصيل غير متاح حاليًا</p>
                {!loadingSchedule && earliestSlotLabel ? (
                  <button
                    type="button"
                    onClick={() => onSelectFulfillment("pickup")}
                    className="mt-3 inline-flex min-h-12 items-center rounded-[12px] border-none px-5 text-[16px] font-extrabold text-white"
                    style={{ background: EASY_BERRY }}
                  >
                    الاستلام من المحل
                  </button>
                ) : null}
              </div>
            ) : null}

            {areaError ? (
              <p className="m-0 px-1 text-start text-[14.5px] font-bold" style={{ color: EASY_ERROR }}>
                {areaError}
              </p>
            ) : null}

            {zonePickerOpen ? (
              <div
                className="max-h-[260px] overflow-y-auto rounded-[16px] bg-white"
                style={{ border: `2px solid ${EASY_BORDER}` }}
              >
                {deliveryAreas.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => {
                      onPickArea(area.name)
                      setZonePickerOpen(false)
                    }}
                    className="flex min-h-14 w-full items-center justify-between border-0 border-b px-4 py-3.5 text-start"
                    style={{
                      borderColor: EASY_BORDER,
                      background: selectedArea?.id === area.id ? EASY_BLUSH : EASY_CARD,
                    }}
                  >
                    <span className="text-[16.5px] font-bold" style={{ color: selectedArea?.id === area.id ? EASY_BERRY : EASY_INK }}>
                      {area.name}
                    </span>
                    <PriceWithRiyalLogo value={area.price} className="text-[16px] font-extrabold text-[#A82B52]" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Schedule + Large 1-Tap Nearest Slot */}
        <div ref={scheduleSectionRef} className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onOpenSchedulePicker}
            disabled={loadingSchedule || !earliestSlotLabel}
            className="flex min-h-[70px] w-full items-center justify-between gap-3 rounded-[16px] bg-white px-4 py-3 text-start disabled:opacity-60"
            style={{
              border: scheduleError
                ? `2.5px solid ${EASY_ERROR}`
                : scheduledTime
                  ? `2.5px solid ${EASY_BERRY}`
                  : `1.5px solid ${EASY_BORDER}`,
            }}
          >
            <div className="flex items-center gap-3">
              <CalendarDays className="h-6 w-6 flex-shrink-0" strokeWidth={2} style={{ color: scheduledTime ? EASY_BERRY : EASY_INK }} />
              <div>
                <span className="block text-[13.5px] font-bold" style={{ color: EASY_MUTED }}>
                  {isPickup ? "موعد الاستلام" : "موعد التوصيل"}
                </span>
                <span className="mt-0.5 block text-[17px] font-extrabold" style={{ color: scheduledTime ? EASY_INK : EASY_MUTED }}>
                  {scheduledTime || "اضغط لاختيار الموعد المناسب"}
                </span>
              </div>
            </div>
            <ChevronLeft className="h-6 w-6 flex-shrink-0" style={{ color: EASY_INK }} />
          </button>

          {canShowSchedule ? (
            loadingSchedule ? (
              <p role="status" className="m-0 px-1 text-start text-[15px] font-bold" style={{ color: EASY_MUTED }}>
                جاري التحقق من المواعيد…
              </p>
            ) : earliestSlotLabel ? (
              <div
                role="status"
                className="flex flex-col gap-2.5 rounded-[16px] p-4"
                style={{ background: EASY_GREEN_SOFT, border: `1.5px solid ${EASY_GREEN}` }}
              >
                <div className="flex items-start gap-2 text-start">
                  <Sparkles className="mt-0.5 h-5 w-5 flex-shrink-0" style={{ color: EASY_GREEN }} aria-hidden="true" />
                  <span className="text-[15px] font-extrabold leading-snug" style={{ color: EASY_GREEN }}>
                    {isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: {earliestSlotLabel}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onScheduleChange(earliestSlotLabel)}
                  className="flex min-h-12 w-full items-center justify-center rounded-[12px] border-none px-4 text-[15.5px] font-extrabold text-white"
                  style={{ background: isEarliestSelected ? EASY_INK : EASY_GREEN }}
                >
                  {isEarliestSelected ? "تم اختيار أقرب موعد ✓" : "اختر هذا الموعد بضغطة واحدة"}
                </button>
              </div>
            ) : (
              <p role="status" className="m-0 px-1 text-start text-[15px] font-bold" style={{ color: EASY_ERROR }}>
                لا توجد مواعيد متاحة حاليًا
              </p>
            )
          ) : null}

          {scheduleError ? (
            <p className="m-0 px-1 text-start text-[14.5px] font-bold" style={{ color: EASY_ERROR }}>
              {scheduleError}
            </p>
          ) : null}
          {canShowSchedule && !loadingSchedule && earliestSlotLabel ? (
            <p className="m-0 px-1 text-start text-[14px] font-medium" style={{ color: EASY_MUTED }}>
              {deliveryAccuracyText}
            </p>
          ) : null}
        </div>

        {/* High-Contrast Light Contact Card */}
        <div
          ref={detailsSectionRef}
          className="flex flex-col gap-4 rounded-[18px] bg-white p-4"
          style={{ border: `1.5px solid ${EASY_BORDER}` }}
        >
          <span className="text-start text-[16px] font-extrabold" style={{ color: EASY_INK }}>
            بيانات التواصل
          </span>

          <div>
            <label htmlFor="checkout-name" className="mb-1.5 block text-start text-[16px] font-bold" style={{ color: EASY_INK }}>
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
              placeholder="اكتب اسمك هنا"
              className="h-14 w-full rounded-[14px] bg-[#FFFDF9] px-4 text-start text-[18px] font-medium outline-none focus:bg-white"
              style={{
                color: EASY_INK,
                border: nameError ? `2px solid ${EASY_ERROR}` : `1.5px solid ${EASY_BORDER}`,
              }}
            />
            {nameError ? (
              <p id="checkout-name-error" className="m-0 mt-1.5 text-start text-[14.5px] font-bold" style={{ color: EASY_ERROR }}>
                {nameError}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="checkout-phone" className="mb-1.5 block text-start text-[16px] font-bold" style={{ color: EASY_INK }}>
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
              className="h-14 w-full rounded-[14px] bg-[#FFFDF9] px-4 text-start text-[18px] font-medium tabular-nums outline-none focus:bg-white"
              style={{
                color: EASY_INK,
                border: phoneError ? `2px solid ${EASY_ERROR}` : `1.5px solid ${EASY_BORDER}`,
              }}
            />
            {phoneError ? (
              <p id="checkout-phone-error" className="m-0 mt-1.5 text-start text-[14.5px] font-bold" style={{ color: EASY_ERROR }}>
                {phoneError}
              </p>
            ) : null}
          </div>
        </div>

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-[14.5px] font-bold" style={{ color: EASY_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t-[1.5px] px-4 pt-3"
        style={{
          borderColor: EASY_BORDER,
          background: EASY_CARD,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <button
          type="button"
          onClick={onGoToReview}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[16px] border-none text-[18px] font-extrabold text-white"
          style={{ background: EASY_BERRY }}
        >
          مراجعة الطلب <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  )
}

function EasyOrderSummary({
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
      className="flex flex-col gap-3.5 rounded-[18px] bg-white p-5"
      style={{ border: `1.5px solid ${EASY_BORDER}` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[18px] font-extrabold" style={{ color: EASY_INK }}>
          ملخص السلة
        </span>
        <span
          className="rounded-full px-3 py-1 text-[13.5px] font-bold tabular-nums"
          style={{ background: EASY_SURFACE, color: EASY_INK }}
        >
          {items.length} أصناف
        </span>
      </div>

      <div className="space-y-3.5 pt-1">
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3">
              <div className="min-w-0 text-start">
                <p className="m-0 text-[16.5px] font-bold" style={{ color: EASY_INK }}>
                  {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                </p>
                {selections ? (
                  <p className="mb-0 mt-1 text-[14px] font-medium leading-relaxed" style={{ color: EASY_MUTED }}>
                    {selections}
                  </p>
                ) : null}
              </div>
              <PriceWithRiyalLogo
                value={item.price * item.quantity}
                className="shrink-0 text-[16.5px] font-extrabold text-[#111111]"
              />
            </div>
          )
        })}
      </div>

      <div className="my-1 h-[1.5px]" style={{ background: EASY_BORDER }} />

      <div className="space-y-2.5 text-[16px] font-medium">
        <div className="flex items-center justify-between">
          <span style={{ color: EASY_INK }}>المجموع الفرعي</span>
          <PriceWithRiyalLogo value={totalPrice} className="font-bold text-[#111111]" />
        </div>
        <div className="flex items-center justify-between">
          <span style={{ color: EASY_INK }}>رسوم التوصيل</span>
          {isPickup ? (
            <span className="font-extrabold" style={{ color: EASY_GREEN }}>
              مجاني
            </span>
          ) : deliveryFee > 0 ? (
            <PriceWithRiyalLogo value={deliveryFee} className="font-bold text-[#111111]" />
          ) : (
            <span style={{ color: EASY_MUTED }}>حسب المنطقة</span>
          )}
        </div>
        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: EASY_INK }}>الخصم</span>
            <span className="font-extrabold" style={{ color: EASY_GREEN }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-1 h-[1.5px]" style={{ background: EASY_BORDER }} />

      <div className="flex items-center justify-between">
        <span className="text-[19px] font-extrabold" style={{ color: EASY_INK }}>
          {isFinalTotalReady ? "الإجمالي" : "المجموع قبل التوصيل"}
        </span>
        <span className="text-[23px] font-extrabold" style={{ color: EASY_BERRY }}>
          {isFinalTotalReady ? <PriceWithRiyalLogo value={grandTotal} /> : <PriceWithRiyalLogo value={totalPrice} />}
        </span>
      </div>
    </div>
  )
}

function EasyReviewScreen(props: DeliveryFlowEditorialProps & { onBack: () => void }) {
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

  return (
    <div className="absolute inset-0 flex flex-col motion-safe:animate-fade-in" style={{ background: EASY_CANVAS }}>
      <EasyStepHeader step={3} onBack={onBack} />
      <div className="flex-shrink-0 px-4 pb-1 pt-4 text-start">
        <h1 className="m-0 text-[24px] font-extrabold leading-tight" style={{ color: EASY_INK }}>
          راجع طلبك قبل الإرسال
        </h1>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 py-3">
        <div
          className="flex flex-col gap-2.5 rounded-[18px] bg-white p-4 text-start"
          style={{ border: `1.5px solid ${EASY_BORDER}` }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {isPickup ? (
                <ShoppingBag className="h-5 w-5" strokeWidth={2} style={{ color: EASY_BERRY }} />
              ) : (
                <Truck className="h-5 w-5" strokeWidth={2} style={{ color: EASY_BERRY }} />
              )}
              <span className="text-[17px] font-extrabold" style={{ color: EASY_INK }}>
                {methodSummary}
              </span>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="min-h-10 rounded-[10px] px-3 text-[14px] font-bold"
              style={{ background: EASY_SURFACE, border: `1.5px solid ${EASY_BORDER}`, color: EASY_INK }}
            >
              تعديل
            </button>
          </div>
          <div className="text-[15.5px] font-medium" style={{ color: EASY_MUTED }}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold" style={{ color: EASY_INK }}>
                {deliveryInfo.name || "بدون اسم"}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="tabular-nums font-bold" style={{ color: EASY_INK }}>
                {deliveryInfo.phone || "بدون رقم"}
              </span>
            </div>
            <p className="m-0 mt-1.5 font-bold" style={{ color: EASY_INK }}>
              {deliveryInfo.scheduledTime || "لم يُحدَّد موعد بعد"}
            </p>
          </div>
        </div>

        <div className="md:hidden">
          <EasyOrderSummary {...props} />
        </div>

        <div
          className="flex flex-col gap-3 rounded-[18px] bg-white p-4"
          style={{ border: `1.5px solid ${EASY_BORDER}` }}
        >
          <div className="flex items-center gap-2 text-start">
            <Tag className="h-5 w-5" strokeWidth={2} style={{ color: EASY_BERRY }} aria-hidden="true" />
            <span className="text-[16px] font-extrabold" style={{ color: EASY_INK }}>
              هل لديك كود خصم؟ (اختياري)
            </span>
          </div>

          {appliedCouponCode ? (
            <div
              className="flex items-center justify-between rounded-[14px] px-4 py-2.5"
              style={{ background: EASY_GREEN_SOFT, border: `1.5px solid ${EASY_GREEN}` }}
            >
              <span dir="ltr" className="text-[16px] font-extrabold tabular-nums" style={{ color: EASY_GREEN }}>
                {appliedCouponCode} ✓
              </span>
              <button
                type="button"
                onClick={onClearCoupon}
                className="min-h-11 rounded-[10px] border-none bg-transparent px-3 text-[14.5px] font-extrabold underline"
                style={{ color: EASY_GREEN }}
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
                className="h-12 min-w-0 flex-1 rounded-[12px] bg-[#FFFDF9] px-3.5 text-start text-[17px] font-medium uppercase tabular-nums outline-none"
                style={{ color: EASY_INK, border: `1.5px solid ${EASY_BORDER}` }}
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className="flex h-12 flex-shrink-0 items-center justify-center rounded-[12px] border-none px-5 text-[15.5px] font-extrabold text-white"
                style={{ background: EASY_INK }}
              >
                تطبيق
              </button>
            </div>
          )}
          {couponStatus ? (
            <p
              className="m-0 text-start text-[14.5px] font-bold"
              style={{
                color: couponStatusTone === "success" ? EASY_GREEN : couponStatusTone === "error" ? EASY_ERROR : EASY_MUTED,
              }}
            >
              {couponStatus}
            </p>
          ) : null}
        </div>

        {checkoutIssue ? (
          <div
            className="rounded-[16px] p-4 text-start"
            style={{ background: EASY_ERROR_SOFT, border: `1.5px solid ${EASY_ERROR}`, color: EASY_ERROR }}
          >
            <p className="m-0 text-[15px] font-bold leading-relaxed">{checkoutIssue.message}</p>
            <button
              type="button"
              onClick={onDismissCheckoutIssue}
              className="mt-2 min-h-10 border-none bg-transparent p-0 text-[14.5px] font-extrabold underline"
              style={{ color: EASY_ERROR }}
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
            className="flex min-h-14 items-center justify-center rounded-[16px] px-4 py-3 text-[17px] font-extrabold no-underline"
            style={{ background: EASY_GREEN_SOFT, color: EASY_GREEN, border: `2px solid ${EASY_GREEN}` }}
          >
            فتح واتساب يدويًا
          </a>
        ) : null}

        {missingCheckoutSteps.length > 0 ? (
          <p className="m-0 px-1 text-start text-[14.5px] font-bold" style={{ color: EASY_MUTED }}>
            أكمل هذه البيانات أولًا: {missingCheckoutSteps.join("، ")}
          </p>
        ) : null}
      </div>

      <div
        className="flex-shrink-0 border-t-[1.5px] px-4 pt-2.5"
        style={{
          borderColor: EASY_BORDER,
          background: EASY_CARD,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <p id="checkout-whatsapp-instructions" className="mb-2 text-center text-[14.5px] font-bold" style={{ color: EASY_MUTED }}>
          اضغط «إرسال» داخل واتساب لإتمام الطلب.
        </p>
        <button
          type="button"
          onClick={onConfirmOrder}
          aria-describedby="checkout-whatsapp-instructions"
          disabled={isSubmitting}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[16px] border-none text-[18px] font-extrabold text-white disabled:opacity-60"
          style={{ background: EASY_GREEN }}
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
    <div dir="rtl" className="min-h-0 flex-1" style={{ background: EASY_CANVAS, fontFamily: EASY_FONT }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[420px] rounded-[16px] px-4 py-3.5 text-center text-[15.5px] font-bold text-white shadow-lg motion-safe:animate-fade-in"
          style={{ background: EASY_INK, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <div className="mx-auto h-full max-w-[500px] md:grid md:max-w-5xl md:grid-cols-[3fr_2fr] md:gap-8 md:px-6">
        <div className="relative h-full min-w-0 overflow-hidden">
          {phase === "fulfillment" ? (
            <EasyFulfillmentScreen isPickup={props.isPickup} onSelectFulfillment={handleSelectFulfillment} />
          ) : props.step === 2 ? (
            <EasyDetailsScreen {...props} onBack={() => setPhase("fulfillment")} />
          ) : (
            <EasyReviewScreen {...props} onBack={props.onGoToDetails} />
          )}
        </div>

        <aside aria-label="ملخص الطلب" className="hidden md:block md:max-h-full md:overflow-auto md:pt-12">
          <EasyOrderSummary {...props} />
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

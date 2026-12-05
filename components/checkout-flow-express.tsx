"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
} from "lucide-react"
import { TimePicker } from "@/components/time-picker"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { formatOrderSelections } from "@/lib/data"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useMenuReturnHref } from "@/lib/menu-return"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

// Locked Warm Amal 60-30-10 Palette + Apple-Clean 1-Step Express Architecture
const FONT_BODY = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'
const FONT_HEADING = "var(--font-thmanyah-serif-text), var(--font-tajawal), serif"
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

function ExpressReceiptCard({
  isPickup,
  items,
  totalPrice,
  deliveryFee,
  totalDiscount,
  grandTotal,
  isFinalTotalReady,
  couponInput,
  onCouponInputChange,
  onApplyCoupon,
  onClearCoupon,
  appliedCouponCode,
  couponStatus,
  couponStatusTone,
}: DeliveryFlowEditorialProps) {
  const [couponOpen, setCouponOpen] = useState(Boolean(appliedCouponCode || couponStatus))

  useEffect(() => {
    if (appliedCouponCode || couponStatus) setCouponOpen(true)
  }, [appliedCouponCode, couponStatus])

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <section
      aria-label="ملخص الطلب"
      className="rounded-[20px] bg-white p-5"
      style={{ boxShadow: "0 2px 16px rgba(26,23,24,0.035)" }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-[16px] font-bold" style={{ color: INK }}>
          ملخص الطلب
        </h2>
        <span
          className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums"
          style={{ background: SAND, color: MUTED }}
        >
          {totalCount} أصناف
        </span>
      </div>

      {/* Items List — RTL: title anchored start, price anchored end */}
      <div className="mt-4 divide-y" style={{ borderColor: LINE }}>
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 text-start">
                <p className="m-0 text-[14.5px] font-semibold leading-snug" style={{ color: INK }}>
                  {item.name}
                  {item.quantity > 1 ? (
                    <span className="ms-1.5 text-[13px] font-bold tabular-nums" style={{ color: BERRY }}>
                      × {item.quantity}
                    </span>
                  ) : null}
                </p>
                {selections ? (
                  <p className="m-0 mt-1 text-[12px] leading-relaxed" style={{ color: MUTED }}>
                    {selections}
                  </p>
                ) : null}
              </div>
              <span className="flex-shrink-0 text-[14.5px] font-semibold tabular-nums" style={{ color: INK }}>
                <PriceWithRiyalLogo value={item.price * item.quantity} />
              </span>
            </div>
          )
        })}
      </div>

      <div className="my-4 h-px" style={{ background: LINE }} />

      {/* Compact Collapsible Coupon Row */}
      <div className="mb-4">
        {appliedCouponCode ? (
          <div
            className="flex items-center justify-between rounded-xl px-3.5 py-2"
            style={{ background: GREEN_SOFT }}
          >
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4" style={{ color: GREEN }} aria-hidden="true" />
              <span dir="ltr" className="text-[13.5px] font-bold tabular-nums" style={{ color: GREEN }}>
                {appliedCouponCode} ✓
              </span>
            </div>
            <button
              type="button"
              onClick={onClearCoupon}
              className="min-h-11 border-none bg-transparent px-2 text-[12.5px] font-semibold underline"
              style={{ color: GREEN }}
            >
              إزالة
            </button>
          </div>
        ) : couponOpen ? (
          <div className="space-y-2">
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
                className="h-11 min-w-0 flex-1 rounded-xl px-3.5 text-start text-base font-normal uppercase tabular-nums outline-none"
                style={{ background: CANVAS, color: INK, border: `1px solid ${LINE}` }}
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className="flex h-11 flex-shrink-0 items-center justify-center rounded-xl border-none px-4 text-[14px] font-semibold text-white"
                style={{ background: INK }}
              >
                تطبيق
              </button>
            </div>
            {couponStatus ? (
              <p
                className="m-0 text-start text-[12px] font-medium"
                style={{
                  color:
                    couponStatusTone === "success"
                      ? GREEN
                      : couponStatusTone === "error"
                        ? ERROR
                        : MUTED,
                }}
              >
                {couponStatus}
              </p>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCouponOpen(true)}
            className="flex min-h-11 w-full items-center justify-between rounded-xl border-none px-3.5 text-start text-[13.5px] font-semibold"
            style={{ background: CANVAS, color: MUTED }}
          >
            <span className="flex items-center gap-2">
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>لديك كود خصم؟</span>
            </span>
            <span style={{ color: BERRY }}>إضافة +</span>
          </button>
        )}
      </div>

      {/* Price Breakdown */}
      <div className="space-y-2 text-[14px]">
        <div className="flex items-center justify-between">
          <span style={{ color: MUTED }}>المجموع الفرعي</span>
          <span className="font-semibold tabular-nums" style={{ color: INK }}>
            <PriceWithRiyalLogo value={totalPrice} />
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span style={{ color: MUTED }}>التوصيل</span>
          {isPickup ? (
            <span className="font-semibold" style={{ color: GREEN }}>
              مجاني
            </span>
          ) : deliveryFee > 0 ? (
            <span className="font-semibold tabular-nums" style={{ color: INK }}>
              <PriceWithRiyalLogo value={deliveryFee} />
            </span>
          ) : (
            <span style={{ color: MUTED }}>اختر المنطقة</span>
          )}
        </div>

        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: MUTED }}>الخصم</span>
            <span className="font-semibold tabular-nums" style={{ color: GREEN }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-3.5 h-px" style={{ background: LINE }} />

      <div className="flex items-center justify-between">
        <span className="text-[16px] font-bold" style={{ color: INK }}>
          {isFinalTotalReady ? "الإجمالي النهائي" : "المجموع قبل التوصيل"}
        </span>
        <span className="text-[21px] font-bold tabular-nums" style={{ color: INK }}>
          <PriceWithRiyalLogo value={isFinalTotalReady ? grandTotal : totalPrice} />
        </span>
      </div>
    </section>
  )
}

export function CheckoutFlowExpress(props: DeliveryFlowEditorialProps) {
  const {
    isPickup,
    onSelectFulfillment,
    deliveryInfo,
    onNameChange,
    onPhoneChange,
    nameError,
    phoneError,
    deliveryAreas,
    loadingDeliveryAreas,
    selectedArea,
    onPickArea,
    areaError,
    scheduledTime,
    scheduleDays,
    loadingSchedule,
    onScheduleChange,
    minimumLeadTimeMinutes,
    closedDates,
    windows,
    schedulePickerOpenSignal,
    onOpenSchedulePicker,
    deliveryAccuracyText,
    scheduleError,
    areaSectionRef,
    scheduleSectionRef,
    detailsSectionRef,
    missingCheckoutSteps,
    actionFeedback,
    items,
    totalPrice,
    deliveryFee,
    grandTotal,
    isFinalTotalReady,
    onConfirmOrder,
    isSubmitting,
    checkoutButtonLabel,
    manualWhatsAppUrl,
    checkoutIssue,
    onDismissCheckoutIssue,
  } = props

  const menuReturnHref = useMenuReturnHref()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const firstDay = scheduleDays[0]
  const earliestSlotLabel =
    firstDay && firstDay.slots[0]
      ? `${firstDay.dayLabel} ${firstDay.dateLabel} - ${firstDay.slots[0]}`
      : null
  const isEarliestSelected = Boolean(earliestSlotLabel && scheduledTime === earliestSlotLabel)
  const deliveryUnavailable = !loadingDeliveryAreas && deliveryAreas.length === 0
  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <div
      dir="rtl"
      className="flex min-h-0 flex-1 flex-col"
      style={{ background: CANVAS, color: INK, fontFamily: FONT_BODY }}
    >
      {/* Floating Action Feedback Toast */}
      {actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[380px] rounded-[14px] px-4 py-3 text-center text-[13.5px] font-semibold text-white shadow-lg motion-safe:animate-fade-in"
          style={{ background: INK, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {actionFeedback}
        </div>
      ) : null}

      {/* Ultra-Clean 1-Step Top Header (Zero Step Counters!) */}
      <header
        className="flex h-13 flex-shrink-0 items-center justify-between gap-3 border-b px-4 py-2 backdrop-blur-xl"
        style={{ background: "rgba(250,248,245,0.92)", borderColor: LINE }}
      >
        <div className="flex items-center gap-1.5">
          <Link
            href={menuReturnHref}
            aria-label="العودة للقائمة"
            className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full no-underline"
            style={{ color: INK }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </Link>
          <h1
            className="m-0 text-[20px] font-bold"
            style={{ color: INK, fontFamily: FONT_HEADING }}
          >
            إتمام الطلب
          </h1>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums"
          style={{ background: SURFACE, color: MUTED, border: `1px solid ${LINE}` }}
        >
          <ShoppingBag className="h-3.5 w-3.5" style={{ color: BERRY }} aria-hidden="true" />
          <span>{totalQty} أصناف</span>
        </span>
      </header>

      {/* Single Scrollable Checkout Canvas — Everything Visible in One Step */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-4xl px-4 pb-8 pt-4 md:grid md:grid-cols-[1.35fr_1fr] md:items-start md:gap-6">
          {/* Primary Column: Fulfillment + Area + Schedule + Contact */}
          <div className="space-y-4">
            {/* Card 1: Fulfillment Mode + Area + 1-Tap Time Slot */}
            <section
              className="space-y-4 rounded-[20px] bg-white p-5"
              style={{ boxShadow: "0 2px 16px rgba(26,23,24,0.035)" }}
            >
              <div>
                <h2 className="m-0 mb-3 text-[15.5px] font-bold" style={{ color: INK }}>
                  طريقة الاستلام
                </h2>

                <div
                  role="radiogroup"
                  aria-label="طريقة الاستلام"
                  className="grid grid-cols-2 gap-3"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!isPickup}
                    onClick={() => onSelectFulfillment("delivery")}
                    className="flex min-h-[68px] flex-col items-start justify-center gap-1 rounded-xl px-3.5 py-3 text-start transition-all"
                    style={{
                      background: !isPickup ? BLUSH : SURFACE,
                      border: !isPickup ? `1.5px solid ${BERRY}` : `1px solid ${LINE}`,
                      color: INK,
                    }}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Truck className="h-5 w-5" strokeWidth={1.8} style={{ color: !isPickup ? BERRY : INK }} />
                      {!isPickup ? (
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                          style={{ background: BERRY }}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[14.5px] font-bold" style={{ color: !isPickup ? BERRY : INK }}>
                      توصيل للمنزل
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={isPickup}
                    onClick={() => onSelectFulfillment("pickup")}
                    className="flex min-h-[68px] flex-col items-start justify-center gap-1 rounded-xl px-3.5 py-3 text-start transition-all"
                    style={{
                      background: isPickup ? BLUSH : SURFACE,
                      border: isPickup ? `1.5px solid ${BERRY}` : `1px solid ${LINE}`,
                      color: INK,
                    }}
                  >
                    <div className="flex w-full items-center justify-between">
                      <ShoppingBag className="h-5 w-5" strokeWidth={1.8} style={{ color: isPickup ? BERRY : INK }} />
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                        style={{ background: GREEN_SOFT, color: GREEN }}
                      >
                        مجاني
                      </span>
                    </div>
                    <span className="text-[14.5px] font-bold" style={{ color: isPickup ? BERRY : INK }}>
                      استلام من المحل
                    </span>
                  </button>
                </div>
              </div>

              {/* 1-Tap Eastern Province Delivery Zones (Visible immediately for delivery) */}
              {!isPickup ? (
                <div ref={areaSectionRef} className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-bold" style={{ color: INK }}>
                      <MapPin className="h-4 w-4" style={{ color: BERRY }} aria-hidden="true" />
                      <span>منطقة التوصيل</span>
                    </span>
                    {selectedArea ? (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[12px] font-bold tabular-nums"
                        style={{ background: SAND, color: INK }}
                      >
                        <PriceWithRiyalLogo value={deliveryFee} />
                      </span>
                    ) : null}
                  </div>

                  {loadingDeliveryAreas ? (
                    <p role="status" className="m-0 text-start text-[13px]" style={{ color: MUTED }}>
                      جاري تحميل المناطق…
                    </p>
                  ) : deliveryUnavailable ? (
                    <div className="rounded-xl p-3.5 text-start text-[13px]" style={{ background: CANVAS }}>
                      <p className="m-0 font-semibold" style={{ color: INK }}>
                        التوصيل غير متاح حاليًا
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectFulfillment("pickup")}
                        className="mt-2 inline-flex min-h-11 items-center rounded-xl border-none px-4 text-[13px] font-bold text-white"
                        style={{ background: INK }}
                      >
                        التحويل للاستلام من المحل
                      </button>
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
                            className="flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-start transition-all"
                            style={{
                              background: active ? BLUSH : CANVAS,
                              border: active ? `1.5px solid ${BERRY}` : `1px solid ${LINE}`,
                            }}
                          >
                            <span
                              className="truncate text-[13.5px] font-semibold"
                              style={{ color: active ? BERRY : INK }}
                            >
                              {area.name}
                            </span>
                            <span
                              className="flex-shrink-0 text-[12.5px] font-bold tabular-nums"
                              style={{ color: active ? BERRY : MUTED }}
                            >
                              <PriceWithRiyalLogo value={area.price} />
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {areaError ? (
                    <p className="m-0 text-start text-[12px] font-semibold" style={{ color: ERROR }}>
                      {areaError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="h-px" style={{ background: LINE }} />

              {/* Schedule Picker + 1-Tap Nearest Slot */}
              <div ref={scheduleSectionRef} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[13.5px] font-bold" style={{ color: INK }}>
                    <CalendarDays className="h-4 w-4" style={{ color: BERRY }} aria-hidden="true" />
                    <span>{isPickup ? "موعد الاستلام" : "موعد التوصيل"}</span>
                  </span>
                </div>

                {/* 1-Tap Nearest Available Slot Pill */}
                {loadingSchedule ? (
                  <p role="status" className="m-0 text-start text-[13px]" style={{ color: MUTED }}>
                    جاري التحقق من المواعيد…
                  </p>
                ) : earliestSlotLabel ? (
                  <div
                    role="status"
                    className="flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5"
                    style={{ background: GREEN_SOFT }}
                  >
                    <div className="flex min-w-0 items-center gap-2 text-start">
                      <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: GREEN }} aria-hidden="true" />
                      <span className="text-[12.5px] font-semibold leading-snug" style={{ color: GREEN }}>
                        أقرب موعد: {earliestSlotLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onScheduleChange(earliestSlotLabel)}
                      className="flex min-h-9 flex-shrink-0 items-center rounded-full border-none px-3.5 text-[12px] font-bold text-white"
                      style={{ background: isEarliestSelected ? INK : GREEN }}
                    >
                      {isEarliestSelected ? "تم ✓" : "اختر"}
                    </button>
                  </div>
                ) : (
                  <p role="status" className="m-0 text-start text-[13px] font-semibold" style={{ color: ERROR }}>
                    لا توجد مواعيد متاحة حاليًا
                  </p>
                )}

                <button
                  type="button"
                  onClick={onOpenSchedulePicker}
                  disabled={loadingSchedule || !earliestSlotLabel}
                  className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition-all disabled:opacity-55"
                  style={{
                    background: scheduledTime ? BLUSH : SURFACE,
                    border: scheduleError
                      ? `1.5px solid ${ERROR}`
                      : scheduledTime
                        ? `1.5px solid ${BERRY}`
                        : `1px solid ${LINE}`,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11.5px]" style={{ color: MUTED }}>
                      {scheduledTime ? "الموعد المختار" : "أو اختر يومًا ووقتًا آخر"}
                    </span>
                    <span
                      className="mt-0.5 block truncate text-[14.5px] font-bold"
                      style={{ color: scheduledTime ? INK : MUTED }}
                    >
                      {scheduledTime || "فتح جدول المواعيد"}
                    </span>
                  </div>
                  <ChevronLeft className="h-4 w-4 flex-shrink-0" style={{ color: MUTED }} />
                </button>

                {scheduleError ? (
                  <p className="m-0 text-start text-[12px] font-semibold" style={{ color: ERROR }}>
                    {scheduleError}
                  </p>
                ) : (
                  <p className="m-0 text-start text-[12px]" style={{ color: MUTED }}>
                    {deliveryAccuracyText}
                  </p>
                )}
              </div>
            </section>

            {/* Card 2: Light-Theme Contact Form (16px inputs for iOS Safari) */}
            <section
              ref={detailsSectionRef}
              className="space-y-3.5 rounded-[20px] bg-white p-5"
              style={{ boxShadow: "0 2px 16px rgba(26,23,24,0.035)" }}
            >
              <h2 className="m-0 text-[15.5px] font-bold" style={{ color: INK }}>
                بياناتك
              </h2>

              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1.5 block text-start text-[13px] font-semibold"
                  style={{ color: INK }}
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
                  placeholder="الاسم الكامل"
                  className="h-12 w-full rounded-xl bg-white px-3.5 text-start text-base font-normal outline-none focus:ring-2 focus:ring-[#C23862]/25"
                  style={{
                    color: INK,
                    border: `1.5px solid ${nameError ? ERROR : LINE}`,
                  }}
                />
                {nameError ? (
                  <p id="checkout-name-error" className="m-0 mt-1 text-start text-[12px] font-semibold" style={{ color: ERROR }}>
                    {nameError}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="mb-1.5 block text-start text-[13px] font-semibold"
                  style={{ color: INK }}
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
                  className="h-12 w-full rounded-xl bg-white px-3.5 text-start text-base font-normal tabular-nums outline-none focus:ring-2 focus:ring-[#C23862]/25"
                  style={{
                    color: INK,
                    border: `1.5px solid ${phoneError ? ERROR : LINE}`,
                  }}
                />
                {phoneError ? (
                  <p id="checkout-phone-error" className="m-0 mt-1 text-start text-[12px] font-semibold" style={{ color: ERROR }}>
                    {phoneError}
                  </p>
                ) : null}
              </div>
            </section>

            {/* Mobile Order Summary + Coupon Card */}
            <div className="md:hidden">
              <ExpressReceiptCard {...props} />
            </div>

            {/* Checkout Alerts & Manual WhatsApp Fallback */}
            {checkoutIssue ? (
              <div
                className="rounded-[16px] p-4 text-start"
                style={{ background: "#FFF4ED", color: ERROR, border: "1px solid #F6D2BD" }}
              >
                <p className="m-0 text-[13px] font-semibold leading-relaxed">{checkoutIssue.message}</p>
                <button
                  type="button"
                  onClick={onDismissCheckoutIssue}
                  className="mt-1.5 min-h-9 border-none bg-transparent p-0 text-[12.5px] font-semibold underline"
                  style={{ color: ERROR }}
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
                className="flex min-h-12 items-center justify-center rounded-[14px] px-4 py-3 text-[14.5px] font-bold no-underline"
                style={{ background: GREEN_SOFT, color: GREEN }}
              >
                فتح واتساب يدويًا
              </a>
            ) : null}
          </div>

          {/* Desktop Sticky Receipt Aside */}
          <aside className="hidden md:sticky md:top-4 md:block">
            <ExpressReceiptCard {...props} />
          </aside>
        </div>
      </div>

      {/* Single Sticky 1-Tap Confirm Bottom Bar */}
      <div
        className="flex-shrink-0 border-t bg-white/95 px-4 pt-3 backdrop-blur-xl"
        style={{
          borderColor: LINE,
          paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="mx-auto max-w-4xl">
          <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px]">
            <p
              id="checkout-whatsapp-instructions"
              className="m-0 truncate"
              style={{ color: MUTED }}
            >
              {missingCheckoutSteps.length > 0
                ? `متبقي: ${missingCheckoutSteps.join("، ")}`
                : "اضغط «إرسال» داخل واتساب لإتمام الطلب."}
            </p>
            <span className="flex-shrink-0 text-[15px] font-bold tabular-nums" style={{ color: INK }}>
              <PriceWithRiyalLogo value={isFinalTotalReady ? grandTotal : totalPrice} />
            </span>
          </div>

          <button
            type="button"
            onClick={onConfirmOrder}
            aria-describedby="checkout-whatsapp-instructions"
            disabled={isSubmitting}
            className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-none text-[16px] font-bold text-white transition-opacity active:opacity-90 disabled:opacity-55"
            style={{ background: BERRY }}
          >
            <span>{checkoutButtonLabel}</span>
            {!isSubmitting ? (
              <>
                <span aria-hidden="true">·</span>
                <PriceWithRiyalLogo value={isFinalTotalReady ? grandTotal : totalPrice} />
              </>
            ) : null}
          </button>
        </div>
      </div>

      {/* Hidden Portal TimePicker Triggered on Demand */}
      {mounted
        ? createPortal(
            <div style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}>
              <TimePicker
                value={scheduledTime}
                onChange={onScheduleChange}
                minMinutes={minimumLeadTimeMinutes}
                required={true}
                closedDates={closedDates}
                scheduleDays={scheduleDays}
                windows={windows}
                openSignal={schedulePickerOpenSignal}
                hideTrigger
              />
            </div>,
            document.body
          )
        : null}
    </div>
  )
}

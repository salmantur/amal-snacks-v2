"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import {
  CalendarDays,
  Check,
  ChevronDown,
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

export type CheckoutVariationId = "hero" | "hero-bar" | "hero-full" | "hero-full-bar" | "story" | "atelier"

const FONT_APPLE =
  'var(--app-font-body, -apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif)'
const FONT_SERIF =
  'var(--app-font-heading, var(--font-thmanyah-serif-text), var(--font-tajawal), serif)'

function SharedTimePickerPortal(props: DeliveryFlowEditorialProps) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  return createPortal(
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
}

function getEarliestSlotLabel(scheduleDays: DeliveryFlowEditorialProps["scheduleDays"]) {
  const firstDay = scheduleDays[0]
  return firstDay && firstDay.slots[0]
    ? `${firstDay.dayLabel} ${firstDay.dateLabel} - ${firstDay.slots[0]}`
    : null
}

function SharedAreaSelect({
  props,
  bg,
  borderColor,
  activeBorderColor,
  ink,
  muted,
  radiusClass,
}: {
  props: DeliveryFlowEditorialProps
  bg: string
  borderColor: string
  activeBorderColor: string
  ink: string
  muted: string
  radiusClass: string
}) {
  const {
    deliveryAreas,
    loadingDeliveryAreas,
    selectedArea,
    onPickArea,
    onSelectFulfillment,
    areaError,
  } = props

  if (loadingDeliveryAreas) {
    return (
      <p role="status" className="m-0 text-start text-[13px]" style={{ color: muted }}>
        جاري تحميل مناطق التوصيل…
      </p>
    )
  }

  if (deliveryAreas.length === 0) {
    return (
      <div className={`p-3.5 text-start text-[13px] ${radiusClass}`} style={{ background: bg }}>
        <p className="m-0 font-semibold" style={{ color: ink }}>
          التوصيل غير متاح حاليًا
        </p>
        <button
          type="button"
          onClick={() => onSelectFulfillment("pickup")}
          className={`mt-2 inline-flex min-h-11 items-center border-none bg-[#C14334] px-4 text-[13px] font-bold text-white ${radiusClass}`}
        >
          الاستلام من المحل
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <select
          aria-label="منطقة التوصيل"
          value={selectedArea?.name ?? ""}
          onChange={(e) => {
            if (e.target.value) onPickArea(e.target.value)
          }}
          className={`h-12 w-full appearance-none pe-10 ps-3.5 text-base font-semibold outline-none transition-colors ${radiusClass}`}
          style={{
            background: bg,
            border: selectedArea ? `1.5px solid ${activeBorderColor}` : `1px solid ${borderColor}`,
            color: selectedArea ? ink : muted,
          }}
        >
          <option value="" disabled>
            اختر منطقة التوصيل...
          </option>
          {deliveryAreas.map((area) => (
            <option key={area.id} value={area.name}>
              {area.name} — {area.price} ر.س
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
          style={{ color: muted }}
          aria-hidden="true"
        />
      </div>
      {areaError ? (
        <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{areaError}</p>
      ) : null}
    </div>
  )
}

function SharedCouponBlock({
  props,
  surface,
  softSurface,
  line,
  ink,
  muted,
  accent,
  radiusClass,
}: {
  props: DeliveryFlowEditorialProps
  surface: string
  softSurface: string
  line: string
  ink: string
  muted: string
  accent: string
  radiusClass: string
}) {
  const {
    hasAvailableDiscountCodes = false,
    appliedCouponCode,
    couponInput,
    onCouponInputChange,
    onApplyCoupon,
    onClearCoupon,
    couponStatus,
    couponStatusTone,
  } = props

  const [open, setOpen] = useState(Boolean(appliedCouponCode || couponStatus))

  useEffect(() => {
    if (appliedCouponCode || couponStatus) setOpen(true)
  }, [appliedCouponCode, couponStatus])

  if (!hasAvailableDiscountCodes && !appliedCouponCode) return null

  return (
    <div>
      {appliedCouponCode ? (
        <div
          className={`flex items-center justify-between px-3.5 py-2 ${radiusClass}`}
          style={{ background: "#ECF6F0" }}
        >
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#1E6B45]" aria-hidden="true" />
            <span dir="ltr" className="text-[13.5px] font-bold tabular-nums text-[#1E6B45]">
              {appliedCouponCode} ✓
            </span>
          </div>
          <button
            type="button"
            onClick={onClearCoupon}
            className="min-h-11 border-none bg-transparent px-2 text-[12.5px] font-semibold text-[#1E6B45] underline"
          >
            إزالة
          </button>
        </div>
      ) : open ? (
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
              className={`h-11 min-w-0 flex-1 px-3.5 text-start text-base font-normal uppercase tabular-nums outline-none ${radiusClass}`}
              style={{ background: surface, color: ink, border: `1px solid ${line}` }}
            />
            <button
              type="button"
              onClick={onApplyCoupon}
              className={`flex h-11 flex-shrink-0 items-center justify-center border-none px-4 text-[14px] font-semibold text-white ${radiusClass}`}
              style={{ background: ink }}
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
                    ? "#1E6B45"
                    : couponStatusTone === "error"
                      ? "#C93400"
                      : muted,
              }}
            >
              {couponStatus}
            </p>
          ) : null}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`flex min-h-11 w-full items-center justify-between border-none px-3.5 text-start text-[13.5px] font-semibold ${radiusClass}`}
          style={{ background: softSurface, color: muted }}
        >
          <span className="flex items-center gap-2">
            <Tag className="h-4 w-4" aria-hidden="true" />
            <span>لديك كود خصم؟</span>
          </span>
          <span style={{ color: accent }}>إضافة +</span>
        </button>
      )}
    </div>
  )
}

function SharedIssuesBlock(props: DeliveryFlowEditorialProps, radiusClass: string) {
  return (
    <>
      {props.checkoutIssue ? (
        <div
          className={`p-4 text-start ${radiusClass}`}
          style={{ background: "#FFF4ED", color: "#C93400", border: "1px solid #F6D2BD" }}
        >
          <p className="m-0 text-[13px] font-semibold leading-relaxed">{props.checkoutIssue.message}</p>
          <button
            type="button"
            onClick={props.onDismissCheckoutIssue}
            className="mt-1.5 min-h-9 border-none bg-transparent p-0 text-[12.5px] font-semibold text-[#C93400] underline"
          >
            إخفاء التنبيه
          </button>
        </div>
      ) : null}

      {props.manualWhatsAppUrl ? (
        <a
          href={props.manualWhatsAppUrl}
          onClick={() => recordCheckoutEvent("whatsapp_manual_clicked")}
          target="_blank"
          rel="noopener noreferrer"
          className={`flex min-h-12 items-center justify-center bg-[#ECF6F0] px-4 py-3 text-[14.5px] font-bold text-[#1E6B45] no-underline ${radiusClass}`}
        >
          فتح واتساب يدويًا
        </a>
      ) : null}
    </>
  )
}

/* ============================================================================
   VARIATION 2: STEPPED (2-Step Guided Apple Checkout)
   ============================================================================ */
export function CheckoutFlowStepped(props: DeliveryFlowEditorialProps) {
  const menuReturnHref = useMenuReturnHref()
  const [localStep, setLocalStep] = useState<1 | 2>(1)
  const earliestSlotLabel = getEarliestSlotLabel(props.scheduleDays)
  const isEarliestSelected = Boolean(earliestSlotLabel && props.scheduledTime === earliestSlotLabel)
  const totalQty = props.items.reduce((sum, i) => sum + i.quantity, 0)

  const canProceedStep1 =
    Boolean(props.deliveryInfo.name.trim()) &&
    Boolean(props.deliveryInfo.phone.trim()) &&
    Boolean(props.scheduledTime) &&
    (props.isPickup || Boolean(props.selectedArea))

  return (
    <div dir="rtl" className="flex min-h-0 flex-1 flex-col bg-[#F5F5F7] text-[#1D1D1F]" style={{ fontFamily: FONT_APPLE }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[380px] rounded-[14px] bg-[#1D1D1F] px-4 py-3 text-center text-[13.5px] font-semibold text-white shadow-lg"
          style={{ top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#E8E8ED] bg-[#F5F5F7]/90 px-4 backdrop-blur-xl">
        <div className="flex items-center gap-1.5">
          {localStep === 2 ? (
            <button
              type="button"
              onClick={() => setLocalStep(1)}
              aria-label="رجوع"
              className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full border-none bg-transparent text-[#1D1D1F]"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2} />
            </button>
          ) : (
            <Link
              href={menuReturnHref}
              aria-label="العودة للقائمة"
              className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F] no-underline"
            >
              <ChevronRight className="h-5 w-5" strokeWidth={2} />
            </Link>
          )}
          <h1 className="m-0 text-[18px] font-bold">
            {localStep === 1 ? "بيانات التوصيل" : "مراجعة الطلب"}
          </h1>
        </div>

        {/* Clean 2-pill step indicator */}
        <div className="flex items-center gap-1.5">
          <span
            className="h-1.5 w-6 rounded-full transition-colors"
            style={{ background: "#C14334" }}
          />
          <span
            className="h-1.5 w-6 rounded-full transition-colors"
            style={{ background: localStep === 2 ? "#C14334" : "#D2D2D7" }}
          />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-xl space-y-4 px-4 pb-8 pt-4">
          {localStep === 1 ? (
            <>
              <section className="space-y-4 rounded-[20px] bg-white p-5 shadow-[0_2px_16px_rgba(0,0,0,0.035)]">
                <div className="grid grid-cols-2 gap-2 rounded-[14px] bg-[#F5F5F7] p-1">
                  <button
                    type="button"
                    onClick={() => props.onSelectFulfillment("delivery")}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-[11px] border-none text-[14px] font-bold transition-all"
                    style={
                      !props.isPickup
                        ? { background: "#FFFFFF", color: "#1D1D1F", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }
                        : { background: "transparent", color: "#6E6E73" }
                    }
                  >
                    <Truck className="h-4 w-4" style={{ color: !props.isPickup ? "#C14334" : "#6E6E73" }} />
                    <span>توصيل للمنزل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => props.onSelectFulfillment("pickup")}
                    className="flex min-h-11 items-center justify-center gap-1.5 rounded-[11px] border-none text-[14px] font-bold transition-all"
                    style={
                      props.isPickup
                        ? { background: "#FFFFFF", color: "#1D1D1F", boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }
                        : { background: "transparent", color: "#6E6E73" }
                    }
                  >
                    <ShoppingBag className="h-4 w-4" style={{ color: props.isPickup ? "#C14334" : "#6E6E73" }} />
                    <span>استلام من المحل</span>
                  </button>
                </div>

                {!props.isPickup ? (
                  <div ref={props.areaSectionRef} className="space-y-2">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#1D1D1F]">
                      <MapPin className="h-4 w-4 text-[#C14334]" aria-hidden="true" />
                      <span>منطقة التوصيل</span>
                    </span>
                    <SharedAreaSelect
                      props={props}
                      bg="#F5F5F7"
                      borderColor="#E8E8ED"
                      activeBorderColor="#C14334"
                      ink="#1D1D1F"
                      muted="#6E6E73"
                      radiusClass="rounded-[12px]"
                    />
                  </div>
                ) : null}

                <div ref={props.scheduleSectionRef} className="space-y-2.5 border-t border-[#E8E8ED] pt-4">
                  <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#1D1D1F]">
                    <CalendarDays className="h-4 w-4 text-[#C14334]" aria-hidden="true" />
                    <span>{props.isPickup ? "موعد الاستلام" : "موعد التوصيل"}</span>
                  </span>

                  {earliestSlotLabel ? (
                    <div className="flex items-center justify-between gap-2 rounded-[12px] bg-[#ECF6F0] px-3.5 py-2.5">
                      <span className="text-[12.5px] font-semibold text-[#1E6B45]">
                        أقرب موعد: {earliestSlotLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => props.onScheduleChange(earliestSlotLabel)}
                        className="min-h-9 rounded-full border-none px-3.5 text-[12px] font-bold text-white"
                        style={{ background: isEarliestSelected ? "#1D1D1F" : "#1E6B45" }}
                      >
                        {isEarliestSelected ? "تم ✓" : "اختر"}
                      </button>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={props.onOpenSchedulePicker}
                    className="flex min-h-12 w-full items-center justify-between rounded-[12px] px-3.5 text-start"
                    style={{
                      background: "#FFFFFF",
                      border: props.scheduleError
                        ? "1.5px solid #C93400"
                        : props.scheduledTime
                          ? "1.5px solid #C14334"
                          : "1px solid #E8E8ED",
                    }}
                  >
                    <span className="truncate text-[14px] font-bold" style={{ color: props.scheduledTime ? "#1D1D1F" : "#6E6E73" }}>
                      {props.scheduledTime || "اختر يومًا ووقتًا آخر"}
                    </span>
                    <ChevronLeft className="h-4 w-4 text-[#6E6E73]" />
                  </button>
                  {props.scheduleError ? (
                    <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.scheduleError}</p>
                  ) : null}
                </div>
              </section>

              <section ref={props.detailsSectionRef} className="space-y-3.5 rounded-[20px] bg-white p-5 shadow-[0_2px_16px_rgba(0,0,0,0.035)]">
                <h2 className="m-0 text-[15.5px] font-bold">بيانات التواصل</h2>
                <div>
                  <label htmlFor="stepped-name" className="mb-1.5 block text-start text-[13px] font-semibold">
                    الاسم الكامل
                  </label>
                  <input
                    id="stepped-name"
                    type="text"
                    value={props.deliveryInfo.name}
                    onChange={(e) => props.onNameChange(e.target.value)}
                    placeholder="الاسم الكامل"
                    className="h-12 w-full rounded-[12px] bg-[#F5F5F7] px-3.5 text-start text-base outline-none"
                    style={{ border: `1.5px solid ${props.nameError ? "#C93400" : "#E8E8ED"}` }}
                  />
                  {props.nameError ? <p className="m-0 mt-1 text-start text-[12px] font-semibold text-[#C93400]">{props.nameError}</p> : null}
                </div>
                <div>
                  <label htmlFor="stepped-phone" className="mb-1.5 block text-start text-[13px] font-semibold">
                    رقم الجوال
                  </label>
                  <input
                    id="stepped-phone"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    value={props.deliveryInfo.phone}
                    onChange={(e) => props.onPhoneChange(e.target.value)}
                    placeholder="05X XXX XXXX"
                    className="h-12 w-full rounded-[12px] bg-[#F5F5F7] px-3.5 text-start text-base tabular-nums outline-none"
                    style={{ border: `1.5px solid ${props.phoneError ? "#C93400" : "#E8E8ED"}` }}
                  />
                  {props.phoneError ? <p className="m-0 mt-1 text-start text-[12px] font-semibold text-[#C93400]">{props.phoneError}</p> : null}
                </div>
              </section>
            </>
          ) : (
            <>
              {/* Step 2: Summary of customer details + items + price */}
              <section className="rounded-[20px] bg-white p-5 shadow-[0_2px_16px_rgba(0,0,0,0.035)]">
                <div className="flex items-center justify-between">
                  <h2 className="m-0 text-[15px] font-bold">تفاصيل الاستلام</h2>
                  <button
                    type="button"
                    onClick={() => setLocalStep(1)}
                    className="border-none bg-transparent p-0 text-[13px] font-semibold text-[#C14334]"
                  >
                    تعديل
                  </button>
                </div>
                <div className="mt-3 space-y-1 text-[13.5px] text-[#6E6E73]">
                  <p className="m-0 font-semibold text-[#1D1D1F]">
                    {props.deliveryInfo.name} · <span dir="ltr">{props.deliveryInfo.phone}</span>
                  </p>
                  <p className="m-0">
                    {props.isPickup ? "استلام من المحل" : `توصيل — ${props.selectedArea?.name ?? ""}`}
                  </p>
                  <p className="m-0">{props.scheduledTime}</p>
                </div>
              </section>

              <section className="space-y-4 rounded-[20px] bg-white p-5 shadow-[0_2px_16px_rgba(0,0,0,0.035)]">
                <div className="flex items-center justify-between">
                  <h2 className="m-0 text-[15.5px] font-bold">الأصناف ({totalQty})</h2>
                </div>
                <div className="divide-y divide-[#E8E8ED]">
                  {props.items.map((item) => {
                    const sel = formatOrderSelections(item.selectedIngredients)
                    return (
                      <div key={item.cartKey} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0 flex-1 text-start">
                          <p className="m-0 text-[14.5px] font-semibold">
                            {item.name}{" "}
                            {item.quantity > 1 ? <span className="text-[#C14334]">× {item.quantity}</span> : null}
                          </p>
                          {sel ? <p className="m-0 mt-0.5 text-[12px] text-[#6E6E73]">{sel}</p> : null}
                        </div>
                        <span className="text-[14px] font-semibold tabular-nums">
                          <PriceWithRiyalLogo value={item.price * item.quantity} />
                        </span>
                      </div>
                    )
                  })}
                </div>

                <SharedCouponBlock
                  props={props}
                  surface="#F5F5F7"
                  softSurface="#F5F5F7"
                  line="#E8E8ED"
                  ink="#1D1D1F"
                  muted="#6E6E73"
                  accent="#C14334"
                  radiusClass="rounded-[12px]"
                />

                <div className="space-y-1.5 border-t border-[#E8E8ED] pt-3.5 text-[14px]">
                  <div className="flex justify-between">
                    <span className="text-[#6E6E73]">المجموع الفرعي</span>
                    <PriceWithRiyalLogo value={props.totalPrice} className="font-semibold tabular-nums" />
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#6E6E73]">التوصيل</span>
                    {props.isPickup ? (
                      <span className="font-semibold text-[#1E6B45]">مجاني</span>
                    ) : (
                      <PriceWithRiyalLogo value={props.deliveryFee} className="font-semibold tabular-nums" />
                    )}
                  </div>
                  {props.totalDiscount > 0 ? (
                    <div className="flex justify-between text-[#1E6B45]">
                      <span>الخصم</span>
                      <span>− <PriceWithRiyalLogo value={props.totalDiscount} /></span>
                    </div>
                  ) : null}
                  <div className="flex justify-between pt-2 text-[18px] font-bold">
                    <span>الإجمالي</span>
                    <PriceWithRiyalLogo value={props.grandTotal} />
                  </div>
                </div>
              </section>

              {SharedIssuesBlock(props, "rounded-[12px]")}
            </>
          )}
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t border-[#E8E8ED] bg-white/95 px-4 pt-2.5 backdrop-blur-xl"
        style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-xl">
          {localStep === 1 ? (
            <button
              type="button"
              onClick={() => {
                if (!canProceedStep1) {
                  props.onConfirmOrder()
                  return
                }
                setLocalStep(2)
              }}
              className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border-none bg-[#C14334] text-[16px] font-bold text-white"
            >
              <span>التالي · مراجعة الطلب</span>
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={props.onConfirmOrder}
              disabled={props.isSubmitting}
              className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border-none bg-[#C14334] text-[16px] font-bold text-white disabled:opacity-55"
            >
              {props.checkoutButtonLabel}
            </button>
          )}
        </div>
      </div>

      <SharedTimePickerPortal {...props} />
    </div>
  )
}

/* ============================================================================
   VARIATION 3: ATELIER (Warm #F8F7F5 / #19181D / #C14334 Editorial Checkout)
   ============================================================================ */
export function CheckoutFlowAtelier(props: DeliveryFlowEditorialProps) {
  const menuReturnHref = useMenuReturnHref()
  const earliestSlotLabel = getEarliestSlotLabel(props.scheduleDays)
  const isEarliestSelected = Boolean(earliestSlotLabel && props.scheduledTime === earliestSlotLabel)
  const totalQty = props.items.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <div dir="rtl" className="flex min-h-0 flex-1 flex-col bg-[#F8F7F5] text-[#19181D]" style={{ fontFamily: FONT_APPLE }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[380px] rounded-full bg-[#19181D] px-4 py-3 text-center text-[13.5px] font-semibold text-white shadow-lg"
          style={{ top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#E6E2DC] bg-[#F8F7F5]/95 px-4 backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <Link
            href={menuReturnHref}
            aria-label="العودة للقائمة"
            className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full text-[#19181D] no-underline"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </Link>
          <h1 className="m-0 text-[18px] font-bold">إتمام الطلب</h1>
        </div>
        <span className="rounded-full bg-[#ECE8E1] px-3 py-1 text-[12px] font-semibold text-[#19181D]">
          {totalQty} أصناف
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-2xl space-y-6 px-5 pb-28 pt-5">
          {/* Segmented Capsule Fulfillment */}
          <div className="flex h-12 items-center rounded-full bg-[#ECE8E1] p-1">
            <button
              type="button"
              onClick={() => props.onSelectFulfillment("delivery")}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border-none text-[14px] font-semibold transition-colors"
              style={!props.isPickup ? { background: "#19181D", color: "#FFFFFF" } : { background: "transparent", color: "#3F3C3B" }}
            >
              <Truck className="h-4 w-4" />
              <span>توصيل للمنزل</span>
            </button>
            <button
              type="button"
              onClick={() => props.onSelectFulfillment("pickup")}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border-none text-[14px] font-semibold transition-colors"
              style={props.isPickup ? { background: "#19181D", color: "#FFFFFF" } : { background: "transparent", color: "#3F3C3B" }}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>استلام من المحل</span>
            </button>
          </div>

          {!props.isPickup ? (
            <div ref={props.areaSectionRef} className="space-y-2">
              <span className="block text-[13.5px] font-bold">منطقة التوصيل</span>
              <SharedAreaSelect
                props={props}
                bg="#FFFFFF"
                borderColor="#E6E2DC"
                activeBorderColor="#C14334"
                ink="#19181D"
                muted="#6E6B69"
                radiusClass="rounded-2xl"
              />
            </div>
          ) : null}

          {/* Schedule */}
          <div ref={props.scheduleSectionRef} className="space-y-2.5 border-t border-[#E6E2DC] pt-5">
            <span className="block text-[13.5px] font-bold">
              {props.isPickup ? "موعد الاستلام" : "موعد التوصيل"}
            </span>
            {earliestSlotLabel ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FFECE1] px-4 py-2.5">
                <span className="text-[12.5px] font-semibold text-[#C14334]">
                  أقرب موعد: {earliestSlotLabel}
                </span>
                <button
                  type="button"
                  onClick={() => props.onScheduleChange(earliestSlotLabel)}
                  className="min-h-9 rounded-full border-none px-4 text-[12px] font-bold text-white"
                  style={{ background: isEarliestSelected ? "#19181D" : "#C14334" }}
                >
                  {isEarliestSelected ? "تم ✓" : "اختر"}
                </button>
              </div>
            ) : null}
            <button
              type="button"
              onClick={props.onOpenSchedulePicker}
              className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-white px-4 text-start"
              style={{
                border: props.scheduleError
                  ? "1.5px solid #C93400"
                  : props.scheduledTime
                    ? "1.5px solid #C14334"
                    : "1px solid #E6E2DC",
              }}
            >
              <span className="text-[14px] font-semibold" style={{ color: props.scheduledTime ? "#19181D" : "#6E6B69" }}>
                {props.scheduledTime || "اختر وقتًا آخر"}
              </span>
              <ChevronLeft className="h-4 w-4 text-[#6E6B69]" />
            </button>
            {props.scheduleError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.scheduleError}</p> : null}
          </div>

          {/* Contact */}
          <div ref={props.detailsSectionRef} className="space-y-3 border-t border-[#E6E2DC] pt-5">
            <span className="block text-[13.5px] font-bold">بياناتك</span>
            <input
              type="text"
              value={props.deliveryInfo.name}
              onChange={(e) => props.onNameChange(e.target.value)}
              placeholder="الاسم الكامل"
              aria-label="الاسم الكامل"
              className="h-12 w-full rounded-2xl bg-white px-4 text-start text-base outline-none"
              style={{ border: `1px solid ${props.nameError ? "#C93400" : "#E6E2DC"}` }}
            />
            {props.nameError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.nameError}</p> : null}
            <input
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={props.deliveryInfo.phone}
              onChange={(e) => props.onPhoneChange(e.target.value)}
              placeholder="05X XXX XXXX"
              aria-label="رقم الجوال"
              className="h-12 w-full rounded-2xl bg-white px-4 text-start text-base tabular-nums outline-none"
              style={{ border: `1px solid ${props.phoneError ? "#C93400" : "#E6E2DC"}` }}
            />
            {props.phoneError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.phoneError}</p> : null}
          </div>

          {/* Order Items & Breakdown */}
          <div className="space-y-3 border-t border-[#E6E2DC] pt-5">
            <span className="block text-[13.5px] font-bold">ملخص الطلب</span>
            <div className="divide-y divide-[#E6E2DC] rounded-2xl bg-white px-4">
              {props.items.map((item) => (
                <div key={item.cartKey} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span className="font-semibold">
                    {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                  </span>
                  <PriceWithRiyalLogo value={item.price * item.quantity} className="font-bold tabular-nums" />
                </div>
              ))}
            </div>
            <SharedCouponBlock
              props={props}
              surface="#FFFFFF"
              softSurface="#ECE8E1"
              line="#E6E2DC"
              ink="#19181D"
              muted="#6E6B69"
              accent="#C14334"
              radiusClass="rounded-2xl"
            />
            <div className="space-y-1.5 text-[14px]">
              <div className="flex justify-between text-[#6E6B69]">
                <span>التوصيل</span>
                <span>{props.isPickup ? "مجاني" : <PriceWithRiyalLogo value={props.deliveryFee} />}</span>
              </div>
              {props.totalDiscount > 0 ? (
                <div className="flex justify-between text-[#1E6B45]">
                  <span>الخصم</span>
                  <span>− <PriceWithRiyalLogo value={props.totalDiscount} /></span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 text-[18px] font-bold">
                <span>الإجمالي</span>
                <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
              </div>
            </div>
          </div>

          {SharedIssuesBlock(props, "rounded-2xl")}
        </div>
      </div>

      {/* Atelier Thumb-Reach Floating Pill CTA */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-3 rounded-full bg-[#19181D] px-3 py-2 text-white shadow-[0_12px_32px_rgba(25,24,29,0.22)]">
          <div className="ps-3 text-start">
            <span className="block text-[11px] text-white/70">الإجمالي</span>
            <span className="text-[15px] font-bold tabular-nums">
              <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
            </span>
          </div>
          <button
            type="button"
            onClick={props.onConfirmOrder}
            disabled={props.isSubmitting}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-none bg-[#C14334] px-6 text-[14.5px] font-bold text-white disabled:opacity-55"
          >
            {props.checkoutButtonLabel}
          </button>
        </div>
      </div>

      <SharedTimePickerPortal {...props} />
    </div>
  )
}

/* ============================================================================
   VARIATION 4: COMPACT (Single-Screen Minimalist Express Sheet)
   ============================================================================ */
export function CheckoutFlowCompact(
  props: DeliveryFlowEditorialProps & { summaryAtBottom?: boolean }
) {
  const { summaryAtBottom = false } = props
  const menuReturnHref = useMenuReturnHref()
  const [summaryOpen, setSummaryOpen] = useState(false)
  const earliestSlotLabel = getEarliestSlotLabel(props.scheduleDays)
  const totalQty = props.items.reduce((sum, i) => sum + i.quantity, 0)

  const summaryCard = (
    <div className="space-y-3 rounded-[18px] bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
      <div className="flex items-center justify-between">
        <h2 className="m-0 text-[15px] font-bold">ملخص الطلب</h2>
        <span className="text-[12px] font-semibold text-[#6E6E73]">{totalQty} أصناف</span>
      </div>
      <div className="divide-y divide-[#E8E8ED]">
        {props.items.map((item) => (
          <div key={item.cartKey} className="flex justify-between py-2 text-[13.5px] first:pt-0 last:pb-0">
            <span className="font-semibold">
              {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
            </span>
            <PriceWithRiyalLogo value={item.price * item.quantity} className="font-bold tabular-nums" />
          </div>
        ))}
      </div>
      <SharedCouponBlock
        props={props}
        surface="#F5F5F7"
        softSurface="#F5F5F7"
        line="#E8E8ED"
        ink="#1D1D1F"
        muted="#6E6E73"
        accent="#C14334"
        radiusClass="rounded-[10px]"
      />
      {summaryAtBottom ? (
        <div className="space-y-1.5 border-t border-[#E8E8ED] pt-3 text-[13.5px]">
          <div className="flex justify-between text-[#6E6E73]">
            <span>المجموع الفرعي</span>
            <PriceWithRiyalLogo value={props.totalPrice} className="font-semibold text-[#1D1D1F] tabular-nums" />
          </div>
          <div className="flex justify-between text-[#6E6E73]">
            <span>التوصيل</span>
            <span>
              {props.isPickup ? (
                <span className="font-semibold text-[#1E6B45]">مجاني</span>
              ) : props.deliveryFee > 0 ? (
                <PriceWithRiyalLogo value={props.deliveryFee} className="font-semibold text-[#1D1D1F] tabular-nums" />
              ) : (
                "اختر المنطقة"
              )}
            </span>
          </div>
          {props.totalDiscount > 0 ? (
            <div className="flex justify-between text-[#1E6B45]">
              <span>الخصم</span>
              <span>− <PriceWithRiyalLogo value={props.totalDiscount} /></span>
            </div>
          ) : null}
          <div className="flex justify-between pt-1.5 text-[16px] font-bold">
            <span>{props.isFinalTotalReady ? "الإجمالي النهائي" : "المجموع قبل التوصيل"}</span>
            <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
          </div>
        </div>
      ) : null}
    </div>
  )

  return (
    <div dir="rtl" className="flex min-h-0 flex-1 flex-col bg-[#F5F5F7] text-[#1D1D1F]" style={{ fontFamily: FONT_APPLE }}>
      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#E8E8ED] bg-white px-4">
        <div className="flex items-center gap-1.5">
          <Link
            href={menuReturnHref}
            aria-label="العودة للقائمة"
            className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F] no-underline"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </Link>
          <h1 className="m-0 text-[18px] font-bold">إتمام الطلب</h1>
        </div>

        {summaryAtBottom ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-3 py-1 text-[12px] font-semibold tabular-nums text-[#6E6E73]">
            <ShoppingBag className="h-3.5 w-3.5 text-[#C14334]" aria-hidden="true" />
            <span>{totalQty} أصناف</span>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setSummaryOpen((v) => !v)}
            className="flex min-h-9 items-center gap-1.5 rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-3 text-[12.5px] font-bold text-[#1D1D1F]"
          >
            <span>{totalQty} أصناف · </span>
            <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${summaryOpen ? "rotate-180" : ""}`} />
          </button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-lg space-y-3 px-4 pb-8 pt-3.5">
          {!summaryAtBottom && summaryOpen ? summaryCard : null}

          <section className="space-y-3 rounded-[20px] bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            <div className="grid grid-cols-2 gap-1.5 rounded-[12px] bg-[#F5F5F7] p-1">
              <button
                type="button"
                onClick={() => props.onSelectFulfillment("delivery")}
                className="flex h-10 items-center justify-center gap-1.5 rounded-[9px] border-none text-[13.5px] font-bold"
                style={!props.isPickup ? { background: "#FFFFFF", color: "#C14334" } : { background: "transparent", color: "#6E6E73" }}
              >
                <Truck className="h-4 w-4" />
                <span>توصيل</span>
              </button>
              <button
                type="button"
                onClick={() => props.onSelectFulfillment("pickup")}
                className="flex h-10 items-center justify-center gap-1.5 rounded-[9px] border-none text-[13.5px] font-bold"
                style={props.isPickup ? { background: "#FFFFFF", color: "#C14334" } : { background: "transparent", color: "#6E6E73" }}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>استلام مجاني</span>
              </button>
            </div>

            {!props.isPickup ? (
              <div ref={props.areaSectionRef}>
                <SharedAreaSelect
                  props={props}
                  bg="#F5F5F7"
                  borderColor="#E8E8ED"
                  activeBorderColor="#C14334"
                  ink="#1D1D1F"
                  muted="#6E6E73"
                  radiusClass="rounded-[12px]"
                />
              </div>
            ) : null}

            <div ref={props.scheduleSectionRef} className="flex items-center gap-2">
              <button
                type="button"
                onClick={props.onOpenSchedulePicker}
                className="flex h-12 min-w-0 flex-1 items-center justify-between rounded-[12px] bg-[#F5F5F7] px-3.5 text-start"
                style={{
                  border: props.scheduleError
                    ? "1.5px solid #C93400"
                    : props.scheduledTime
                      ? "1.5px solid #C14334"
                      : "1px solid #E8E8ED",
                }}
              >
                <span className="truncate text-[13.5px] font-semibold" style={{ color: props.scheduledTime ? "#1D1D1F" : "#6E6E73" }}>
                  {props.scheduledTime || "اختر الموعد..."}
                </span>
                <CalendarDays className="h-4 w-4 flex-shrink-0 text-[#6E6E73]" />
              </button>
              {earliestSlotLabel ? (
                <button
                  type="button"
                  onClick={() => props.onScheduleChange(earliestSlotLabel)}
                  className="flex h-12 flex-shrink-0 items-center gap-1 rounded-[12px] border-none bg-[#ECF6F0] px-3 text-[12.5px] font-bold text-[#1E6B45]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>الأقرب</span>
                </button>
              ) : null}
            </div>
            {props.scheduleError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.scheduleError}</p> : null}

            <div ref={props.detailsSectionRef} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <input
                  type="text"
                  value={props.deliveryInfo.name}
                  onChange={(e) => props.onNameChange(e.target.value)}
                  placeholder="الاسم الكامل"
                  aria-label="الاسم الكامل"
                  className="h-12 w-full rounded-[12px] bg-[#F5F5F7] px-3.5 text-start text-base outline-none"
                  style={{ border: `1px solid ${props.nameError ? "#C93400" : "#E8E8ED"}` }}
                />
                {props.nameError ? <p className="m-0 mt-1 text-start text-[11.5px] font-semibold text-[#C93400]">{props.nameError}</p> : null}
              </div>
              <div>
                <input
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  value={props.deliveryInfo.phone}
                  onChange={(e) => props.onPhoneChange(e.target.value)}
                  placeholder="05X XXX XXXX"
                  aria-label="رقم الجوال"
                  className="h-12 w-full rounded-[12px] bg-[#F5F5F7] px-3.5 text-start text-base tabular-nums outline-none"
                  style={{ border: `1px solid ${props.phoneError ? "#C93400" : "#E8E8ED"}` }}
                />
                {props.phoneError ? <p className="m-0 mt-1 text-start text-[11.5px] font-semibold text-[#C93400]">{props.phoneError}</p> : null}
              </div>
            </div>
          </section>

          {summaryAtBottom ? summaryCard : null}

          {SharedIssuesBlock(props, "rounded-[12px]")}
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t border-[#E8E8ED] bg-white px-4 pt-2.5"
        style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-lg">
          <button
            type="button"
            onClick={props.onConfirmOrder}
            disabled={props.isSubmitting}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[14px] border-none bg-[#C14334] text-[16px] font-bold text-white disabled:opacity-55"
          >
            <span>{props.checkoutButtonLabel}</span>
            <span aria-hidden="true">·</span>
            <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
          </button>
        </div>
      </div>

      <SharedTimePickerPortal {...props} />
    </div>
  )
}

/* ============================================================================
   VARIATION 5: HERO 2 (Thmanyah Serif Header + Sharp Tote + Full-Bleed White Strips)
   ============================================================================ */
export function CheckoutFlowHero2(props: DeliveryFlowEditorialProps) {
  const menuReturnHref = useMenuReturnHref()
  const earliestSlotLabel = getEarliestSlotLabel(props.scheduleDays)
  const isEarliestSelected = Boolean(earliestSlotLabel && props.scheduledTime === earliestSlotLabel)
  const totalQty = props.items.reduce((sum, i) => sum + i.quantity, 0)

  return (
    <div dir="rtl" className="flex min-h-0 flex-1 flex-col bg-[#F5F5F7] text-[#1D1D1F]" style={{ fontFamily: FONT_APPLE }}>
      {props.actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[380px] rounded-[10px] bg-[#1D1D1F] px-4 py-3 text-center text-[13.5px] font-semibold text-white shadow-lg"
          style={{ top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
        >
          {props.actionFeedback}
        </div>
      ) : null}

      {/* Hero 2 Custom Top Bar: Thmanyah Serif title + sharp rectangular tote bag */}
      <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-[#E8E8ED] bg-[#FAF8F7]/95 px-4 backdrop-blur-xl">
        <div className="flex items-center gap-1.5">
          <Link
            href={menuReturnHref}
            aria-label="العودة للقائمة"
            className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F] no-underline"
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </Link>
          <h1 className="m-0 text-[19px] font-bold leading-none" style={{ fontFamily: FONT_SERIF }}>
            إتمام الطلب
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <PriceWithRiyalLogo
            value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice}
            className="text-[13px] font-bold text-[#C14334]"
            iconClassName="h-[0.9em] w-[0.9em]"
          />
          <span className="relative inline-flex items-center justify-center">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="square"
              strokeLinejoin="miter"
              className="h-[19px] w-[19px]"
              aria-hidden="true"
            >
              <rect x="4" y="10.5" width="16" height="10.5" />
              <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
            </svg>
            <span className="absolute -bottom-1.5 -right-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#C14334] px-1 text-[10px] font-semibold tabular-nums text-white">
              {totalQty}
            </span>
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-2xl space-y-2.5 pb-8 pt-2.5">
          {/* Strip 1: Fulfillment + Area */}
          <section className="space-y-4 border-y border-[#E8E8ED] bg-white px-5 py-5">
            <h2 className="m-0 text-[15px] font-bold" style={{ fontFamily: FONT_SERIF }}>
              طريقة الاستلام
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => props.onSelectFulfillment("delivery")}
                className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] text-[14px] font-bold transition-colors"
                style={{
                  background: !props.isPickup ? "#1D1D1F" : "#F5F5F7",
                  color: !props.isPickup ? "#FFFFFF" : "#1D1D1F",
                  border: "none",
                }}
              >
                <Truck className="h-4 w-4" />
                <span>توصيل للمنزل</span>
              </button>
              <button
                type="button"
                onClick={() => props.onSelectFulfillment("pickup")}
                className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] text-[14px] font-bold transition-colors"
                style={{
                  background: props.isPickup ? "#1D1D1F" : "#F5F5F7",
                  color: props.isPickup ? "#FFFFFF" : "#1D1D1F",
                  border: "none",
                }}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>استلام مجاني</span>
              </button>
            </div>

            {!props.isPickup ? (
              <div ref={props.areaSectionRef} className="space-y-2 pt-1">
                <span className="flex items-center gap-1.5 text-[13.5px] font-bold">
                  <MapPin className="h-4 w-4 text-[#C14334]" aria-hidden="true" />
                  <span>منطقة التوصيل</span>
                </span>
                <SharedAreaSelect
                  props={props}
                  bg="#F5F5F7"
                  borderColor="#E8E8ED"
                  activeBorderColor="#C14334"
                  ink="#1D1D1F"
                  muted="#6E6E73"
                  radiusClass="rounded-[10px]"
                />
              </div>
            ) : null}
          </section>

          {/* Strip 2: Schedule */}
          <section ref={props.scheduleSectionRef} className="space-y-3 border-y border-[#E8E8ED] bg-white px-5 py-5">
            <h2 className="m-0 text-[15px] font-bold" style={{ fontFamily: FONT_SERIF }}>
              {props.isPickup ? "موعد الاستلام" : "موعد التوصيل"}
            </h2>
            {earliestSlotLabel ? (
              <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#ECF6F0] px-3.5 py-2.5">
                <span className="text-[12.5px] font-semibold text-[#1E6B45]">
                  أقرب موعد: {earliestSlotLabel}
                </span>
                <button
                  type="button"
                  onClick={() => props.onScheduleChange(earliestSlotLabel)}
                  className="min-h-9 rounded-[8px] border-none px-3.5 text-[12px] font-bold text-white"
                  style={{ background: isEarliestSelected ? "#1D1D1F" : "#1E6B45" }}
                >
                  {isEarliestSelected ? "تم ✓" : "اختر"}
                </button>
              </div>
            ) : null}
            <button
              type="button"
              onClick={props.onOpenSchedulePicker}
              className="flex min-h-12 w-full items-center justify-between rounded-[10px] bg-[#F5F5F7] px-3.5 text-start"
              style={{
                border: props.scheduleError
                  ? "1.5px solid #C93400"
                  : props.scheduledTime
                    ? "1.5px solid #C14334"
                    : "1px solid #E8E8ED",
              }}
            >
              <span className="truncate text-[14px] font-bold" style={{ color: props.scheduledTime ? "#1D1D1F" : "#6E6E73" }}>
                {props.scheduledTime || "اختر يومًا ووقتًا آخر"}
              </span>
              <ChevronLeft className="h-4 w-4 text-[#6E6E73]" />
            </button>
            {props.scheduleError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.scheduleError}</p> : null}
          </section>

          {/* Strip 3: Contact */}
          <section ref={props.detailsSectionRef} className="space-y-3 border-y border-[#E8E8ED] bg-white px-5 py-5">
            <h2 className="m-0 text-[15px] font-bold" style={{ fontFamily: FONT_SERIF }}>
              بياناتك
            </h2>
            <input
              type="text"
              value={props.deliveryInfo.name}
              onChange={(e) => props.onNameChange(e.target.value)}
              placeholder="الاسم الكامل"
              aria-label="الاسم الكامل"
              className="h-12 w-full rounded-[10px] bg-[#F5F5F7] px-3.5 text-start text-base outline-none"
              style={{ border: `1px solid ${props.nameError ? "#C93400" : "#E8E8ED"}` }}
            />
            {props.nameError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.nameError}</p> : null}
            <input
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={props.deliveryInfo.phone}
              onChange={(e) => props.onPhoneChange(e.target.value)}
              placeholder="05X XXX XXXX"
              aria-label="رقم الجوال"
              className="h-12 w-full rounded-[10px] bg-[#F5F5F7] px-3.5 text-start text-base tabular-nums outline-none"
              style={{ border: `1px solid ${props.phoneError ? "#C93400" : "#E8E8ED"}` }}
            />
            {props.phoneError ? <p className="m-0 text-start text-[12px] font-semibold text-[#C93400]">{props.phoneError}</p> : null}
          </section>

          {/* Strip 4: Order Summary */}
          <section className="space-y-3 border-y border-[#E8E8ED] bg-white px-5 py-5">
            <h2 className="m-0 text-[15px] font-bold" style={{ fontFamily: FONT_SERIF }}>
              ملخص الطلب
            </h2>
            <div className="divide-y divide-[#E8E8ED]">
              {props.items.map((item) => (
                <div key={item.cartKey} className="flex items-center justify-between gap-3 py-2.5 text-[14px] first:pt-0 last:pb-0">
                  <span className="font-semibold">
                    {item.name} {item.quantity > 1 ? `× ${item.quantity}` : ""}
                  </span>
                  <PriceWithRiyalLogo value={item.price * item.quantity} className="font-bold tabular-nums" />
                </div>
              ))}
            </div>
            <SharedCouponBlock
              props={props}
              surface="#F5F5F7"
              softSurface="#F5F5F7"
              line="#E8E8ED"
              ink="#1D1D1F"
              muted="#6E6E73"
              accent="#C14334"
              radiusClass="rounded-[10px]"
            />
            <div className="space-y-1.5 border-t border-[#E8E8ED] pt-3 text-[14px]">
              <div className="flex justify-between text-[#6E6E73]">
                <span>التوصيل</span>
                <span>{props.isPickup ? "مجاني" : <PriceWithRiyalLogo value={props.deliveryFee} />}</span>
              </div>
              {props.totalDiscount > 0 ? (
                <div className="flex justify-between text-[#1E6B45]">
                  <span>الخصم</span>
                  <span>− <PriceWithRiyalLogo value={props.totalDiscount} /></span>
                </div>
              ) : null}
              <div className="flex justify-between pt-1 text-[18px] font-bold">
                <span>الإجمالي</span>
                <PriceWithRiyalLogo value={props.isFinalTotalReady ? props.grandTotal : props.totalPrice} />
              </div>
            </div>
          </section>

          <div className="px-4">{SharedIssuesBlock(props, "rounded-[10px]")}</div>
        </div>
      </div>

      <div
        className="flex-shrink-0 border-t border-[#E8E8ED] bg-white px-4 pt-2.5"
        style={{ paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))" }}
      >
        <div className="mx-auto max-w-2xl">
          <button
            type="button"
            onClick={props.onConfirmOrder}
            disabled={props.isSubmitting}
            className="flex h-[50px] w-full items-center justify-center gap-2 rounded-[10px] border-none bg-[#C14334] text-[16px] font-bold text-white disabled:opacity-55"
          >
            {props.checkoutButtonLabel}
          </button>
        </div>
      </div>

      <SharedTimePickerPortal {...props} />
    </div>
  )
}

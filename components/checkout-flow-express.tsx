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
import type { PreviewDesignMode } from "@/lib/preview-design"
import type { DeliveryFlowEditorialProps } from "@/components/checkout-flow-editorial"

interface OneStepTheme {
  fontBody: string
  fontHeading: string
  canvas: string
  headerBg: string
  surface: string
  softSurface: string
  line: string
  ink: string
  muted: string
  ctaBg: string
  accent: string
  selectedBg: string
  selectedBorder: string
  selectedText: string
  green: string
  greenSoft: string
  error: string
  cardRadius: string
  controlRadius: string
  ctaRadius: string
  cardBorder: string
  cardShadow: string
}

const FONT_APPLE =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'
const FONT_WARM =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-thmanyah-sans), var(--font-tajawal), sans-serif'
const FONT_SERIF = "var(--font-thmanyah-serif-text), var(--font-tajawal), serif"
const FONT_ASOS = "var(--font-asos-sans), var(--font-tajawal), sans-serif"

const ONE_STEP_THEMES: Record<PreviewDesignMode, OneStepTheme> = {
  apple: {
    fontBody: FONT_APPLE,
    fontHeading: FONT_APPLE,
    canvas: "#F5F5F7",
    headerBg: "rgba(245,245,247,0.9)",
    surface: "#FFFFFF",
    softSurface: "#F5F5F7",
    line: "#E8E8ED",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    ctaBg: "#0071E3",
    accent: "#0071E3",
    selectedBg: "#FFFFFF",
    selectedBorder: "#0071E3",
    selectedText: "#1D1D1F",
    green: "#1E6B45",
    greenSoft: "#ECF6F0",
    error: "#C93400",
    cardRadius: "rounded-[20px]",
    controlRadius: "rounded-[12px]",
    ctaRadius: "rounded-[12px]",
    cardBorder: "1px solid transparent",
    cardShadow: "0 2px 16px rgba(0,0,0,0.035)",
  },
  asos: {
    fontBody: FONT_ASOS,
    fontHeading: FONT_ASOS,
    canvas: "#FFFFFF",
    headerBg: "rgba(255,255,255,0.96)",
    surface: "#FFFFFF",
    softSurface: "#F5F5F7",
    line: "#E5E5E8",
    ink: "#111111",
    muted: "#66666E",
    ctaBg: "#018849",
    accent: "#111111",
    selectedBg: "#F5F5F7",
    selectedBorder: "#111111",
    selectedText: "#111111",
    green: "#018849",
    greenSoft: "#ECF6F0",
    error: "#DC2626",
    cardRadius: "rounded-none",
    controlRadius: "rounded-none",
    ctaRadius: "rounded-none",
    cardBorder: "1px solid #E5E5E8",
    cardShadow: "none",
  },
  easy: {
    fontBody: FONT_WARM,
    fontHeading: FONT_WARM,
    canvas: "#FAF8F5",
    headerBg: "rgba(250,248,245,0.92)",
    surface: "#FFFFFF",
    softSurface: "#F2EDE4",
    line: "#E5DFD6",
    ink: "#1A1718",
    muted: "#6B6566",
    ctaBg: "#C23862",
    accent: "#C23862",
    selectedBg: "#FDF1F4",
    selectedBorder: "#C23862",
    selectedText: "#C23862",
    green: "#2E6F52",
    greenSoft: "#EEF6F2",
    error: "#B52B1D",
    cardRadius: "rounded-[20px]",
    controlRadius: "rounded-xl",
    ctaRadius: "rounded-[14px]",
    cardBorder: "1px solid transparent",
    cardShadow: "0 2px 16px rgba(26,23,24,0.035)",
  },
  express: {
    fontBody: FONT_WARM,
    fontHeading: FONT_SERIF,
    canvas: "#FAF8F5",
    headerBg: "rgba(250,248,245,0.92)",
    surface: "#FFFFFF",
    softSurface: "#F2EDE4",
    line: "#E5DFD6",
    ink: "#1A1718",
    muted: "#6B6566",
    ctaBg: "#C23862",
    accent: "#C23862",
    selectedBg: "#FDF1F4",
    selectedBorder: "#C23862",
    selectedText: "#C23862",
    green: "#2E6F52",
    greenSoft: "#EEF6F2",
    error: "#B52B1D",
    cardRadius: "rounded-[20px]",
    controlRadius: "rounded-xl",
    ctaRadius: "rounded-[14px]",
    cardBorder: "1px solid transparent",
    cardShadow: "0 2px 16px rgba(26,23,24,0.035)",
  },
}

function ExpressReceiptCard({
  theme,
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
}: DeliveryFlowEditorialProps & { theme: OneStepTheme }) {
  const [couponOpen, setCouponOpen] = useState(Boolean(appliedCouponCode || couponStatus))

  useEffect(() => {
    if (appliedCouponCode || couponStatus) setCouponOpen(true)
  }, [appliedCouponCode, couponStatus])

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <section
      aria-label="ملخص الطلب"
      className={`p-5 ${theme.cardRadius}`}
      style={{
        background: theme.surface,
        border: theme.cardBorder,
        boxShadow: theme.cardShadow,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-[16px] font-bold" style={{ color: theme.ink }}>
          ملخص الطلب
        </h2>
        <span
          className="rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums"
          style={{ background: theme.softSurface, color: theme.muted }}
        >
          {totalCount} أصناف
        </span>
      </div>

      {/* Items List — RTL: title anchored start, price anchored end */}
      <div className="mt-4 divide-y" style={{ borderColor: theme.line }}>
        {items.map((item) => {
          const selections = formatOrderSelections(item.selectedIngredients)
          return (
            <div key={item.cartKey} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 text-start">
                <p className="m-0 text-[14.5px] font-semibold leading-snug" style={{ color: theme.ink }}>
                  {item.name}
                  {item.quantity > 1 ? (
                    <span className="ms-1.5 text-[13px] font-bold tabular-nums" style={{ color: theme.accent }}>
                      × {item.quantity}
                    </span>
                  ) : null}
                </p>
                {selections ? (
                  <p className="m-0 mt-1 text-[12px] leading-relaxed" style={{ color: theme.muted }}>
                    {selections}
                  </p>
                ) : null}
              </div>
              <span className="flex-shrink-0 text-[14.5px] font-semibold tabular-nums" style={{ color: theme.ink }}>
                <PriceWithRiyalLogo value={item.price * item.quantity} />
              </span>
            </div>
          )
        })}
      </div>

      <div className="my-4 h-px" style={{ background: theme.line }} />

      {/* Compact Collapsible Coupon Row */}
      <div className="mb-4">
        {appliedCouponCode ? (
          <div
            className={`flex items-center justify-between px-3.5 py-2 ${theme.controlRadius}`}
            style={{ background: theme.greenSoft }}
          >
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4" style={{ color: theme.green }} aria-hidden="true" />
              <span dir="ltr" className="text-[13.5px] font-bold tabular-nums" style={{ color: theme.green }}>
                {appliedCouponCode} ✓
              </span>
            </div>
            <button
              type="button"
              onClick={onClearCoupon}
              className="min-h-11 border-none bg-transparent px-2 text-[12.5px] font-semibold underline"
              style={{ color: theme.green }}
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
                className={`h-11 min-w-0 flex-1 px-3.5 text-start text-base font-normal uppercase tabular-nums outline-none ${theme.controlRadius}`}
                style={{ background: theme.canvas, color: theme.ink, border: `1px solid ${theme.line}` }}
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className={`flex h-11 flex-shrink-0 items-center justify-center border-none px-4 text-[14px] font-semibold text-white ${theme.controlRadius}`}
                style={{ background: theme.ink }}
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
                      ? theme.green
                      : couponStatusTone === "error"
                        ? theme.error
                        : theme.muted,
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
            className={`flex min-h-11 w-full items-center justify-between border-none px-3.5 text-start text-[13.5px] font-semibold ${theme.controlRadius}`}
            style={{ background: theme.softSurface, color: theme.muted }}
          >
            <span className="flex items-center gap-2">
              <Tag className="h-4 w-4" aria-hidden="true" />
              <span>لديك كود خصم؟</span>
            </span>
            <span style={{ color: theme.accent }}>إضافة +</span>
          </button>
        )}
      </div>

      {/* Price Breakdown */}
      <div className="space-y-2 text-[14px]">
        <div className="flex items-center justify-between">
          <span style={{ color: theme.muted }}>المجموع الفرعي</span>
          <span className="font-semibold tabular-nums" style={{ color: theme.ink }}>
            <PriceWithRiyalLogo value={totalPrice} />
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span style={{ color: theme.muted }}>التوصيل</span>
          {isPickup ? (
            <span className="font-semibold" style={{ color: theme.green }}>
              مجاني
            </span>
          ) : deliveryFee > 0 ? (
            <span className="font-semibold tabular-nums" style={{ color: theme.ink }}>
              <PriceWithRiyalLogo value={deliveryFee} />
            </span>
          ) : (
            <span style={{ color: theme.muted }}>اختر المنطقة</span>
          )}
        </div>

        {totalDiscount > 0 ? (
          <div className="flex items-center justify-between">
            <span style={{ color: theme.muted }}>الخصم</span>
            <span className="font-semibold tabular-nums" style={{ color: theme.green }}>
              − <PriceWithRiyalLogo value={totalDiscount} />
            </span>
          </div>
        ) : null}
      </div>

      <div className="my-3.5 h-px" style={{ background: theme.line }} />

      <div className="flex items-center justify-between">
        <span className="text-[16px] font-bold" style={{ color: theme.ink }}>
          {isFinalTotalReady ? "الإجمالي النهائي" : "المجموع قبل التوصيل"}
        </span>
        <span className="text-[21px] font-bold tabular-nums" style={{ color: theme.ink }}>
          <PriceWithRiyalLogo value={isFinalTotalReady ? grandTotal : totalPrice} />
        </span>
      </div>
    </section>
  )
}

export function CheckoutFlowExpress(
  props: DeliveryFlowEditorialProps & { design?: PreviewDesignMode }
) {
  const {
    design = "express",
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

  const theme = ONE_STEP_THEMES[design] ?? ONE_STEP_THEMES.express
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
      style={{ background: theme.canvas, color: theme.ink, fontFamily: theme.fontBody }}
    >
      {/* Floating Action Feedback Toast */}
      {actionFeedback ? (
        <div
          className="fixed inset-x-4 z-[300] mx-auto max-w-[380px] rounded-[14px] px-4 py-3 text-center text-[13.5px] font-semibold text-white shadow-lg motion-safe:animate-fade-in"
          style={{ background: theme.ink, top: "max(1rem, env(safe-area-inset-top))" }}
          role="status"
          aria-live="polite"
        >
          {actionFeedback}
        </div>
      ) : null}

      {/* Ultra-Clean 1-Step Top Header (Zero Step Counters!) */}
      <header
        className="flex h-12 flex-shrink-0 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl"
        style={{ background: theme.headerBg, borderColor: theme.line }}
      >
        <div className="flex items-center gap-1.5">
          <Link
            href={menuReturnHref}
            aria-label="العودة للقائمة"
            className="-ms-1.5 flex h-11 w-11 items-center justify-center rounded-full no-underline"
            style={{ color: theme.ink }}
          >
            <ChevronRight className="h-5 w-5" strokeWidth={2} />
          </Link>
          <h1
            className="m-0 text-[19px] font-bold"
            style={{ color: theme.ink, fontFamily: theme.fontHeading }}
          >
            إتمام الطلب
          </h1>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums"
          style={{ background: theme.surface, color: theme.muted, border: `1px solid ${theme.line}` }}
        >
          <ShoppingBag className="h-3.5 w-3.5" style={{ color: theme.accent }} aria-hidden="true" />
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
              className={`space-y-4 p-5 ${theme.cardRadius}`}
              style={{
                background: theme.surface,
                border: theme.cardBorder,
                boxShadow: theme.cardShadow,
              }}
            >
              <div>
                <h2 className="m-0 mb-3 text-[15.5px] font-bold" style={{ color: theme.ink }}>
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
                    className={`flex min-h-[68px] flex-col items-start justify-center gap-1 px-3.5 py-3 text-start transition-all ${theme.controlRadius}`}
                    style={{
                      background: !isPickup ? theme.selectedBg : theme.surface,
                      border: !isPickup ? `1.5px solid ${theme.selectedBorder}` : `1px solid ${theme.line}`,
                      color: theme.ink,
                    }}
                  >
                    <div className="flex w-full items-center justify-between">
                      <Truck
                        className="h-5 w-5"
                        strokeWidth={1.8}
                        style={{ color: !isPickup ? theme.accent : theme.ink }}
                      />
                      {!isPickup ? (
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-white"
                          style={{ background: theme.accent }}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                      ) : null}
                    </div>
                    <span
                      className="text-[14.5px] font-bold"
                      style={{ color: !isPickup ? theme.selectedText : theme.ink }}
                    >
                      توصيل للمنزل
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={isPickup}
                    onClick={() => onSelectFulfillment("pickup")}
                    className={`flex min-h-[68px] flex-col items-start justify-center gap-1 px-3.5 py-3 text-start transition-all ${theme.controlRadius}`}
                    style={{
                      background: isPickup ? theme.selectedBg : theme.surface,
                      border: isPickup ? `1.5px solid ${theme.selectedBorder}` : `1px solid ${theme.line}`,
                      color: theme.ink,
                    }}
                  >
                    <div className="flex w-full items-center justify-between">
                      <ShoppingBag
                        className="h-5 w-5"
                        strokeWidth={1.8}
                        style={{ color: isPickup ? theme.accent : theme.ink }}
                      />
                      <span
                        className="rounded-full px-2 py-0.5 text-[10.5px] font-bold"
                        style={{ background: theme.greenSoft, color: theme.green }}
                      >
                        مجاني
                      </span>
                    </div>
                    <span
                      className="text-[14.5px] font-bold"
                      style={{ color: isPickup ? theme.selectedText : theme.ink }}
                    >
                      استلام من المحل
                    </span>
                  </button>
                </div>
              </div>

              {/* 1-Tap Eastern Province Delivery Zones (Visible immediately for delivery) */}
              {!isPickup ? (
                <div ref={areaSectionRef} className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-bold" style={{ color: theme.ink }}>
                      <MapPin className="h-4 w-4" style={{ color: theme.accent }} aria-hidden="true" />
                      <span>منطقة التوصيل</span>
                    </span>
                  </div>

                  {loadingDeliveryAreas ? (
                    <p role="status" className="m-0 text-start text-[13px]" style={{ color: theme.muted }}>
                      جاري تحميل مناطق التوصيل…
                    </p>
                  ) : deliveryUnavailable ? (
                    <div
                      className={`p-3.5 text-start text-[13px] ${theme.controlRadius}`}
                      style={{ background: theme.softSurface }}
                    >
                      <p className="m-0 font-semibold" style={{ color: theme.ink }}>
                        التوصيل غير متاح حاليًا
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectFulfillment("pickup")}
                        className={`mt-2 inline-flex min-h-11 items-center border-none px-4 text-[13px] font-bold text-white ${theme.controlRadius}`}
                        style={{ background: theme.ctaBg }}
                      >
                        الاستلام من المحل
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
                            className={`flex min-h-11 items-center justify-between gap-2 px-3 py-2 text-start transition-all ${theme.controlRadius}`}
                            style={{
                              background: active ? theme.selectedBg : theme.softSurface,
                              border: active ? `1.5px solid ${theme.selectedBorder}` : `1px solid ${theme.line}`,
                            }}
                          >
                            <span
                              className="truncate text-[13.5px] font-semibold"
                              style={{ color: active ? theme.selectedText : theme.ink }}
                            >
                              {area.name}
                            </span>
                            <span
                              className="flex-shrink-0 text-[12.5px] font-bold tabular-nums"
                              style={{ color: active ? theme.accent : theme.muted }}
                            >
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
                      className={`m-0 flex items-center justify-between px-3.5 py-2 text-[13.5px] font-medium ${theme.controlRadius}`}
                      style={{ background: theme.softSurface, color: theme.ink }}
                    >
                      <span>رسوم التوصيل</span>
                      <PriceWithRiyalLogo value={deliveryFee} className="font-bold tabular-nums" />
                    </p>
                  ) : null}

                  {areaError ? (
                    <p className="m-0 text-start text-[12px] font-semibold" style={{ color: theme.error }}>
                      {areaError}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="h-px" style={{ background: theme.line }} />

              {/* Schedule Picker + 1-Tap Nearest Slot */}
              <div ref={scheduleSectionRef} className="space-y-2.5">
                <span className="flex items-center gap-1.5 text-[13.5px] font-bold" style={{ color: theme.ink }}>
                  <CalendarDays className="h-4 w-4" style={{ color: theme.accent }} aria-hidden="true" />
                  <span>{isPickup ? "موعد الاستلام" : "موعد التوصيل"}</span>
                </span>

                {/* 1-Tap Nearest Available Slot Pill */}
                {loadingSchedule ? (
                  <p role="status" className="m-0 text-start text-[13px]" style={{ color: theme.muted }}>
                    جاري التحقق من المواعيد…
                  </p>
                ) : earliestSlotLabel ? (
                  <div
                    role="status"
                    className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 ${theme.controlRadius}`}
                    style={{ background: theme.greenSoft }}
                  >
                    <div className="flex min-w-0 items-center gap-2 text-start">
                      <Sparkles className="h-4 w-4 flex-shrink-0" style={{ color: theme.green }} aria-hidden="true" />
                      <span className="text-[12.5px] font-semibold leading-snug" style={{ color: theme.green }}>
                        {isPickup ? "أقرب موعد للاستلام" : "أقرب موعد للتوصيل"}: {earliestSlotLabel}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onScheduleChange(earliestSlotLabel)}
                      className="flex min-h-9 flex-shrink-0 items-center rounded-full border-none px-3.5 text-[12px] font-bold text-white"
                      style={{ background: isEarliestSelected ? theme.ink : theme.green }}
                    >
                      {isEarliestSelected ? "تم ✓" : "اختر"}
                    </button>
                  </div>
                ) : (
                  <p role="status" className="m-0 text-start text-[13px] font-semibold" style={{ color: theme.error }}>
                    لا توجد مواعيد متاحة حاليًا
                  </p>
                )}

                <button
                  type="button"
                  onClick={onOpenSchedulePicker}
                  disabled={loadingSchedule || !earliestSlotLabel}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start transition-all disabled:opacity-55 ${theme.controlRadius}`}
                  style={{
                    background: scheduledTime ? theme.selectedBg : theme.surface,
                    border: scheduleError
                      ? `1.5px solid ${theme.error}`
                      : scheduledTime
                        ? `1.5px solid ${theme.selectedBorder}`
                        : `1px solid ${theme.line}`,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <span className="block text-[11.5px]" style={{ color: theme.muted }}>
                      {scheduledTime ? "الموعد المختار" : "أو اختر يومًا ووقتًا آخر"}
                    </span>
                    <span
                      className="mt-0.5 block truncate text-[14.5px] font-bold"
                      style={{ color: scheduledTime ? theme.ink : theme.muted }}
                    >
                      {scheduledTime || "فتح جدول المواعيد"}
                    </span>
                  </div>
                  <ChevronLeft className="h-4 w-4 flex-shrink-0" style={{ color: theme.muted }} />
                </button>

                {scheduleError ? (
                  <p className="m-0 text-start text-[12px] font-semibold" style={{ color: theme.error }}>
                    {scheduleError}
                  </p>
                ) : (
                  <p className="m-0 text-start text-[12px]" style={{ color: theme.muted }}>
                    {deliveryAccuracyText}
                  </p>
                )}
              </div>
            </section>

            {/* Card 2: Light-Theme Contact Form (16px inputs for iOS Safari) */}
            <section
              ref={detailsSectionRef}
              className={`space-y-3.5 p-5 ${theme.cardRadius}`}
              style={{
                background: theme.surface,
                border: theme.cardBorder,
                boxShadow: theme.cardShadow,
              }}
            >
              <h2 className="m-0 text-[15.5px] font-bold" style={{ color: theme.ink }}>
                بياناتك
              </h2>

              <div>
                <label
                  htmlFor="checkout-name"
                  className="mb-1.5 block text-start text-[13px] font-semibold"
                  style={{ color: theme.ink }}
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
                  className={`h-12 w-full bg-white px-3.5 text-start text-base font-normal outline-none ${theme.controlRadius}`}
                  style={{
                    color: theme.ink,
                    border: `1.5px solid ${nameError ? theme.error : theme.line}`,
                  }}
                />
                {nameError ? (
                  <p id="checkout-name-error" className="m-0 mt-1 text-start text-[12px] font-semibold" style={{ color: theme.error }}>
                    {nameError}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="mb-1.5 block text-start text-[13px] font-semibold"
                  style={{ color: theme.ink }}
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
                  className={`h-12 w-full bg-white px-3.5 text-start text-base font-normal tabular-nums outline-none ${theme.controlRadius}`}
                  style={{
                    color: theme.ink,
                    border: `1.5px solid ${phoneError ? theme.error : theme.line}`,
                  }}
                />
                {phoneError ? (
                  <p id="checkout-phone-error" className="m-0 mt-1 text-start text-[12px] font-semibold" style={{ color: theme.error }}>
                    {phoneError}
                  </p>
                ) : null}
              </div>
            </section>

            {/* Mobile Order Summary + Coupon Card */}
            <div className="md:hidden">
              <ExpressReceiptCard {...props} theme={theme} />
            </div>

            {/* Checkout Alerts & Manual WhatsApp Fallback */}
            {checkoutIssue ? (
              <div
                className={`p-4 text-start ${theme.controlRadius}`}
                style={{ background: "#FFF4ED", color: theme.error, border: "1px solid #F6D2BD" }}
              >
                <p className="m-0 text-[13px] font-semibold leading-relaxed">{checkoutIssue.message}</p>
                <button
                  type="button"
                  onClick={onDismissCheckoutIssue}
                  className="mt-1.5 min-h-9 border-none bg-transparent p-0 text-[12.5px] font-semibold underline"
                  style={{ color: theme.error }}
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
                className={`flex min-h-12 items-center justify-center px-4 py-3 text-[14.5px] font-bold no-underline ${theme.ctaRadius}`}
                style={{ background: theme.greenSoft, color: theme.green }}
              >
                فتح واتساب يدويًا
              </a>
            ) : null}
          </div>

          {/* Desktop Sticky Receipt Aside */}
          <aside className="hidden md:sticky md:top-4 md:block">
            <ExpressReceiptCard {...props} theme={theme} />
          </aside>
        </div>
      </div>

      {/* Single Sticky 1-Tap Confirm Bottom Bar */}
      <div
        className="flex-shrink-0 border-t bg-white/95 px-4 pt-2.5 backdrop-blur-xl"
        style={{
          borderColor: theme.line,
          paddingBottom: "max(0.85rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="mx-auto max-w-4xl">
          <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px]">
            <p
              id="checkout-whatsapp-instructions"
              className="m-0 truncate"
              style={{ color: theme.muted }}
            >
              اضغط «إرسال» داخل واتساب لإتمام الطلب.
            </p>
            <span className="flex-shrink-0 text-[15px] font-bold tabular-nums" style={{ color: theme.ink }}>
              <PriceWithRiyalLogo value={isFinalTotalReady ? grandTotal : totalPrice} />
            </span>
          </div>

          {missingCheckoutSteps.length > 0 ? (
            <p className="m-0 mb-2 truncate text-start text-[11.5px]" style={{ color: theme.muted }}>
              متبقي: {missingCheckoutSteps.join("، ")}
            </p>
          ) : null}

          <button
            type="button"
            onClick={onConfirmOrder}
            aria-describedby="checkout-whatsapp-instructions"
            disabled={isSubmitting}
            className={`flex h-[50px] w-full items-center justify-center gap-2 border-none text-[16px] font-bold text-white transition-opacity active:opacity-90 disabled:opacity-55 ${theme.ctaRadius}`}
            style={{ background: theme.ctaBg }}
          >
            {checkoutButtonLabel}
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

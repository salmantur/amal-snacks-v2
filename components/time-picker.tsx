"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ChevronDown, ChevronLeft, CalendarDays } from "lucide-react"
import { cn } from "@/lib/utils"
import { trapFocusOnTab } from "@/lib/dialog-focus"
import {
  formatArabicDuration,
  generateDeliveryDaySlots,
  type DeliveryDaySlots,
  isSaudiDateClosed,
  isSaudiStoreOpenForOrders,
} from "@/lib/checkout-schedule"
import { DEFAULT_SERVICE_WINDOWS, type ServiceWindow } from "@/lib/order-schedule-config"

interface TimePickerProps {
  value: string | null
  onChange: (value: string | null) => void
  minMinutes?: number
  required?: boolean
  closedDates?: string[]
  windows?: ServiceWindow[]
  scheduleDays?: DeliveryDaySlots[]
  openSignal?: number
  /** Set when the trigger button is visually hidden and opened via `openSignal` from an
   *  external control instead - keeps the invisible button out of the tab order. */
  hideTrigger?: boolean
}

export function TimePicker({
  value,
  onChange,
  minMinutes = 0,
  required = false,
  closedDates = [],
  windows = DEFAULT_SERVICE_WINDOWS,
  scheduleDays,
  openSignal = 0,
  hideTrigger = false,
}: TimePickerProps) {
  const [open, setOpen] = useState(false)
  const [selectedDayIdx, setSelectedDayIdx] = useState(0)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)

  const days = useMemo(
    () => scheduleDays ?? generateDeliveryDaySlots(minMinutes, closedDates, windows),
    [scheduleDays, closedDates, minMinutes, windows]
  )
  const safeSelectedDayIdx = days.length === 0 ? 0 : Math.min(selectedDayIdx, days.length - 1)
  const isClosedToday = isSaudiDateClosed(new Date(), closedDates)
  const isOpen = isSaudiStoreOpenForOrders(new Date(), closedDates, windows)
  const activeWindow = windows.find((w) => {
    const hour = new Date().getUTCHours() + 3 // rough Saudi hour for display purposes only
    return hour >= w.openHour && hour < w.closeHour
  })
  const hoursText = [...windows]
    .sort((a, b) => a.openHour - b.openHour)
    .map(
      (w) =>
        `${w.openHour > 12 ? w.openHour - 12 : w.openHour}${w.openHour >= 12 ? "م" : "ص"}-${w.closeHour > 12 ? w.closeHour - 12 : w.closeHour}${w.closeHour >= 12 ? "م" : "ص"}`
    )
    .join("، ")

  useEffect(() => {
    if (openSignal <= 0) return
    setOpen(true)
  }, [openSignal])

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    const previousTouchAction = document.body.style.touchAction
    const previousFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : triggerRef.current

    document.body.style.overflow = "hidden"
    document.body.style.touchAction = "none"

    const focusTimeout = window.setTimeout(() => {
      closeButtonRef.current?.focus()
    }, 0)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.clearTimeout(focusTimeout)
      window.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      document.body.style.touchAction = previousTouchAction
      previousFocused?.focus()
    }
  }, [open])

  const handleSelect = (slot: string) => {
    const day = days[safeSelectedDayIdx]
    if (!day) return
    onChange(`${day.dayLabel} ${day.dateLabel} - ${slot}`)
    setOpen(false)
  }

  const handleAsap = () => {
    onChange(null)
    setOpen(false)
  }

  const displayValue = value
    ? value
    : days.length === 0
      ? "لا توجد مواعيد متاحة الآن"
      : required
        ? "اختر موعدًا"
        : isOpen
          ? "في أقرب وقت ممكن"
          : "لا يوجد توصيل الآن - اختر موعدًا"

  return (
    <div dir="rtl">
      {/* Trigger button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex w-full items-center justify-between rounded-[14px] border-[1.5px] p-4 transition-all",
          value
            ? "border-[#B84B2B] bg-[#FDF4F1]"
            : required && !value
              ? "border-[#B84B2B]/50 bg-[#FDF4F1]/60"
              : "border-[#D2D2D7] bg-white"
        )}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="time-picker-dialog"
        tabIndex={hideTrigger ? -1 : undefined}
        aria-hidden={hideTrigger || undefined}
      >
        <div className="flex items-center gap-3">
          <div className="text-start">
            <p className="mb-0.5 text-xs font-semibold text-[#6E6E73]">{required ? "وقت الاستلام" : "موعد التوصيل"}</p>
            <p className={cn("text-sm font-bold", value ? "text-[#1D1D1F]" : "text-[#6E6E73]")}>
              {displayValue}
            </p>
          </div>
        </div>
        <ChevronLeft className="h-5 w-5 text-[#6E6E73]" />
      </button>

      {/* Open/closed badge */}
      {!required && (
        <div
          className={cn(
            "mx-1 mt-2 flex items-center gap-1.5 text-xs font-semibold",
            isOpen ? "text-[#1E6B45]" : isClosedToday ? "text-[#B84B2B]" : "text-[#6E6E73]"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isOpen ? "bg-[#1E6B45]" : isClosedToday ? "bg-[#B84B2B]" : "bg-[#6E6E73]"
            )}
          />
          {isOpen && activeWindow
            ? `متاح الآن (${activeWindow.label}) - نغلق ${activeWindow.closeHour > 12 ? activeWindow.closeHour - 12 : activeWindow.closeHour}:00 ${activeWindow.closeHour >= 12 ? "م" : "ص"}`
            : isClosedToday
              ? "اليوم مغلق لاستقبال الطلبات"
              : `ساعات العمل: ${hoursText}`}
        </div>
      )}

      {/* Apple Bottom Sheet */}
      {open && (
        <div className="fixed inset-0 z-[200]" dir="rtl">
          <div className="absolute inset-0 bg-black/45 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div
            id="time-picker-dialog"
            ref={dialogRef}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[min(85dvh,42rem)] max-w-[500px] flex-col rounded-t-[24px] bg-white outline-none"
            style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="time-picker-title"
            tabIndex={-1}
            onKeyDown={(event) => trapFocusOnTab(event, dialogRef.current)}
          >
            {/* Drag Handle */}
            <div className="flex justify-center pb-2 pt-3">
              <div className="h-1 w-10 rounded-full bg-[#D2D2D7]" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#E8E8ED] px-5 pb-3.5">
              <div className="flex items-center gap-2.5 text-start">
                <CalendarDays className="h-5 w-5 text-[#1D1D1F]" aria-hidden="true" />
                <div>
                  <h3 id="time-picker-title" className="font-serif-text m-0 text-[18px] font-black text-[#1D1D1F]">
                    اختر الموعد
                  </h3>
                  <p className="m-0 text-xs font-medium text-[#6E6E73]">ساعات العمل {hoursText}</p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F5F5F7] text-[#1D1D1F]"
                aria-label="إغلاق اختيار الموعد"
              >
                <ChevronDown className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-4">
              {/* ASAP option (only when not required) */}
              {!required && isOpen && (
                <button
                  type="button"
                  onClick={handleAsap}
                  className={cn(
                    "flex w-full items-center justify-between rounded-[14px] border-[1.5px] p-4 text-start transition-all",
                    !value
                      ? "border-[#B84B2B] bg-[#FDF4F1] text-[#1D1D1F]"
                      : "border-[#D2D2D7] bg-white text-[#1D1D1F] hover:border-[#1D1D1F]/40"
                  )}
                >
                  <div>
                    <p className="m-0 font-bold">في أقرب وقت ممكن</p>
                    <p className="mt-0.5 text-xs text-[#6E6E73]">
                      {minMinutes > 0
                        ? `وقت التحضير ~${formatArabicDuration(minMinutes)} + التوصيل`
                        : "خلال 30-60 دقيقة تقريبًا"}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-extrabold",
                      !value ? "bg-[#B84B2B] text-white" : "bg-[#ECF6F0] text-[#1E6B45]"
                    )}
                  >
                    {!value ? "✓ محدد" : "جاهز"}
                  </div>
                </button>
              )}

              {/* Day tabs */}
              {days.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-[#D2D2D7] bg-[#F5F5F7] p-4 text-start">
                  <p className="m-0 font-bold text-[#1D1D1F]">لا توجد مواعيد متاحة داخل نافذة الحجز الحالية</p>
                  <p className="mt-1 text-xs text-[#6E6E73]">احذف بعض الأيام المغلقة أو أعد المحاولة لاحقًا.</p>
                </div>
              ) : (
                <>
                  <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {days.map((day, idx) => {
                      const active = safeSelectedDayIdx === idx
                      return (
                        <button
                          key={day.date}
                          type="button"
                          onClick={() => setSelectedDayIdx(idx)}
                          className={cn(
                            "min-h-12 flex-shrink-0 rounded-[14px] px-4 py-2 text-sm font-bold transition-all",
                            active
                              ? "bg-[#1D1D1F] text-white"
                              : "bg-[#F5F5F7] text-[#1D1D1F] hover:bg-[#EAEAEF]"
                          )}
                        >
                          <span className="block">{day.dayLabel}</span>
                          <span className={cn("mt-0.5 block text-xs font-medium", active ? "text-white/75" : "text-[#6E6E73]")}>
                            {day.dateLabel}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div>
                    <p className="mb-3 text-xs font-bold text-[#6E6E73] tabular-nums">
                      {days[safeSelectedDayIdx]?.slots.length ?? 0} موعد متاح
                    </p>
                    <div className="grid grid-cols-3 gap-2.5">
                      {days[safeSelectedDayIdx]?.slots.map((slot) => {
                        const activeDay = days[safeSelectedDayIdx]
                        const isSelected = activeDay ? value === `${activeDay.dayLabel} ${activeDay.dateLabel} - ${slot}` : false
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => handleSelect(slot)}
                            className={cn(
                              "min-h-12 rounded-[12px] border-[1.5px] py-3 text-sm font-bold tabular-nums transition-all",
                              isSelected
                                ? "border-[#B84B2B] bg-[#FDF4F1] text-[#B84B2B]"
                                : "border-[#E8E8ED] bg-[#F5F5F7] text-[#1D1D1F] hover:border-[#D2D2D7] hover:bg-white"
                            )}
                          >
                            {slot}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

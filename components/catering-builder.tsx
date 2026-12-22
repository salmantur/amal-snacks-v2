"use client"

import { track } from "@/lib/store-analytics"
import { useProductView } from "@/components/store-analytics"

import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Check, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { useDeliveryAreas } from "@/hooks/use-delivery-areas"
import { PreviewDesignSwitcher, usePreviewDesign, type PreviewDesignMode } from "@/lib/preview-design"
import { cn } from "@/lib/utils"
import {
  CATERING_SWEETS,
  getCateringDishImageUrl,
  getSweetAddonPrice,
  validateMainDishes,
  validateSides,
  validateSweet,
  type CateringDish,
  type CateringSideSelection,
  type CateringTier,
} from "@/lib/catering"
import { generateCateringWhatsAppMessage } from "@/lib/data"
import { buildCheckoutWhatsAppUrl } from "@/lib/checkout-confirmation"

const APPLE_FONT = 'var(--app-font-body, -apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif)'
const EXPRESS_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'

type View = "step1" | "step2" | "step3" | "success"

const STEP_LABELS = ["الباقة والأطباق", "تفاصيل المناسبة", "إتمام الطلب"]

function StepIndicator({ step, design }: { step: 1 | 2 | 3; design: PreviewDesignMode }) {
  const isExpress = false
  const activeBg = isExpress ? "#A82B52" : "#C23862"
  return (
    <div className="flex items-center justify-center gap-2" dir="rtl">
      {STEP_LABELS.map((label, index) => {
        const stepNumber = index + 1
        const active = stepNumber === step
        const done = stepNumber < step
        return (
          <div key={label} className="flex items-center gap-2">
            {index > 0 && <div className={cn("h-px w-6 sm:w-10", isExpress ? "bg-[#CFC6B8]" : "bg-[#D2D2D7]")} />}
            <div className="flex flex-col items-center gap-1">
              <div
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex items-center justify-center rounded-full font-semibold tabular-nums",
                  isExpress ? "h-10 w-10 text-[16px] font-extrabold" : "h-8 w-8 text-sm"
                )}
                style={
                  active || done
                    ? { background: activeBg, color: "#FFFFFF" }
                    : { background: isExpress ? "#F4EFE6" : "#F5F5F7", color: isExpress ? "#4A4543" : "#6E6E73" }
                }
              >
                {done ? <Check className="h-4 w-4" /> : stepNumber}
              </div>
              <span
                className={cn(
                  "text-center leading-tight",
                  isExpress ? "max-w-[5.5rem] text-[13px] font-bold text-[#111111]" : "max-w-[4.5rem] text-[11px] text-[#6E6E73]"
                )}
              >
                {label}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DishChip({
  dish,
  sublabel,
  selected,
  disabled,
  design,
  onToggle,
}: {
  dish: CateringDish
  sublabel?: string
  selected: boolean
  disabled?: boolean
  design: PreviewDesignMode
  onToggle: () => void
}) {
  const isExpress = false
  const activeBorder = isExpress ? "#A82B52" : "#C23862"
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled && !selected}
      className={cn(
        "overflow-hidden bg-white text-center transition-all disabled:cursor-not-allowed disabled:opacity-40",
        isExpress ? "rounded-[16px]" : "rounded-[14px]"
      )}
      style={{
        border: selected ? `2.5px solid ${activeBorder}` : isExpress ? "1.5px solid #CFC6B8" : "1px solid #D2D2D7",
        background: selected && isExpress ? "#FDF1F4" : "#FFFFFF",
      }}
    >
      <span className={cn("relative block aspect-square w-full", isExpress ? "bg-[#F4EFE6]" : "bg-[#F5F5F7]")}>
        <Image src={getCateringDishImageUrl(dish)} alt={dish.name} fill sizes="(min-width: 640px) 150px, 45vw" className="object-cover" />
        {selected && (
          <span
            className={cn(
              "absolute end-2 top-2 flex items-center justify-center rounded-full text-white shadow",
              isExpress ? "h-7 w-7" : "h-5 w-5"
            )}
            style={{ background: activeBorder }}
          >
            <Check className={isExpress ? "h-4 w-4" : "h-3 w-3"} strokeWidth={3} />
          </span>
        )}
      </span>
      <span className={cn("block px-2 py-2.5", selected && isExpress ? "bg-[#FDF1F4]" : "bg-white")}>
        <span
          className={cn(
            "block leading-snug",
            isExpress
              ? "text-[15px] font-extrabold text-[#111111]"
              : "truncate text-[11.5px] font-semibold text-[#1D1D1F] sm:text-xs"
          )}
        >
          {dish.name}
        </span>
        {sublabel && (
          <span
            className={cn(
              "mt-0.5 block leading-tight",
              isExpress ? "text-[13.5px] font-bold text-[#A82B52]" : "truncate text-[10.5px] text-[#6E6E73]"
            )}
          >
            {sublabel}
          </span>
        )}
      </span>
    </button>
  )
}

function OpenSidePicker({
  sideRule,
  selectedItems,
  design,
  onToggle,
}: {
  sideRule: CateringTier["sideRule"]
  selectedItems: string[]
  design: PreviewDesignMode
  onToggle: (name: string) => void
}) {
  const isExpress = false
  return (
    <section className="mb-6">
      <h3 className={cn("mb-3 text-start", isExpress ? "text-[18px] font-extrabold text-[#111111]" : "text-[15px] font-semibold text-[#1D1D1F]")}>
        {sideRule.min === sideRule.max
          ? `اختر ${sideRule.min} مقبلات وسلطات (${selectedItems.length} من ${sideRule.max})`
          : `اختر من ${sideRule.min} إلى ${sideRule.max} مقبلات وسلطات (${selectedItems.length})`}
      </h3>
      <div className={cn("grid gap-2.5", isExpress ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3 gap-2")}>
        {sideRule.pool.map((dish) => (
          <DishChip
            key={dish.name}
            dish={dish}
            design={design}
            selected={selectedItems.includes(dish.name)}
            disabled={selectedItems.length >= sideRule.max}
            onToggle={() => onToggle(dish.name)}
          />
        ))}
      </div>
    </section>
  )
}

interface CateringFormState {
  mainDishes: string[]
  sideSelection: CateringSideSelection
  sweet: string | null
  eventDate: string
  deliveryTime: string
  deliveryArea: string
  customerName: string
  customerPhone: string
  notes: string
}

const EMPTY_FORM: CateringFormState = {
  mainDishes: [],
  sideSelection: { items: [] },
  sweet: null,
  eventDate: "",
  deliveryTime: "",
  deliveryArea: "",
  customerName: "",
  customerPhone: "",
  notes: "",
}

export function CateringBuilder({ tier }: { tier: CateringTier }) {
  useProductView(tier.id)
  const beganCheckout = useRef(false)
  const router = useRouter()
  const { design, setDesign, bannerHidden, hideBanner } = usePreviewDesign()
  const isExpress = false
  const { areas: deliveryAreas } = useDeliveryAreas()
  const [view, setView] = useState<View>("step1")
  const [form, setForm] = useState<CateringFormState>(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [orderNumber, setOrderNumber] = useState<number | null>(null)
  const [manualWhatsAppUrl, setManualWhatsAppUrl] = useState<string | null>(null)

  function toggleMainDish(name: string) {
    setForm((prev) => {
      const already = prev.mainDishes.includes(name)
      if (already) return { ...prev, mainDishes: prev.mainDishes.filter((d) => d !== name) }
      if (prev.mainDishes.length >= tier.mainDishCount) return prev
      return { ...prev, mainDishes: [...prev.mainDishes, name] }
    })
  }

  function toggleSideItem(name: string) {
    const { max } = tier.sideRule
    setForm((prev) => {
      const items = prev.sideSelection.items ?? []
      const already = items.includes(name)
      if (already) return { ...prev, sideSelection: { items: items.filter((d) => d !== name) } }
      if (items.length >= max) return prev
      return { ...prev, sideSelection: { items: [...items, name] } }
    })
  }

  const mainDishError = validateMainDishes(tier, form.mainDishes)
  const sidesError = validateSides(tier, form.sideSelection)
  const sweetError = validateSweet(form.sweet)
  const step1Valid = !mainDishError && !sidesError && !sweetError
  const step2Valid = Boolean(form.eventDate) && Boolean(form.deliveryTime) && Boolean(form.deliveryArea)

  const sweetAddonPrice = getSweetAddonPrice(form.sweet)
  const total = tier.price + sweetAddonPrice
  const sideSummaryNames = form.sideSelection.items ?? []

  const orderAttemptRef = useRef<{ body: string; key: string } | null>(null)

  async function handleSubmit() {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const body = JSON.stringify({
        tierId: tier.id,
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        eventDate: form.eventDate,
        deliveryTime: form.deliveryTime,
        deliveryArea: form.deliveryArea,
        mainDishes: form.mainDishes,
        sideSelection: form.sideSelection,
        sweet: form.sweet,
        notes: form.notes,
      })
      if (orderAttemptRef.current?.body !== body) {
        orderAttemptRef.current = { body, key: crypto.randomUUID() }
      }
      const response = await fetch("/api/catering", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": orderAttemptRef.current.key },
        body,
      })
      const data = (await response.json()) as { orderNumber?: number; error?: string }
      if (!response.ok || !data.orderNumber) {
        setSubmitError(data.error || "تعذر إرسال الطلب، حاول مرة أخرى")
        return
      }
      orderAttemptRef.current = null
      setOrderNumber(data.orderNumber)

      const message = generateCateringWhatsAppMessage({
        tierLabel: tier.label,
        mainDishes: form.mainDishes,
        sides: form.sideSelection.items ?? [],
        sweet: form.sweet,
        sweetAddonPrice,
        tierPrice: tier.price,
        total,
        customerName: form.customerName,
        customerPhone: form.customerPhone,
        eventDate: form.eventDate,
        deliveryTime: form.deliveryTime,
        deliveryArea: form.deliveryArea,
        orderNumber: data.orderNumber,
        notes: form.notes,
      })
      const whatsappUrl = buildCheckoutWhatsAppUrl(decodeURIComponent(message))
      setManualWhatsAppUrl(whatsappUrl)
      setView("success")
      window.location.href = whatsappUrl
      track("whatsapp_handoff")
    } catch {
      setSubmitError("تعذر إرسال الطلب، تحقق من الاتصال وحاول مرة أخرى")
    } finally {
      setSubmitting(false)
    }
  }

  const ctaStyle = isExpress
    ? { background: "#C23862", color: "#FFFFFF" }
    : { background: "#C23862", color: "#FFFFFF" }

  const backButtonClass = isExpress
    ? "mb-4 inline-flex min-h-11 items-center gap-1 rounded-[12px] border border-[#E5DFD6] bg-white px-3.5 text-sm font-bold text-[#1A1718]"
    : "mb-4 inline-flex min-h-11 items-center gap-1 border-none bg-transparent p-0 text-sm font-medium"

  const inputClass = isExpress
    ? "mt-1.5 h-12 rounded-[12px] border border-[#E5DFD6] bg-white text-base text-[#1A1718]"
    : "mt-1.5 h-12 rounded-[12px] border-[#86868B] bg-white text-base"

  const labelClass = isExpress ? "text-sm font-bold text-[#1A1718]" : "text-[13px] font-medium text-[#1D1D1F]"

  return (
    <div
      className={cn("min-h-dvh", isExpress ? "bg-[#FAF8F5] text-[#1A1718]" : "bg-white text-[#1D1D1F]")}
      dir="rtl"
      style={{ fontFamily: isExpress ? EXPRESS_FONT : APPLE_FONT }}
    >
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />

      <header
        className={cn(
          "sticky top-0 z-20 flex items-center justify-between border-b px-4 backdrop-blur-xl",
          isExpress ? "min-h-[58px] border-[#CFC6B8] bg-white" : "h-12 border-[#E8E8ED] bg-white/92"
        )}
      >
        <p className={cn("m-0 text-[#111111]", isExpress ? "text-[20px] font-extrabold" : "text-[17px] font-semibold text-[#1D1D1F]")}>
          أمل سناك
        </p>
        <p className={cn("m-0", isExpress ? "text-[15px] font-bold text-[#4A4543]" : "text-[13px] text-[#6E6E73]")}>
          {tier.label}
        </p>
      </header>

      {view === "step1" && (
        <div className="mx-auto max-w-2xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
          <button
            type="button"
            onClick={() => router.push(`/catering?design=${design}`)}
            className={backButtonClass}
            style={isExpress ? undefined : { color: "#C23862" }}
          >
            <ChevronRight className="h-4 w-4" />
            رجوع
          </button>
          <div className="mb-7">
            <StepIndicator step={1} design={design} />
          </div>
          <h2 className={cn("mb-1 text-start text-[24px] text-[#111111]", isExpress ? "font-extrabold" : "font-semibold text-[#1D1D1F]")}>
            اختر أطباق الباقة
          </h2>
          <p className={cn("mb-6 text-start", isExpress ? "text-[16px] font-medium text-[#4A4543]" : "text-sm text-[#6E6E73]")}>
            {tier.label}
          </p>

          <section className="mb-6">
            <h3 className={cn("mb-3 text-start", isExpress ? "text-[18px] font-extrabold text-[#111111]" : "text-[15px] font-semibold text-[#1D1D1F]")}>
              اختر {tier.mainDishCount} سخانات ({form.mainDishes.length} من {tier.mainDishCount})
            </h3>
            <div className={cn("grid gap-2.5", isExpress ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3 gap-2")}>
              {tier.mainDishPool.map((dish) => (
                <DishChip
                  key={dish.name}
                  dish={dish}
                  design={design}
                  selected={form.mainDishes.includes(dish.name)}
                  disabled={form.mainDishes.length >= tier.mainDishCount}
                  onToggle={() => toggleMainDish(dish.name)}
                />
              ))}
            </div>
          </section>

          <OpenSidePicker
            sideRule={tier.sideRule}
            selectedItems={form.sideSelection.items ?? []}
            design={design}
            onToggle={toggleSideItem}
          />

          <section className="mb-8">
            <h3 className={cn("mb-3 text-start", isExpress ? "text-[18px] font-extrabold text-[#111111]" : "text-[15px] font-semibold text-[#1D1D1F]")}>
              إضافة حلا (اختياري)
            </h3>
            <div className={cn("grid gap-2.5", isExpress ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3 gap-2")}>
              {CATERING_SWEETS.map((dish) => {
                const selected = form.sweet === dish.name
                return (
                  <DishChip
                    key={dish.name}
                    dish={dish}
                    design={design}
                    sublabel={`+${dish.price} ريال`}
                    selected={selected}
                    onToggle={() => setForm((prev) => ({ ...prev, sweet: selected ? null : dish.name }))}
                  />
                )
              })}
            </div>
          </section>

          <Button
            type="button"
            disabled={!step1Valid}
            onClick={() => setView("step2")}
            className={cn(
              "w-full border-none disabled:opacity-40",
              isExpress
                ? "h-14 rounded-[16px] text-[18px] font-extrabold"
                : "h-[50px] rounded-[10px] text-base font-normal"
            )}
            style={ctaStyle}
          >
            التالي
          </Button>
        </div>
      )}

      {view === "step2" && (
        <div className="mx-auto max-w-2xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
          <button
            type="button"
            onClick={() => setView("step1")}
            className={backButtonClass}
            style={isExpress ? undefined : { color: "#C23862" }}
          >
            <ChevronRight className="h-4 w-4" />
            رجوع
          </button>
          <div className="mb-7">
            <StepIndicator step={2} design={design} />
          </div>
          <h2 className={cn("mb-5 text-start text-[24px] text-[#111111]", isExpress ? "font-extrabold" : "font-semibold text-[#1D1D1F]")}>
            تفاصيل المناسبة
          </h2>

          <div
            className={cn(
              "space-y-4 p-5",
              isExpress
                ? "rounded-[20px] border-[1.5px] border-[#CFC6B8] bg-white"
                : "rounded-[18px] bg-[#F5F5F7]"
            )}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="event-date" className={labelClass}>تاريخ المناسبة</Label>
                <Input
                  id="event-date"
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, eventDate: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <Label htmlFor="delivery-time" className={labelClass}>وقت التوصيل</Label>
                <Input
                  id="delivery-time"
                  type="time"
                  value={form.deliveryTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, deliveryTime: e.target.value }))}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="delivery-area" className={labelClass}>منطقة التوصيل</Label>
              <Select value={form.deliveryArea} onValueChange={(value) => setForm((prev) => ({ ...prev, deliveryArea: value }))}>
                <SelectTrigger id="delivery-area" className={inputClass}>
                  <SelectValue placeholder="اختر منطقة التوصيل" />
                </SelectTrigger>
                <SelectContent>
                  {deliveryAreas.map((area) => (
                    <SelectItem key={area.id} value={area.name}>
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="customer-name" className={labelClass}>الاسم</Label>
                <Input
                  id="customer-name"
                  value={form.customerName}
                  onChange={(e) => setForm((prev) => ({ ...prev, customerName: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <Label htmlFor="customer-phone" className={labelClass}>رقم الجوال</Label>
                <Input
                  id="customer-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  value={form.customerPhone}
                  onChange={(e) => setForm((prev) => ({ ...prev, customerPhone: e.target.value }))}
                  className={cn(inputClass, "tabular-nums")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes" className={labelClass}>ملاحظات إضافية (اختياري)</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                className={
                  isExpress
                    ? "mt-1.5 rounded-[14px] border-[1.5px] border-[#CFC6B8] bg-[#FFFDF9] text-[18px]"
                    : "mt-1.5 rounded-[12px] border-[#86868B] bg-white text-base"
                }
                rows={3}
              />
            </div>
          </div>

          <Button
            type="button"
            disabled={!step2Valid}
            onClick={() => {
              if (!beganCheckout.current) track("begin_checkout", [{ id: tier.id }])
              beganCheckout.current = true
              setView("step3")
            }}
            className={cn(
              "mt-6 w-full border-none disabled:opacity-40",
              isExpress
                ? "h-14 rounded-[16px] text-[18px] font-extrabold"
                : "h-[50px] rounded-[10px] text-base font-normal"
            )}
            style={ctaStyle}
          >
            التالي
          </Button>
        </div>
      )}

      {view === "step3" && (
        <div className="mx-auto max-w-2xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
          <button
            type="button"
            onClick={() => setView("step2")}
            className={backButtonClass}
            style={isExpress ? undefined : { color: "#C23862" }}
          >
            <ChevronRight className="h-4 w-4" />
            رجوع
          </button>
          <div className="mb-7">
            <StepIndicator step={3} design={design} />
          </div>
          <h2 className={cn("mb-5 text-start text-[24px] text-[#111111]", isExpress ? "font-extrabold" : "font-semibold text-[#1D1D1F]")}>
            مراجعة الطلب
          </h2>

          <div
            className={cn(
              "bg-white p-5",
              isExpress
                ? "rounded-[20px] border-[1.5px] border-[#CFC6B8]"
                : "rounded-[18px] border border-[#D2D2D7]"
            )}
          >
            <div className={cn("mb-4 flex items-center justify-between border-b pb-3.5", isExpress ? "border-[#CFC6B8]" : "border-[#E8E8ED]")}>
              <span className={cn("text-[#111111]", isExpress ? "text-[18px] font-extrabold" : "text-[16px] font-semibold text-[#1D1D1F]")}>
                {tier.label}
              </span>
              <span className={cn(isExpress ? "text-[22px] font-extrabold text-[#A82B52]" : "text-[20px] font-semibold text-[#1D1D1F]")}>
                <PriceWithRiyalLogo value={total.toLocaleString("ar-SA")} />
              </span>
            </div>

            <dl className={cn("space-y-3", isExpress ? "text-[16px]" : "text-sm")}>
              <div className="flex justify-between gap-4">
                <dt className={isExpress ? "font-bold text-[#4A4543]" : "text-[#6E6E73]"}>السخانات</dt>
                <dd className="text-start font-bold text-[#111111]">{form.mainDishes.join("، ")}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className={isExpress ? "font-bold text-[#4A4543]" : "text-[#6E6E73]"}>مقبلات وسلطات</dt>
                <dd className="text-start font-bold text-[#111111]">{sideSummaryNames.join("، ")}</dd>
              </div>
              {form.sweet && (
                <div className="flex justify-between gap-4">
                  <dt className={isExpress ? "font-bold text-[#4A4543]" : "text-[#6E6E73]"}>حلا</dt>
                  <dd className="text-start font-bold text-[#111111]">
                    {form.sweet}
                    {sweetAddonPrice > 0 ? ` (+${sweetAddonPrice} ريال)` : ""}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className={isExpress ? "font-bold text-[#4A4543]" : "text-[#6E6E73]"}>تاريخ المناسبة</dt>
                <dd className="font-bold tabular-nums text-[#111111]">{form.eventDate}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className={isExpress ? "font-bold text-[#4A4543]" : "text-[#6E6E73]"}>وقت التوصيل</dt>
                <dd className="font-bold tabular-nums text-[#111111]">{form.deliveryTime}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className={isExpress ? "font-bold text-[#4A4543]" : "text-[#6E6E73]"}>منطقة التوصيل</dt>
                <dd className="font-bold text-[#111111]">{form.deliveryArea}</dd>
              </div>
            </dl>

            <p
              className={cn(
                "mt-4 p-3.5 text-start leading-relaxed",
                isExpress
                  ? "rounded-[14px] bg-[#F4EFE6] text-[14.5px] font-medium text-[#4A4543]"
                  : "rounded-[12px] bg-[#F5F5F7] text-xs text-[#6E6E73]"
              )}
            >
              الأدوات والتغليف غير مشمولة ضمن السعر — يمكن إضافتها عند التأكيد عبر واتساب. السعر النهائي والإضافات تؤكد عبر واتساب حسب تفاصيل مناسبتك
            </p>
          </div>

          {submitError && (
            <p className={cn("mt-4 text-start font-bold text-[#B52B1D]", isExpress ? "text-[15.5px]" : "text-sm")}>
              {submitError}
            </p>
          )}

          <p id="catering-whatsapp-instructions" className={cn("mt-6 text-center", isExpress ? "text-[15.5px] font-bold text-[#4A4543]" : "text-sm text-[#6E6E73]")}>
            اضغط «إرسال» داخل واتساب لإتمام طلب المناسبة.
          </p>
          <Button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            aria-describedby="catering-whatsapp-instructions"
            className={cn(
              "mt-2.5 w-full border-none",
              isExpress
                ? "h-14 rounded-[16px] text-[18px] font-extrabold"
                : "h-[52px] rounded-[10px] text-base font-normal"
            )}
            style={isExpress ? { background: "#19613D", color: "#FFFFFF" } : ctaStyle}
          >
            {submitting ? "جاري حفظ الطلب…" : "تأكيد الطلب"}
          </Button>
        </div>
      )}

      {view === "success" && (
        <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
          <div
            className={cn(
              "flex h-16 w-16 items-center justify-center rounded-full",
              isExpress ? "bg-[#19613D] text-white" : "bg-[#ECF6F0] text-[#1E6B45]"
            )}
          >
            <Check className="h-8 w-8" />
          </div>
          <h2 className={cn("text-2xl text-[#111111]", isExpress ? "font-extrabold" : "font-semibold text-[#1D1D1F]")}>
            طلبك جاهز للإرسال
          </h2>
          {orderNumber && (
            <p className={cn("tabular-nums", isExpress ? "text-[16px] font-bold text-[#4A4543]" : "text-sm text-[#6E6E73]")}>
              رقم الطلب: #{orderNumber}
            </p>
          )}
          <p className={isExpress ? "text-[16px] font-bold text-[#19613D]" : "text-sm text-[#6E6E73]"}>
            اضغط «إرسال» داخل واتساب لإتمام طلب المناسبة.
          </p>
          {manualWhatsAppUrl && (
            <a
              href={manualWhatsAppUrl}
              className={cn(
                "mt-2 flex w-full items-center justify-center text-white no-underline",
                isExpress
                  ? "h-14 rounded-[16px] text-[18px] font-extrabold"
                  : "h-[50px] rounded-[10px] text-base font-normal"
              )}
              style={{ background: isExpress ? "#19613D" : "#1E6B45" }}
            >
              فتح واتساب يدويًا
            </a>
          )}
          <Button
            type="button"
            onClick={() => router.push(`/?design=${design}`)}
            className={cn(
              "mt-1 w-full bg-[#111111] text-white hover:bg-[#111111]/90",
              isExpress
                ? "h-14 rounded-[16px] text-[17px] font-extrabold"
                : "h-12 rounded-[10px] text-base font-normal"
            )}
          >
            العودة للصفحة الرئيسية
          </Button>
        </div>
      )}
    </div>
  )
}

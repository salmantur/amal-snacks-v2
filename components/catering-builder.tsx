"use client"

import { useState } from "react"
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
import { generateCateringWhatsAppMessage, WHATSAPP_NUMBER } from "@/lib/data"

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'
const ASOS_FONT = "var(--font-asos-sans), var(--font-tajawal), sans-serif"

type View = "step1" | "step2" | "step3" | "success"

const STEP_LABELS = ["الباقة والأطباق", "تفاصيل المناسبة", "إتمام الطلب"]

function StepIndicator({ step, design }: { step: 1 | 2 | 3; design: PreviewDesignMode }) {
  const isAsos = design === "asos"
  const activeBg = isAsos ? "#111111" : "#0071E3"
  return (
    <div className="flex items-center justify-center gap-2" dir="rtl">
      {STEP_LABELS.map((label, index) => {
        const stepNumber = index + 1
        const active = stepNumber === step
        const done = stepNumber < step
        return (
          <div key={label} className="flex items-center gap-2">
            {index > 0 && <div className="h-px w-6 bg-[#D2D2D7] sm:w-10" />}
            <div className="flex flex-col items-center gap-1">
              <div
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex h-8 w-8 items-center justify-center text-sm font-semibold tabular-nums",
                  isAsos ? "" : "rounded-full"
                )}
                style={
                  active || done
                    ? { background: activeBg, color: "#FFFFFF" }
                    : { background: "#F5F5F7", color: "#6E6E73" }
                }
              >
                {done ? <Check className="h-4 w-4" /> : stepNumber}
              </div>
              <span className="max-w-[4.5rem] text-center text-[11px] leading-tight text-[#6E6E73]">{label}</span>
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
  const isAsos = design === "asos"
  const activeBorder = isAsos ? "#111111" : "#0071E3"
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled && !selected}
      className={cn(
        "overflow-hidden bg-white text-center transition-all disabled:cursor-not-allowed disabled:opacity-40",
        isAsos ? "" : "rounded-[14px]"
      )}
      style={{
        border: selected ? `2px solid ${activeBorder}` : "1px solid #D2D2D7",
      }}
    >
      <span className="relative block aspect-square w-full bg-[#F5F5F7]">
        <Image src={getCateringDishImageUrl(dish)} alt={dish.name} fill sizes="(min-width: 640px) 150px, 30vw" className="object-cover" />
        {selected && (
          <span
            className={cn("absolute end-1.5 top-1.5 flex h-5 w-5 items-center justify-center text-white shadow", !isAsos && "rounded-full")}
            style={{ background: activeBorder }}
          >
            <Check className="h-3 w-3" />
          </span>
        )}
      </span>
      <span className="block bg-white px-1.5 py-2">
        <span className="block truncate text-[11.5px] font-semibold leading-tight text-[#1D1D1F] sm:text-xs">{dish.name}</span>
        {sublabel && <span className="mt-0.5 block truncate text-[10.5px] leading-tight text-[#6E6E73]">{sublabel}</span>}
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
  return (
    <section className="mb-6">
      <h3 className="mb-2.5 text-start text-[15px] font-semibold text-[#1D1D1F]">
        {sideRule.min === sideRule.max
          ? `اختر ${sideRule.min} مقبلات وسلطات (${selectedItems.length} من ${sideRule.max})`
          : `اختر من ${sideRule.min} إلى ${sideRule.max} مقبلات وسلطات (${selectedItems.length})`}
      </h3>
      <div className="grid grid-cols-3 gap-2">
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
  const router = useRouter()
  const { design, setDesign, bannerHidden, hideBanner } = usePreviewDesign()
  const isAsos = design === "asos"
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

  async function handleSubmit() {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const response = await fetch("/api/catering", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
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
        }),
      })
      const data = (await response.json()) as { orderNumber?: number; error?: string }
      if (!response.ok || !data.orderNumber) {
        setSubmitError(data.error || "تعذر إرسال الطلب، حاول مرة أخرى")
        return
      }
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
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`
      setManualWhatsAppUrl(whatsappUrl)
      setView("success")
      window.location.href = whatsappUrl
    } catch {
      setSubmitError("تعذر إرسال الطلب، تحقق من الاتصال وحاول مرة أخرى")
    } finally {
      setSubmitting(false)
    }
  }

  const ctaStyle = isAsos
    ? { background: "#018849", color: "#FFFFFF" }
    : { background: "#0071E3", color: "#FFFFFF" }

  return (
    <div
      className="min-h-dvh bg-white text-[#1D1D1F]"
      dir="rtl"
      style={{ fontFamily: isAsos ? ASOS_FONT : APPLE_FONT }}
    >
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />

      <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-[#E8E8ED] bg-white/92 px-4 backdrop-blur-xl">
        <p className={cn("m-0 text-[17px] text-[#1D1D1F]", isAsos ? "font-extrabold" : "font-semibold")}>أمل سناك</p>
        <p className="m-0 text-[13px] text-[#6E6E73]">{tier.label}</p>
      </header>

      {view === "step1" && (
        <div className="mx-auto max-w-2xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6">
          <button
            type="button"
            onClick={() => router.push(`/catering?design=${design}`)}
            className="mb-4 inline-flex min-h-11 items-center gap-1 border-none bg-transparent p-0 text-sm font-medium"
            style={{ color: isAsos ? "#111111" : "#0071E3" }}
          >
            <ChevronRight className="h-4 w-4" />
            رجوع
          </button>
          <div className="mb-7">
            <StepIndicator step={1} design={design} />
          </div>
          <h2 className={cn("mb-1 text-start text-[24px] text-[#1D1D1F]", isAsos ? "font-extrabold" : "font-semibold")}>
            اختر أطباق الباقة
          </h2>
          <p className="mb-6 text-start text-sm text-[#6E6E73]">{tier.label}</p>

          <section className="mb-6">
            <h3 className="mb-2.5 text-start text-[15px] font-semibold text-[#1D1D1F]">
              اختر {tier.mainDishCount} سخانات ({form.mainDishes.length} من {tier.mainDishCount})
            </h3>
            <div className="grid grid-cols-3 gap-2">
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
            <h3 className="mb-2.5 text-start text-[15px] font-semibold text-[#1D1D1F]">إضافة حلا (اختياري)</h3>
            <div className="grid grid-cols-3 gap-2">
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
            className={cn("h-[50px] w-full border-none text-base disabled:opacity-40", isAsos ? "rounded-none font-extrabold" : "rounded-[10px] font-normal")}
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
            className="mb-4 inline-flex min-h-11 items-center gap-1 border-none bg-transparent p-0 text-sm font-medium"
            style={{ color: isAsos ? "#111111" : "#0071E3" }}
          >
            <ChevronRight className="h-4 w-4" />
            رجوع
          </button>
          <div className="mb-7">
            <StepIndicator step={2} design={design} />
          </div>
          <h2 className={cn("mb-5 text-start text-[24px] text-[#1D1D1F]", isAsos ? "font-extrabold" : "font-semibold")}>
            تفاصيل المناسبة
          </h2>

          <div className={cn("space-y-4 bg-[#F5F5F7] p-5", !isAsos && "rounded-[18px]")}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="event-date" className="text-[13px] font-medium text-[#1D1D1F]">تاريخ المناسبة</Label>
                <Input
                  id="event-date"
                  type="date"
                  value={form.eventDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, eventDate: e.target.value }))}
                  className={cn("mt-1.5 h-12 bg-white text-base", isAsos ? "rounded-none border-[#D4D4D8]" : "rounded-[12px] border-[#86868B]")}
                />
              </div>
              <div>
                <Label htmlFor="delivery-time" className="text-[13px] font-medium text-[#1D1D1F]">وقت التوصيل</Label>
                <Input
                  id="delivery-time"
                  type="time"
                  value={form.deliveryTime}
                  onChange={(e) => setForm((prev) => ({ ...prev, deliveryTime: e.target.value }))}
                  className={cn("mt-1.5 h-12 bg-white text-base", isAsos ? "rounded-none border-[#D4D4D8]" : "rounded-[12px] border-[#86868B]")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="delivery-area" className="text-[13px] font-medium text-[#1D1D1F]">منطقة التوصيل</Label>
              <Select value={form.deliveryArea} onValueChange={(value) => setForm((prev) => ({ ...prev, deliveryArea: value }))}>
                <SelectTrigger
                  id="delivery-area"
                  className={cn("mt-1.5 h-12 bg-white text-base", isAsos ? "rounded-none border-[#D4D4D8]" : "rounded-[12px] border-[#86868B]")}
                >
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
                <Label htmlFor="customer-name" className="text-[13px] font-medium text-[#1D1D1F]">الاسم</Label>
                <Input
                  id="customer-name"
                  value={form.customerName}
                  onChange={(e) => setForm((prev) => ({ ...prev, customerName: e.target.value }))}
                  className={cn("mt-1.5 h-12 bg-white text-base", isAsos ? "rounded-none border-[#D4D4D8]" : "rounded-[12px] border-[#86868B]")}
                />
              </div>
              <div>
                <Label htmlFor="customer-phone" className="text-[13px] font-medium text-[#1D1D1F]">رقم الجوال</Label>
                <Input
                  id="customer-phone"
                  type="tel"
                  inputMode="tel"
                  dir="ltr"
                  value={form.customerPhone}
                  onChange={(e) => setForm((prev) => ({ ...prev, customerPhone: e.target.value }))}
                  className={cn("mt-1.5 h-12 bg-white text-base tabular-nums", isAsos ? "rounded-none border-[#D4D4D8]" : "rounded-[12px] border-[#86868B]")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes" className="text-[13px] font-medium text-[#1D1D1F]">ملاحظات إضافية (اختياري)</Label>
              <Textarea
                id="notes"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                className={cn("mt-1.5 bg-white text-base", isAsos ? "rounded-none border-[#D4D4D8]" : "rounded-[12px] border-[#86868B]")}
                rows={3}
              />
            </div>
          </div>

          <Button
            type="button"
            disabled={!step2Valid}
            onClick={() => setView("step3")}
            className={cn("mt-6 h-[50px] w-full border-none text-base disabled:opacity-40", isAsos ? "rounded-none font-extrabold" : "rounded-[10px] font-normal")}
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
            className="mb-4 inline-flex min-h-11 items-center gap-1 border-none bg-transparent p-0 text-sm font-medium"
            style={{ color: isAsos ? "#111111" : "#0071E3" }}
          >
            <ChevronRight className="h-4 w-4" />
            رجوع
          </button>
          <div className="mb-7">
            <StepIndicator step={3} design={design} />
          </div>
          <h2 className={cn("mb-5 text-start text-[24px] text-[#1D1D1F]", isAsos ? "font-extrabold" : "font-semibold")}>
            مراجعة الطلب
          </h2>

          <div className={cn("border border-[#D2D2D7] bg-white p-5", !isAsos && "rounded-[18px]")}>
            <div className="mb-4 flex items-center justify-between border-b border-[#E8E8ED] pb-3.5">
              <span className="text-[16px] font-semibold text-[#1D1D1F]">{tier.label}</span>
              <span className="text-[20px] font-semibold text-[#1D1D1F]">
                <PriceWithRiyalLogo value={total.toLocaleString("ar-SA")} />
              </span>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[#6E6E73]">السخانات</dt>
                <dd className="text-start font-medium text-[#1D1D1F]">{form.mainDishes.join("، ")}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6E6E73]">مقبلات وسلطات</dt>
                <dd className="text-start font-medium text-[#1D1D1F]">{sideSummaryNames.join("، ")}</dd>
              </div>
              {form.sweet && (
                <div className="flex justify-between gap-4">
                  <dt className="text-[#6E6E73]">حلا</dt>
                  <dd className="text-start font-medium text-[#1D1D1F]">
                    {form.sweet}
                    {sweetAddonPrice > 0 ? ` (+${sweetAddonPrice} ريال)` : ""}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-[#6E6E73]">تاريخ المناسبة</dt>
                <dd className="font-medium tabular-nums text-[#1D1D1F]">{form.eventDate}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6E6E73]">وقت التوصيل</dt>
                <dd className="font-medium tabular-nums text-[#1D1D1F]">{form.deliveryTime}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#6E6E73]">منطقة التوصيل</dt>
                <dd className="font-medium text-[#1D1D1F]">{form.deliveryArea}</dd>
              </div>
            </dl>

            <p className={cn("mt-4 bg-[#F5F5F7] p-3 text-start text-xs leading-relaxed text-[#6E6E73]", !isAsos && "rounded-[12px]")}>
              الأدوات والتغليف غير مشمولة ضمن السعر — يمكن إضافتها عند التأكيد عبر واتساب. السعر النهائي والإضافات تؤكد عبر واتساب حسب تفاصيل مناسبتك
            </p>
          </div>

          {submitError && <p className="mt-4 text-start text-sm font-medium text-[#C93400]">{submitError}</p>}

          <p id="catering-whatsapp-instructions" className="mt-6 text-center text-sm text-[#6E6E73]">
            اضغط «إرسال» داخل واتساب لإتمام طلب المناسبة.
          </p>
          <Button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            aria-describedby="catering-whatsapp-instructions"
            className={cn("mt-2.5 h-[52px] w-full border-none text-base", isAsos ? "rounded-none font-extrabold" : "rounded-[10px] font-normal")}
            style={ctaStyle}
          >
            {submitting ? "جاري حفظ الطلب…" : "تأكيد الطلب"}
          </Button>
        </div>
      )}

      {view === "success" && (
        <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
          <div className={cn("flex h-16 w-16 items-center justify-center bg-[#ECF6F0] text-[#1E6B45]", !isAsos && "rounded-full")}>
            <Check className="h-8 w-8" />
          </div>
          <h2 className={cn("text-2xl text-[#1D1D1F]", isAsos ? "font-extrabold" : "font-semibold")}>طلبك جاهز للإرسال</h2>
          {orderNumber && <p className="text-sm tabular-nums text-[#6E6E73]">رقم الطلب: #{orderNumber}</p>}
          <p className="text-sm text-[#6E6E73]">اضغط «إرسال» داخل واتساب لإتمام طلب المناسبة.</p>
          {manualWhatsAppUrl && (
            <a
              href={manualWhatsAppUrl}
              className={cn("mt-2 flex h-[50px] w-full items-center justify-center text-base text-white no-underline", isAsos ? "font-extrabold" : "rounded-[10px] font-normal")}
              style={{ background: isAsos ? "#018849" : "#1E6B45" }}
            >
              فتح واتساب يدويًا
            </a>
          )}
          <Button
            type="button"
            onClick={() => router.push(`/?design=${design}`)}
            className={cn("mt-1 h-12 w-full bg-[#1D1D1F] text-base text-white hover:bg-[#1D1D1F]/90", isAsos ? "rounded-none font-extrabold" : "rounded-[10px] font-normal")}
          >
            العودة للصفحة الرئيسية
          </Button>
        </div>
      )}
    </div>
  )
}

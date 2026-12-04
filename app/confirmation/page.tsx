"use client"

import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useMenuReturnHref } from "@/lib/menu-return"
import { Suspense, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  MapPin,
  MessageCircle,
  Pencil,
  ShoppingBag,
} from "lucide-react"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"
import { cn } from "@/lib/utils"
import { decodePossibleMojibake } from "@/lib/text"
import { buildCheckoutWhatsAppUrl, readCheckoutConfirmation, readLegacyWhatsAppMessage } from "@/lib/checkout-confirmation"

function isLikelyIOSDevice() {
  if (typeof navigator === "undefined") return false
  return /iPad|iPhone|iPod/i.test(navigator.userAgent)
}

function ConfirmationContent({ searchParams }: { searchParams: ReturnType<typeof useSearchParams> }) {
  const menuReturnHref = useMenuReturnHref()
  const confirmationId = searchParams.get("order")
  const [storedOrder, setStoredOrder] = useState<ReturnType<typeof readCheckoutConfirmation>>()
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [showEditor, setShowEditor] = useState(false)
  // Desktop checkout already opens WhatsApp itself (a popup primed before the async save)
  // before ever navigating here - waOpened=1 says so, so the auto-open effect below doesn't
  // fire a second, redundant tab on top of it.
  const [whatsAppOpened, setWhatsAppOpened] = useState(() => searchParams.get("waOpened") === "1")

  useEffect(() => {
    if (!confirmationId) return
    const order = readCheckoutConfirmation(confirmationId)
    setStoredOrder(order)
    setWhatsAppOpened(order?.whatsAppOpened ?? false)
  }, [confirmationId])

  const legacyParam = (key: string) => (confirmationId ? "" : searchParams.get(key) || "")
  const name = storedOrder?.name ?? decodePossibleMojibake(legacyParam("name"))
  const area = storedOrder?.area ?? decodePossibleMojibake(legacyParam("area"))
  const totalValue = storedOrder?.total ?? Number(legacyParam("total"))
  const discountValue = storedOrder?.discount ?? Number(legacyParam("discount"))
  const couponCode = storedOrder?.code ?? decodePossibleMojibake(legacyParam("code"))
  const type = storedOrder?.type ?? legacyParam("type")
  const time = decodePossibleMojibake((storedOrder?.time ?? legacyParam("time")) || "غير محدد")
  const isPickup = type === "pickup"

  const initialText = storedOrder?.message ?? readLegacyWhatsAppMessage(legacyParam("wa"))
  const [messageText, setMessageText] = useState(initialText)

  useEffect(() => {
    setMessageText(initialText)
  }, [initialText])

  const finalWaUrl = buildCheckoutWhatsAppUrl(initialText ? messageText : "")

  const showFeedback = (message: string) => {
    setFeedback(message)
    window.setTimeout(
      () => setFeedback((current) => (current === message ? null : current)),
      2200
    )
  }

  const orderSummary = useMemo(() => {
    const lines = [
      `الاسم: ${name || "-"}`,
      `نوع الطلب: ${isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`}`,
      `${isPickup ? "وقت الاستلام" : "موعد التوصيل"}: ${time || "-"}`,
      discountValue > 0 ? `الخصم: ${discountValue}${couponCode ? ` (${couponCode})` : ""}` : null,
      `الإجمالي: ${totalValue > 0 ? `${totalValue} ريال` : "-"}`,
    ]

    return lines.filter(Boolean).join("\n")
  }, [area, couponCode, discountValue, isPickup, name, time, totalValue])

  const handleOpenWhatsApp = (isManual = false) => {
    if (!finalWaUrl) {
      showFeedback("تعذر تجهيز رابط واتساب")
      return
    }

    setWhatsAppOpened(true)

    if (isLikelyIOSDevice()) {
      window.location.href = finalWaUrl
      return
    }

    const opened = window.open(finalWaUrl, "_blank", "noopener,noreferrer")
    if (!opened && isManual) {
      showFeedback("يبدو أن المتصفح حظر النافذة المنبثقة — اسمح بفتح واتساب أو انسخ الملخص.")
    }
  }

  // Try the handoff if checkout has not attempted it. The button also works when a popup is blocked.
  useEffect(() => {
    if (!finalWaUrl || whatsAppOpened) return
    handleOpenWhatsApp(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finalWaUrl])

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(orderSummary)
      setCopied(true)
      showFeedback("تم نسخ ملخص الطلب")
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      showFeedback("تعذر النسخ، حاول مرة أخرى")
    }
  }

  return (
    <main
      className="min-h-dvh bg-white px-4 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]"
      dir="rtl"
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        {/* Apple-style Confirmation Header Card */}
        <section className="rounded-[24px] bg-[#F5F5F7] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="text-start">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECF6F0] px-3 py-1 text-[11.5px] font-extrabold text-[#1E6B45]">
                تم حفظ الطلب بنجاح
              </span>
              <h1 className="font-serif-text mt-2.5 text-[28px] font-black leading-[1.15] text-[#1D1D1F]">
                طلبك جاهز للإرسال
              </h1>
              <p className="mt-1.5 text-sm leading-6 text-[#6E6E73]">
                اضغط «إرسال» داخل واتساب لإتمام الطلب.
              </p>
            </div>

            <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-[18px] bg-[#ECF6F0] text-[#1E6B45]">
              <CheckCircle2 className="h-8 w-8" strokeWidth={1.8} />
            </div>
          </div>

          {feedback ? (
            <div
              role="status"
              className="mt-4 rounded-[14px] border border-[#CBE6D6] bg-[#ECF6F0] px-4 py-3 text-start text-sm font-bold text-[#1E6B45]"
            >
              {feedback}
            </div>
          ) : null}
        </section>

        {/* Apple Order Ledger Summary */}
        <section className="rounded-[22px] border border-[#E8E8ED] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-start">
              <h2 className="font-serif-text m-0 text-[18px] font-black text-[#1D1D1F]">ملخص الطلب</h2>
              <p className="mt-0.5 text-[13px] text-[#6E6E73]">راجع المعلومات بسرعة قبل الإرسال.</p>
            </div>
            <span className="rounded-full bg-[#F5F5F7] px-3 py-1 text-xs font-extrabold text-[#1D1D1F]">
              {isPickup ? "استلام" : "توصيل"}
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {name ? (
              <div className="flex items-center gap-3 rounded-[14px] bg-[#F5F5F7] px-3.5 py-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] bg-white text-[#1D1D1F]">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div className="text-start">
                  <p className="m-0 text-xs font-semibold text-[#6E6E73]">الاسم</p>
                  <p className="m-0 mt-0.5 text-[14.5px] font-bold text-[#1D1D1F]">{name}</p>
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-3 rounded-[14px] bg-[#F5F5F7] px-3.5 py-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] bg-white text-[#1D1D1F]">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="text-start">
                <p className="m-0 text-xs font-semibold text-[#6E6E73]">نوع الطلب</p>
                <p className="m-0 mt-0.5 text-[14.5px] font-bold text-[#1D1D1F]">
                  {isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-[14px] bg-[#F5F5F7] px-3.5 py-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] bg-white text-[#B84B2B]">
                <Clock3 className="h-4 w-4" />
              </div>
              <div className="text-start">
                <p className="m-0 text-xs font-semibold text-[#6E6E73]">
                  {isPickup ? "وقت الاستلام" : "موعد التوصيل"}
                </p>
                <p className="m-0 mt-0.5 text-[14.5px] font-bold text-[#1D1D1F]">{time}</p>
              </div>
            </div>

            <div className="rounded-[16px] border border-[#CBE6D6] bg-[#ECF6F0] px-4 py-3.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-extrabold text-[#1D1D1F]">الإجمالي النهائي</span>
                <PriceWithRiyalLogo value={totalValue} className="text-[19px] font-black text-[#1E6B45]" />
              </div>
              {discountValue > 0 ? (
                <p className="m-0 mt-2 flex items-center justify-start gap-1 text-start text-xs font-bold text-[#1E6B45]">
                  تم تطبيق خصم بقيمة <PriceWithRiyalLogo value={discountValue} />
                  {couponCode ? ` عبر الكود ${couponCode}` : ""}
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] border border-[#D2D2D7] bg-white text-sm font-extrabold text-[#1D1D1F] transition-transform active:scale-[0.99]"
          >
            <Copy className="h-4 w-4" />
            {copied ? "تم النسخ" : "نسخ ملخص الطلب"}
          </button>
        </section>

        {/* WhatsApp Message Card */}
        <section className="rounded-[22px] border border-[#E8E8ED] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-start">
              <h2 className="font-serif-text m-0 text-[18px] font-black text-[#1D1D1F]">رسالة واتساب</h2>
              <p className="mt-0.5 text-[13px] text-[#6E6E73]">عدل الرسالة فقط إذا احتجت قبل الإرسال.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowEditor((value) => !value)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#F5F5F7] px-4 text-xs font-extrabold text-[#1D1D1F] transition-colors hover:bg-[#EAEAEF]"
            >
              <Pencil className="h-3.5 w-3.5" />
              {showEditor ? "إخفاء" : "تعديل"}
            </button>
          </div>

          {showEditor ? (
            <div className="mt-4">
              <label htmlFor="whatsapp-message" className="sr-only">
                نص رسالة واتساب
              </label>
              <textarea
                id="whatsapp-message"
                value={messageText}
                onChange={(event) => setMessageText(event.target.value)}
                rows={8}
                className="w-full resize-none rounded-[14px] border border-[#D2D2D7] bg-[#F5F5F7] p-3.5 text-start text-base leading-7 text-[#1D1D1F] outline-none transition-colors focus:border-[#1E6B45] focus:bg-white"
              />
            </div>
          ) : (
            <div className="mt-4 whitespace-pre-line rounded-[14px] bg-[#F5F5F7] p-3.5 text-start text-sm leading-7 text-[#3A3A3C]">
              {messageText || "سيظهر نص الرسالة هنا"}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              recordCheckoutEvent("whatsapp_manual_clicked")
              handleOpenWhatsApp(true)
            }}
            disabled={!finalWaUrl}
            className={cn(
              "mt-4 flex h-[54px] w-full items-center justify-center gap-2 rounded-[12px] border-none text-[15.5px] font-extrabold text-white transition-transform active:scale-[0.98]",
              finalWaUrl ? "bg-[#1E6B45] hover:bg-[#175537]" : "cursor-not-allowed bg-[#1E6B45]/45"
            )}
          >
            <MessageCircle className="h-5 w-5" />
            فتح واتساب
          </button>
        </section>

        <Link
          href={menuReturnHref}
          className="inline-flex min-h-12 w-full items-center justify-center gap-1.5 rounded-[12px] bg-[#1D1D1F] px-4 text-[15px] font-extrabold text-white no-underline transition-transform active:scale-[0.99]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          العودة للقائمة
        </Link>
      </div>
    </main>
  )
}

export default function ConfirmationPage() {
  return (
    <Suspense>
      <ConfirmationRoute />
    </Suspense>
  )
}

function ConfirmationRoute() {
  const searchParams = useSearchParams()
  return <ConfirmationContent key={searchParams.toString()} searchParams={searchParams} />
}

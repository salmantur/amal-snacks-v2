"use client"

import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useMenuReturnHref } from "@/lib/menu-return"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"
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
  const { design, setDesign, bannerHidden, hideBanner } = usePreviewDesign()
  const isAsos = design === "asos"

  const confirmationId = searchParams.get("order")
  const [storedOrder, setStoredOrder] = useState<ReturnType<typeof readCheckoutConfirmation>>()
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [showEditor, setShowEditor] = useState(false)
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
    window.setTimeout(() => setFeedback((current) => (current === message ? null : current)), 2200)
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
    <div className={cn("min-h-dvh", isAsos ? "bg-[#121212] text-white" : "bg-white text-[#1D1D1F]")}>
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />

      <main className="px-4 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-6" dir="rtl">
        <div className="mx-auto flex w-full max-w-md flex-col gap-4">
          {/* Header Card */}
          <section
            className={cn(
              "p-5",
              isAsos
                ? "border border-[#2C2C2E] bg-[#1C1C1E]"
                : "rounded-[24px] bg-[#F5F5F7]"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="text-start">
                <span
                  className={cn(
                    "inline-flex items-center px-3 py-1 text-[11.5px] font-extrabold",
                    isAsos
                      ? "bg-[#018849] text-white"
                      : "rounded-full bg-[#ECF6F0] text-[#1E6B45]"
                  )}
                >
                  تم حفظ الطلب
                </span>
                <h1 className={cn("font-serif-text mt-2.5 text-[28px] font-black leading-[1.15]", isAsos ? "text-white" : "text-[#1D1D1F]")}>
                  طلبك جاهز للإرسال
                </h1>
                <p className={cn("mt-1.5 text-sm leading-6", isAsos ? "text-[#A1A1AA]" : "text-[#6E6E73]")}>
                  اضغط «إرسال» داخل واتساب لإتمام الطلب.
                </p>
              </div>

              <div
                className={cn(
                  "flex h-14 w-14 flex-shrink-0 items-center justify-center",
                  isAsos
                    ? "bg-[#018849]/20 text-[#34D399]"
                    : "rounded-[18px] bg-[#ECF6F0] text-[#1E6B45]"
                )}
              >
                <CheckCircle2 className="h-8 w-8" strokeWidth={1.8} />
              </div>
            </div>

            {feedback ? (
              <div
                role="status"
                className={cn(
                  "mt-4 px-4 py-3 text-start text-sm font-bold",
                  isAsos
                    ? "border border-[#018849] bg-[#018849]/20 text-white"
                    : "rounded-[14px] border border-[#CBE6D6] bg-[#ECF6F0] text-[#1E6B45]"
                )}
              >
                {feedback}
              </div>
            ) : null}
          </section>

          {/* Order Summary Card */}
          <section
            className={cn(
              "p-5",
              isAsos
                ? "border border-[#2C2C2E] bg-[#1C1C1E]"
                : "rounded-[22px] border border-[#D2D2D7] bg-white"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-start">
                <h2 className={cn("font-serif-text m-0 text-[18px] font-black", isAsos ? "text-white" : "text-[#1D1D1F]")}>ملخص الطلب</h2>
                <p className={cn("mt-0.5 text-[13px]", isAsos ? "text-[#A1A1AA]" : "text-[#6E6E73]")}>راجع المعلومات بسرعة قبل الإرسال.</p>
              </div>
              <span
                className={cn(
                  "px-3 py-1 text-xs font-extrabold",
                  isAsos ? "bg-white text-black" : "rounded-full bg-[#F5F5F7] text-[#1D1D1F]"
                )}
              >
                {isPickup ? "استلام" : "توصيل"}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {name ? (
                <div className={cn("flex items-center gap-3 px-3.5 py-3", isAsos ? "bg-[#121212]" : "rounded-[14px] bg-[#F5F5F7]")}>
                  <div className={cn("flex h-10 w-10 flex-shrink-0 items-center justify-center", isAsos ? "bg-[#262629] text-white" : "rounded-[12px] bg-white text-[#1D1D1F]")}>
                    <ShoppingBag className="h-4 w-4" />
                  </div>
                  <div className="text-start">
                    <p className={cn("m-0 text-xs font-semibold", isAsos ? "text-[#A1A1AA]" : "text-[#6E6E73]")}>الاسم</p>
                    <p className={cn("m-0 mt-0.5 text-[14.5px] font-bold", isAsos ? "text-white" : "text-[#1D1D1F]")}>{name}</p>
                  </div>
                </div>
              ) : null}

              <div className={cn("flex items-center gap-3 px-3.5 py-3", isAsos ? "bg-[#121212]" : "rounded-[14px] bg-[#F5F5F7]")}>
                <div className={cn("flex h-10 w-10 flex-shrink-0 items-center justify-center", isAsos ? "bg-[#262629] text-white" : "rounded-[12px] bg-white text-[#1D1D1F]")}>
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="text-start">
                  <p className={cn("m-0 text-xs font-semibold", isAsos ? "text-[#A1A1AA]" : "text-[#6E6E73]")}>نوع الطلب</p>
                  <p className={cn("m-0 mt-0.5 text-[14.5px] font-bold", isAsos ? "text-white" : "text-[#1D1D1F]")}>
                    {isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`}
                  </p>
                </div>
              </div>

              <div className={cn("flex items-center gap-3 px-3.5 py-3", isAsos ? "bg-[#121212]" : "rounded-[14px] bg-[#F5F5F7]")}>
                <div className={cn("flex h-10 w-10 flex-shrink-0 items-center justify-center", isAsos ? "bg-[#262629] text-white" : "rounded-[12px] bg-white text-[#0071E3]")}>
                  <Clock3 className="h-4 w-4" />
                </div>
                <div className="text-start">
                  <p className={cn("m-0 text-xs font-semibold", isAsos ? "text-[#A1A1AA]" : "text-[#6E6E73]")}>
                    {isPickup ? "وقت الاستلام" : "موعد التوصيل"}
                  </p>
                  <p className={cn("m-0 mt-0.5 text-[14.5px] font-bold", isAsos ? "text-white" : "text-[#1D1D1F]")}>{time}</p>
                </div>
              </div>

              <div
                className={cn(
                  "px-4 py-3.5",
                  isAsos
                    ? "border border-[#018849] bg-[#018849]/15"
                    : "rounded-[16px] border border-[#CBE6D6] bg-[#ECF6F0]"
                )}
              >
                <div className="flex items-center justify-between text-sm">
                  <span className={cn("font-extrabold", isAsos ? "text-white" : "text-[#1D1D1F]")}>الإجمالي النهائي</span>
                  <PriceWithRiyalLogo value={totalValue} className={cn("text-[20px] font-black", isAsos ? "text-[#34D399]" : "text-[#1E6B45]")} />
                </div>
                {discountValue > 0 ? (
                  <p className={cn("m-0 mt-2 flex items-center justify-start gap-1 text-start text-xs font-bold", isAsos ? "text-[#34D399]" : "text-[#1E6B45]")}>
                    تم تطبيق خصم بقيمة <PriceWithRiyalLogo value={discountValue} />
                    {couponCode ? ` عبر الكود ${couponCode}` : ""}
                  </p>
                ) : null}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopySummary}
              className={cn(
                "mt-4 flex min-h-12 w-full items-center justify-center gap-2 text-sm font-extrabold",
                isAsos
                  ? "border border-white bg-transparent text-white"
                  : "rounded-[12px] border border-[#D2D2D7] bg-white text-[#1D1D1F]"
              )}
            >
              <Copy className="h-4 w-4" />
              {copied ? "تم النسخ" : "نسخ ملخص الطلب"}
            </button>
          </section>

          {/* WhatsApp Message Card */}
          <section
            className={cn(
              "p-5",
              isAsos
                ? "border border-[#2C2C2E] bg-[#1C1C1E]"
                : "rounded-[22px] border border-[#D2D2D7] bg-white"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-start">
                <h2 className={cn("font-serif-text m-0 text-[18px] font-black", isAsos ? "text-white" : "text-[#1D1D1F]")}>رسالة واتساب</h2>
                <p className={cn("mt-0.5 text-[13px]", isAsos ? "text-[#A1A1AA]" : "text-[#6E6E73]")}>عدل الرسالة فقط إذا احتجت قبل الإرسال.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditor((value) => !value)}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-1.5 px-4 text-xs font-extrabold",
                  isAsos
                    ? "border border-[#3F3F46] bg-[#262629] text-white"
                    : "rounded-full bg-[#F5F5F7] text-[#1D1D1F]"
                )}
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
                  className={cn(
                    "w-full resize-none p-3.5 text-start text-base leading-7 outline-none",
                    isAsos
                      ? "border border-[#D4D4D8] bg-white text-[#121212]"
                      : "rounded-[14px] border border-[#86868B] bg-[#F5F5F7] text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white"
                  )}
                />
              </div>
            ) : (
              <div
                className={cn(
                  "mt-4 whitespace-pre-line p-3.5 text-start text-sm leading-7",
                  isAsos
                    ? "bg-[#121212] text-[#D4D4D8]"
                    : "rounded-[14px] bg-[#F5F5F7] text-[#3A3A3C]"
                )}
              >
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
                "mt-4 flex h-[54px] w-full items-center justify-center gap-2 border-none text-[15.5px] font-extrabold text-white",
                isAsos ? "" : "rounded-[12px]",
                finalWaUrl
                  ? isAsos
                    ? "bg-[#018849]"
                    : "bg-[#1E6B45]"
                  : "cursor-not-allowed opacity-45"
              )}
            >
              <MessageCircle className="h-5 w-5" />
              فتح واتساب
            </button>
          </section>

          <Link
            href={menuReturnHref}
            className={cn(
              "inline-flex min-h-12 w-full items-center justify-center gap-1.5 px-4 text-[15px] font-extrabold no-underline",
              isAsos
                ? "bg-white text-black"
                : "rounded-[12px] bg-[#1D1D1F] text-white"
            )}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
            العودة للقائمة
          </Link>
        </div>
      </main>
    </div>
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

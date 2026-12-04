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
  const isEasy = design === "easy"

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
    <div
      className={cn("min-h-dvh text-[#111111]", isEasy ? "bg-[#FFFDF9]" : "bg-white")}
      style={{
        fontFamily: isEasy
          ? '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'
          : isAsos
            ? "var(--font-asos-sans), var(--font-tajawal), sans-serif"
            : '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif',
      }}
    >
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />

      <main className="px-4 pb-[calc(1.75rem+env(safe-area-inset-bottom))] pt-6" dir="rtl">
        <div className={cn("mx-auto flex w-full flex-col gap-4", isEasy ? "max-w-[500px]" : "max-w-md")}>
          {/* Header Card */}
          <section
            className={cn(
              "p-5",
              isEasy
                ? "rounded-[20px] border-[1.5px] border-[#19613D] bg-[#EAF6EF]"
                : isAsos
                  ? "border border-[#E5E5E8] bg-[#F5F5F7]"
                  : "rounded-[24px] bg-[#F5F5F7]"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="text-start">
                <span
                  className={cn(
                    "inline-flex items-center px-3 py-1 font-extrabold",
                    isEasy
                      ? "rounded-full bg-[#19613D] text-[13.5px] text-white"
                      : isAsos
                        ? "bg-[#018849] text-[11.5px] text-white"
                        : "rounded-full bg-[#ECF6F0] text-[11.5px] text-[#1E6B45]"
                  )}
                >
                  تم حفظ الطلب
                </span>
                <h1
                  className={cn(
                    "mt-2.5 leading-[1.18] text-[#111111]",
                    isEasy
                      ? "text-[26px] font-extrabold"
                      : isAsos
                        ? "text-[26px] font-extrabold"
                        : "text-[28px] font-semibold text-[#1D1D1F]"
                  )}
                >
                  طلبك جاهز للإرسال
                </h1>
                <p className={cn("mt-1.5 leading-7", isEasy ? "text-[16px] font-bold text-[#19613D]" : "text-sm text-[#66666E]")}>
                  اضغط «إرسال» داخل واتساب لإتمام الطلب.
                </p>
              </div>

              <div
                className={cn(
                  "flex h-14 w-14 flex-shrink-0 items-center justify-center",
                  isEasy
                    ? "rounded-[16px] bg-[#19613D] text-white"
                    : isAsos
                      ? "bg-[#ECF6F0] text-[#018849]"
                      : "rounded-[18px] bg-[#ECF6F0] text-[#1E6B45]"
                )}
              >
                <CheckCircle2 className="h-8 w-8" strokeWidth={2} />
              </div>
            </div>

            {feedback ? (
              <div
                role="status"
                className={cn(
                  "mt-4 border px-4 py-3 text-start font-bold",
                  isEasy
                    ? "rounded-[14px] border-[#19613D] bg-white text-[15px] text-[#19613D]"
                    : isAsos
                      ? "border-[#CBE6D6] bg-[#ECF6F0] text-sm text-[#1E6B45]"
                      : "rounded-[14px] border-[#CBE6D6] bg-[#ECF6F0] text-sm text-[#1E6B45]"
                )}
              >
                {feedback}
              </div>
            ) : null}
          </section>

          {/* Order Summary Card */}
          <section
            className={cn(
              "border bg-white p-5",
              isEasy
                ? "rounded-[20px] border-[1.5px] border-[#CFC6B8]"
                : isAsos
                  ? "border-[#E5E5E8]"
                  : "rounded-[22px] border-[#D2D2D7]"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-start">
                <h2
                  className={cn(
                    "m-0 text-[#111111]",
                    isEasy ? "text-[20px] font-extrabold" : isAsos ? "text-[18px] font-extrabold" : "text-[18px] font-semibold text-[#1D1D1F]"
                  )}
                >
                  ملخص الطلب
                </h2>
                <p className={cn("mt-0.5", isEasy ? "text-[15px] font-medium text-[#4A4543]" : "text-[13px] text-[#66666E]")}>
                  راجع المعلومات بسرعة قبل الإرسال.
                </p>
              </div>
              <span
                className={cn(
                  "px-3 py-1 font-extrabold",
                  isEasy
                    ? "rounded-full bg-[#FDF1F4] text-[14px] text-[#A82B52]"
                    : isAsos
                      ? "bg-[#111111] text-xs text-white"
                      : "rounded-full bg-[#F5F5F7] text-xs text-[#1D1D1F]"
                )}
              >
                {isPickup ? "استلام" : "توصيل"}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {name ? (
                <div
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-3",
                    isEasy ? "rounded-[14px] bg-[#F4EFE6]" : isAsos ? "bg-[#F5F5F7]" : "rounded-[14px] bg-[#F5F5F7]"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 flex-shrink-0 items-center justify-center bg-white",
                      isEasy ? "rounded-[12px] text-[#A82B52]" : isAsos ? "text-[#111111]" : "rounded-[12px] text-[#111111]"
                    )}
                  >
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <div className="text-start">
                    <p className={cn("m-0 font-bold", isEasy ? "text-[13.5px] text-[#4A4543]" : "text-xs text-[#66666E]")}>الاسم</p>
                    <p className={cn("m-0 mt-0.5 font-extrabold text-[#111111]", isEasy ? "text-[17px]" : "text-[14.5px]")}>{name}</p>
                  </div>
                </div>
              ) : null}

              <div
                className={cn(
                  "flex items-center gap-3 px-3.5 py-3",
                  isEasy ? "rounded-[14px] bg-[#F4EFE6]" : isAsos ? "bg-[#F5F5F7]" : "rounded-[14px] bg-[#F5F5F7]"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 flex-shrink-0 items-center justify-center bg-white",
                    isEasy ? "rounded-[12px] text-[#A82B52]" : isAsos ? "text-[#111111]" : "rounded-[12px] text-[#111111]"
                  )}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="text-start">
                  <p className={cn("m-0 font-bold", isEasy ? "text-[13.5px] text-[#4A4543]" : "text-xs text-[#66666E]")}>نوع الطلب</p>
                  <p className={cn("m-0 mt-0.5 font-extrabold text-[#111111]", isEasy ? "text-[17px]" : "text-[14.5px]")}>
                    {isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`}
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "flex items-center gap-3 px-3.5 py-3",
                  isEasy ? "rounded-[14px] bg-[#F4EFE6]" : isAsos ? "bg-[#F5F5F7]" : "rounded-[14px] bg-[#F5F5F7]"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 flex-shrink-0 items-center justify-center bg-white",
                    isEasy ? "rounded-[12px] text-[#A82B52]" : isAsos ? "text-[#111111]" : "rounded-[12px] text-[#0071E3]"
                  )}
                >
                  <Clock3 className="h-5 w-5" />
                </div>
                <div className="text-start">
                  <p className={cn("m-0 font-bold", isEasy ? "text-[13.5px] text-[#4A4543]" : "text-xs text-[#66666E]")}>
                    {isPickup ? "وقت الاستلام" : "موعد التوصيل"}
                  </p>
                  <p className={cn("m-0 mt-0.5 font-extrabold text-[#111111]", isEasy ? "text-[17px]" : "text-[14.5px]")}>{time}</p>
                </div>
              </div>

              <div
                className={cn(
                  "px-4 py-3.5",
                  isEasy
                    ? "rounded-[16px] border-[1.5px] border-[#19613D] bg-[#EAF6EF]"
                    : isAsos
                      ? "border border-[#CBE6D6] bg-[#ECF6F0]"
                      : "rounded-[16px] border border-[#CBE6D6] bg-[#ECF6F0]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("font-extrabold text-[#111111]", isEasy ? "text-[18px]" : "text-sm")}>الإجمالي النهائي</span>
                  <PriceWithRiyalLogo
                    value={totalValue}
                    className={cn(
                      "font-black",
                      isEasy ? "text-[23px] text-[#19613D]" : isAsos ? "text-[20px] text-[#018849]" : "text-[20px] text-[#1E6B45]"
                    )}
                  />
                </div>
                {discountValue > 0 ? (
                  <p className={cn("m-0 mt-2 flex items-center justify-start gap-1 text-start font-bold", isEasy ? "text-[14.5px] text-[#19613D]" : "text-xs text-[#1E6B45]")}>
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
                "mt-4 flex w-full items-center justify-center gap-2 border bg-white font-extrabold text-[#111111]",
                isEasy
                  ? "min-h-14 rounded-[14px] border-[1.5px] border-[#CFC6B8] text-[16.5px]"
                  : isAsos
                    ? "min-h-12 border-[#111111] text-sm"
                    : "min-h-12 rounded-[12px] border-[#D2D2D7] text-sm"
              )}
            >
              <Copy className="h-5 w-5" />
              {copied ? "تم النسخ ✓" : "نسخ ملخص الطلب"}
            </button>
          </section>

          {/* WhatsApp Message Card */}
          <section
            className={cn(
              "border bg-white p-5",
              isEasy
                ? "rounded-[20px] border-[1.5px] border-[#CFC6B8]"
                : isAsos
                  ? "border-[#E5E5E8]"
                  : "rounded-[22px] border-[#D2D2D7]"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-start">
                <h2
                  className={cn(
                    "m-0 text-[#111111]",
                    isEasy ? "text-[20px] font-extrabold" : isAsos ? "text-[18px] font-extrabold" : "text-[18px] font-semibold text-[#1D1D1F]"
                  )}
                >
                  رسالة واتساب
                </h2>
                <p className={cn("mt-0.5", isEasy ? "text-[15px] font-medium text-[#4A4543]" : "text-[13px] text-[#66666E]")}>
                  عدل الرسالة فقط إذا احتجت قبل الإرسال.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEditor((value) => !value)}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-1.5 px-4 font-extrabold text-[#111111]",
                  isEasy
                    ? "rounded-[12px] border-[1.5px] border-[#CFC6B8] bg-[#F4EFE6] text-[14.5px]"
                    : isAsos
                      ? "border border-[#E5E5E8] bg-[#F5F5F7] text-xs"
                      : "rounded-full bg-[#F5F5F7] text-xs"
                )}
              >
                <Pencil className="h-4 w-4" />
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
                    "w-full resize-none border p-3.5 text-start leading-7 text-[#111111] outline-none focus:bg-white",
                    isEasy
                      ? "rounded-[14px] border-[1.5px] border-[#CFC6B8] bg-[#FFFDF9] text-[17px]"
                      : isAsos
                        ? "border-[#D4D4D8] bg-[#F5F5F7] text-base focus:border-[#111111]"
                        : "rounded-[14px] border-[#86868B] bg-[#F5F5F7] text-base focus:border-[#0071E3]"
                  )}
                />
              </div>
            ) : (
              <div
                className={cn(
                  "mt-4 whitespace-pre-line p-4 text-start leading-7",
                  isEasy
                    ? "rounded-[14px] bg-[#F4EFE6] text-[16px] font-medium text-[#111111]"
                    : isAsos
                      ? "bg-[#F5F5F7] text-sm text-[#27272A]"
                      : "rounded-[14px] bg-[#F5F5F7] text-sm text-[#27272A]"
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
                "mt-4 flex w-full items-center justify-center gap-2 border-none font-extrabold text-white",
                isEasy
                  ? "h-14 rounded-[16px] text-[18px]"
                  : isAsos
                    ? "h-[54px] text-[15.5px]"
                    : "h-[54px] rounded-[12px] text-[15.5px]",
                finalWaUrl
                  ? isEasy
                    ? "bg-[#19613D]"
                    : isAsos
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
              "inline-flex w-full items-center justify-center gap-1.5 px-4 font-extrabold text-white no-underline",
              isEasy
                ? "min-h-14 rounded-[16px] bg-[#111111] text-[17px]"
                : isAsos
                  ? "min-h-12 bg-[#111111] text-[15px]"
                  : "min-h-12 rounded-[12px] bg-[#1D1D1F] text-[15px]"
            )}
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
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

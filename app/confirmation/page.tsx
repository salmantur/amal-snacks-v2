"use client"

import { consent, enabled, track } from "@/lib/store-analytics"
import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useMenuReturnHref } from "@/lib/menu-return"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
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
  const isExpress = false

  const confirmationId = searchParams.get("order")
  const [storedOrder, setStoredOrder] = useState<ReturnType<typeof readCheckoutConfirmation>>()
  const [copied, setCopied] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [showEditor, setShowEditor] = useState(false)
  const automaticHandoff = useRef<string | null>(null)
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

    if (!storedOrder || !enabled() || consent() !== "yes") {
      setWhatsAppOpened(true)
      if (isLikelyIOSDevice()) {
        window.location.href = finalWaUrl
        return
      }
      const opened = window.open(finalWaUrl, "_blank", "noopener,noreferrer")
      if (!opened && isManual) {
        showFeedback("يبدو أن المتصفح حظر النافذة المنبثقة — اسمح بفتح واتساب أو انسخ الملخص.")
      }
      return
    }

    function handedOff() {
      setWhatsAppOpened(true)
      if (!storedOrder || storedOrder.whatsAppOpened || !confirmationId) return
      const key = "amal.handoff." + confirmationId
      try {
        if (sessionStorage.getItem(key)) return
        sessionStorage.setItem(key, "1")
      } catch {
        if (whatsAppOpened) return
      }
      track("whatsapp_handoff")
    }

    if (isLikelyIOSDevice()) {
      window.location.href = finalWaUrl
      handedOff()
      return
    }

    // noopener always returns null. For saved orders retain a handle only
    // until the blank popup is detached, so blocked retries are distinguishable.
    const opened = window.open("", "_blank")
    if (opened && !opened.closed) {
      try {
        opened.opener = null
        opened.location.replace(finalWaUrl)
        handedOff()
        return
      } catch {
        opened.close()
      }
    }
    if (isManual) {
      showFeedback("يبدو أن المتصفح حظر النافذة المنبثقة — اسمح بفتح واتساب أو انسخ الملخص.")
    }
  }

  useEffect(() => {
    const orderKey = confirmationId ?? initialText
    if (!finalWaUrl || whatsAppOpened || automaticHandoff.current === orderKey) return
    automaticHandoff.current = orderKey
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
      className={cn("min-h-dvh text-[#111111]", isExpress ? "bg-[#FAF8F5]" : "bg-white")}
      style={{
        fontFamily: isExpress
          ? '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'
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
        <div className={cn("mx-auto flex w-full flex-col gap-4", isExpress ? "max-w-[500px]" : "max-w-md")}>
          {/* Header Card */}
          <section
            className={cn(
              "p-5",
              isExpress
                ? "rounded-[20px] border-[1.5px] border-[#19613D] bg-[#EAF6EF]"
                : "rounded-[24px] bg-[#F5F5F7]"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="text-start">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-3 py-1 font-extrabold",
                    isExpress
                      ? "bg-[#19613D] text-[13.5px] text-white"
                      : "bg-[#ECF6F0] text-[11.5px] text-[#1E6B45]"
                  )}
                >
                  تم حفظ الطلب
                </span>
                <h1
                  className={cn(
                    "mt-2.5 leading-[1.18] text-[#111111]",
                    isExpress
                      ? "text-[26px] font-extrabold"
                      : "text-[28px] font-semibold text-[#1D1D1F]"
                  )}
                >
                  طلبك جاهز للإرسال
                </h1>
                <p className={cn("mt-1.5 leading-7", isExpress ? "text-[16px] font-bold text-[#19613D]" : "text-sm text-[#66666E]")}>
                  اضغط «إرسال» داخل واتساب لإتمام الطلب.
                </p>
              </div>

              <div
                className={cn(
                  "flex h-14 w-14 flex-shrink-0 items-center justify-center",
                  isExpress
                    ? "rounded-[16px] bg-[#19613D] text-white"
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
                  "mt-4 rounded-[14px] border px-4 py-3 text-start font-bold",
                  isExpress
                    ? "border-[#19613D] bg-white text-[15px] text-[#19613D]"
                    : "border-[#CBE6D6] bg-[#ECF6F0] text-sm text-[#1E6B45]"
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
              isExpress
                ? "rounded-[20px] border-[1.5px] border-[#CFC6B8]"
                : "rounded-[22px] border-[#D2D2D7]"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-start">
                <h2
                  className={cn(
                    "m-0 text-[#111111]",
                    isExpress ? "text-[18px] font-bold" : "text-[18px] font-semibold text-[#1D1D1F]"
                  )}
                >
                  ملخص الطلب
                </h2>
                {!isExpress ? (
                  <p className="mt-0.5 text-[13px] text-[#66666E]">راجع المعلومات بسرعة قبل الإرسال.</p>
                ) : null}
              </div>
              <span
                className={cn(
                  "rounded-full px-3 py-1 font-extrabold",
                  isExpress
                    ? "bg-[#FDF1F4] text-[14px] text-[#A82B52]"
                    : "bg-[#F5F5F7] text-xs text-[#1D1D1F]"
                )}
              >
                {isPickup ? "استلام" : "توصيل"}
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {name ? (
                <div
                  className={cn(
                    "flex items-center gap-3 rounded-[14px] px-3.5 py-3",
                    isExpress ? "bg-[#F4EFE6]" : "bg-[#F5F5F7]"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] bg-white",
                      isExpress ? "text-[#A82B52]" : "text-[#111111]"
                    )}
                  >
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <div className="text-start">
                    <p className={cn("m-0 font-bold", isExpress ? "text-[13.5px] text-[#4A4543]" : "text-xs text-[#66666E]")}>الاسم</p>
                    <p className={cn("m-0 mt-0.5 font-extrabold text-[#111111]", isExpress ? "text-[17px]" : "text-[14.5px]")}>{name}</p>
                  </div>
                </div>
              ) : null}

              <div
                className={cn(
                  "flex items-center gap-3 rounded-[14px] px-3.5 py-3",
                  isExpress ? "bg-[#F4EFE6]" : "bg-[#F5F5F7]"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] bg-white",
                    isExpress ? "text-[#A82B52]" : "text-[#111111]"
                  )}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="text-start">
                  <p className={cn("m-0 font-bold", isExpress ? "text-[13.5px] text-[#4A4543]" : "text-xs text-[#66666E]")}>نوع الطلب</p>
                  <p className={cn("m-0 mt-0.5 font-extrabold text-[#111111]", isExpress ? "text-[17px]" : "text-[14.5px]")}>
                    {isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`}
                  </p>
                </div>
              </div>

              <div
                className={cn(
                  "flex items-center gap-3 rounded-[14px] px-3.5 py-3",
                  isExpress ? "bg-[#F4EFE6]" : "bg-[#F5F5F7]"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[12px] bg-white",
                    isExpress ? "text-[#A82B52]" : "text-[#C14334]"
                  )}
                >
                  <Clock3 className="h-5 w-5" />
                </div>
                <div className="text-start">
                  <p className={cn("m-0 font-bold", isExpress ? "text-[13.5px] text-[#4A4543]" : "text-xs text-[#66666E]")}>
                    {isPickup ? "وقت الاستلام" : "موعد التوصيل"}
                  </p>
                  <p className={cn("m-0 mt-0.5 font-extrabold text-[#111111]", isExpress ? "text-[17px]" : "text-[14.5px]")}>{time}</p>
                </div>
              </div>

              <div
                className={cn(
                  "rounded-[16px] px-4 py-3.5",
                  isExpress
                    ? "border-[1.5px] border-[#19613D] bg-[#EAF6EF]"
                    : "border border-[#CBE6D6] bg-[#ECF6F0]"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("font-extrabold text-[#111111]", isExpress ? "text-[18px]" : "text-sm")}>الإجمالي النهائي</span>
                  <PriceWithRiyalLogo
                    value={totalValue}
                    className={cn(
                      "font-black",
                      isExpress ? "text-[23px] text-[#19613D]" : "text-[20px] text-[#1E6B45]"
                    )}
                  />
                </div>
                {discountValue > 0 ? (
                  <p className={cn("m-0 mt-2 flex items-center justify-start gap-1 text-start font-bold", isExpress ? "text-[14.5px] text-[#19613D]" : "text-xs text-[#1E6B45]")}>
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
                isExpress
                  ? "min-h-14 rounded-[14px] border-[1.5px] border-[#CFC6B8] text-[16.5px]"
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
              isExpress
                ? "rounded-[20px] border-[1.5px] border-[#CFC6B8]"
                : "rounded-[22px] border-[#D2D2D7]"
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-start">
                <h2
                  className={cn(
                    "m-0 text-[#111111]",
                    isExpress ? "text-[18px] font-bold" : "text-[18px] font-semibold text-[#1D1D1F]"
                  )}
                >
                  رسالة واتساب
                </h2>
                {!isExpress ? (
                  <p className="mt-0.5 text-[13px] text-[#66666E]">عدل الرسالة فقط إذا احتجت قبل الإرسال.</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setShowEditor((value) => !value)}
                className={cn(
                  "inline-flex min-h-11 items-center justify-center gap-1.5 px-4 font-extrabold text-[#111111]",
                  isExpress
                    ? "rounded-[12px] border-[1.5px] border-[#CFC6B8] bg-[#F4EFE6] text-[14.5px]"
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
                    "w-full resize-none rounded-[14px] border p-3.5 text-start leading-7 text-[#111111] outline-none focus:bg-white",
                    isExpress
                      ? "border-[1.5px] border-[#CFC6B8] bg-[#FFFDF9] text-[17px]"
                      : "border-[#86868B] bg-[#F5F5F7] text-base focus:border-[#C14334]"
                  )}
                />
              </div>
            ) : (
              <div
                className={cn(
                  "mt-4 whitespace-pre-line rounded-[14px] p-4 text-start leading-7",
                  isExpress
                    ? "bg-[#F4EFE6] text-[16px] font-medium text-[#111111]"
                    : "bg-[#F5F5F7] text-sm text-[#27272A]"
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
                isExpress
                  ? "h-14 rounded-[16px] text-[18px]"
                  : "h-[54px] rounded-[12px] text-[15.5px]",
                finalWaUrl
                  ? isExpress
                    ? "bg-[#19613D]"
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
              isExpress
                ? "min-h-14 rounded-[16px] bg-[#111111] text-[17px]"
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

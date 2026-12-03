"use client"

import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useMenuReturnHref } from "@/lib/menu-return"
import { Suspense, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  CheckCircle2,
  ChevronLeft,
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

  const legacyParam = (key: string) => confirmationId ? "" : searchParams.get(key) || ""
  const orderNumber = storedOrder?.orderNumber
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
      1800,
    )
  }

  const orderSummary = useMemo(() => {
    const lines = [
      orderNumber ? `رقم الطلب: #${orderNumber}` : null,
      `الاسم: ${name || "-"}`,
      `نوع الطلب: ${
        isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`
      }`,
      `${isPickup ? "وقت الاستلام" : "موعد التوصيل"}: ${time || "-"}`,
      discountValue > 0
        ? `الخصم: ${discountValue}${couponCode ? ` (${couponCode})` : ""}`
        : null,
      `الإجمالي: ${totalValue > 0 ? `${totalValue} ريال` : "-"}`,
    ]

    return lines.filter(Boolean).join("\n")
  }, [area, couponCode, discountValue, isPickup, name, orderNumber, time, totalValue])

  const handleOpenWhatsApp = () => {
    if (!finalWaUrl) {
      showFeedback("تعذر تجهيز رابط واتساب")
      return
    }

    setWhatsAppOpened(true)

    if (isLikelyIOSDevice()) {
      window.location.href = finalWaUrl
      return
    }

    window.open(finalWaUrl, "_blank", "noopener,noreferrer")
  }

  // Try the handoff if checkout has not attempted it. The button also works when a popup is blocked.
  useEffect(() => {
    if (!finalWaUrl || whatsAppOpened) return
    handleOpenWhatsApp()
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
      className="min-h-screen bg-background px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-8"
      dir="rtl"
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        <section className="overflow-hidden rounded-[2rem] border border-border/70 bg-card/80 p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)] backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="text-right">
              <h1 className="mt-2 text-[1.9rem] font-black tracking-tight text-foreground">
                طلبك جاهز للإرسال
              </h1>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                اضغط «إرسال» داخل واتساب لإتمام الطلب.
              </p>
            </div>

            <div className="relative flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-[1.4rem] bg-[#25D366]/12 text-[var(--whatsapp-green-dark)]">
              <CheckCircle2 className="h-9 w-9" strokeWidth={1.7} />
            </div>
          </div>

          {orderNumber ? (
            <p className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3 text-sm font-semibold">
              رقم الطلب
              <bdi dir="ltr" className="text-base font-bold">#{orderNumber}</bdi>
            </p>
          ) : null}

          {feedback ? (
            <div className="mt-4 rounded-2xl border border-[#25D366]/20 bg-[#25D366]/10 px-4 py-3 text-right text-sm font-semibold text-[var(--whatsapp-green-dark)]">
              {feedback}
            </div>
          ) : null}
        </section>

        <section className="rounded-[2rem] border border-border/70 bg-card/78 p-4 shadow-[0_18px_45px_rgba(15,23,42,0.06)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="text-right">
              <h2 className="text-lg font-black text-foreground">ملخص الطلب</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                راجع المعلومات بسرعة قبل الإرسال.
              </p>
            </div>
            <div className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
              {isPickup ? "استلام" : "توصيل"}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {name ? (
              <div className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-card text-muted-foreground">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-muted-foreground">الاسم</p>
                  <p className="font-bold text-foreground">{name}</p>
                </div>
              </div>
            ) : null}

            <div className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-card text-muted-foreground">
                <MapPin className="h-4 w-4" />
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-muted-foreground">نوع الطلب</p>
                <p className="font-bold text-foreground">
                  {isPickup ? "استلام من المحل" : `توصيل إلى ${area || "-"}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-muted px-3 py-3">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <Clock3 className="h-4 w-4" />
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-muted-foreground">
                  {isPickup ? "وقت الاستلام" : "موعد التوصيل"}
                </p>
                <p className="font-bold text-foreground">{time}</p>
              </div>
            </div>

            <div className="rounded-[1.6rem] border border-[#25D366]/15 bg-[linear-gradient(135deg,rgba(37,211,102,0.12),rgba(255,255,255,0.8))] px-4 py-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-slate-900">الإجمالي النهائي</span>
                <PriceWithRiyalLogo
                  value={totalValue}
                  className="text-lg font-black text-[var(--whatsapp-green-dark)]"
                />
              </div>
              {discountValue > 0 ? (
                <p className="mt-2 flex items-center justify-end gap-1 text-right text-xs font-semibold text-green-700">
                  تم تطبيق خصم بقيمة <PriceWithRiyalLogo value={discountValue} />
                  {couponCode ? ` عبر الكود ${couponCode}` : ""}
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySummary}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-border bg-card text-sm font-bold text-foreground transition-transform active:scale-[0.99]"
          >
            <Copy className="h-4 w-4" />
            {copied ? "تم النسخ" : "نسخ ملخص الطلب"}
          </button>
        </section>

        <section className="rounded-[2rem] border border-border/70 bg-card/78 p-4 shadow-[0_18px_45px_rgba(15,23,42,0.06)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3">
            <div className="text-right">
              <h2 className="text-lg font-black text-foreground">رسالة واتساب</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                عدل الرسالة فقط إذا احتجت قبل الإرسال.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEditor((value) => !value)}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-muted px-4 text-xs font-bold text-foreground transition-colors hover:bg-muted/70"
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
                className="w-full resize-none rounded-[1.6rem] border border-border bg-muted p-3 text-right text-sm leading-7 text-foreground outline-none transition-colors focus:border-[#25D366]/35 focus:bg-card"
              />
            </div>
          ) : (
            <div className="mt-4 rounded-[1.6rem] bg-muted p-3 text-right text-sm leading-7 text-muted-foreground">
              {messageText || "سيظهر نص الرسالة هنا"}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              recordCheckoutEvent("whatsapp_manual_clicked")
              handleOpenWhatsApp()
            }}
            disabled={!finalWaUrl}
            className={cn(
              "mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-full text-base font-black text-white shadow-[0_18px_36px_rgba(37,211,102,0.26)] transition-transform active:scale-[0.99]",
              finalWaUrl
                ? "bg-[var(--whatsapp-green)]"
                : "cursor-not-allowed bg-[#25D366]/60",
            )}
          >
            <MessageCircle className="h-5 w-5 fill-white" />
            فتح واتساب
          </button>
        </section>

        <Link
          href={menuReturnHref}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-foreground px-4 text-base font-black text-background"
        >
          العودة للقائمة
          <ChevronLeft className="h-4 w-4" />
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

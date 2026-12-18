"use client";

import { track } from "@/lib/store-analytics";

import { recordCheckoutEvent } from "@/lib/checkout-metrics"
import { useMenuReturnHref } from "@/lib/menu-return"
import {
  useMemo,
  useState,
  useCallback,
  Suspense,
  useEffect,
  useRef,
} from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { useDeliveryAreas } from "@/hooks/use-delivery-areas";
import { useDiscountConfig } from "@/hooks/use-discount-config";
import { useOrderScheduleConfig } from "@/hooks/use-order-schedule-config";
import { resolveDiscount } from "@/lib/discounts";
import { buildCheckoutWhatsAppUrl, rememberCheckoutConfirmation } from "@/lib/checkout-confirmation";
import { normalizeArabicDigits } from "@/lib/text";
import {
  generateWhatsAppMessage,
  generatePickupWhatsAppMessage,
  type WhatsAppDiscountInfo,
} from "@/lib/data";
import {
  generateDeliveryDaySlots,
  isSaudiDateClosed,
} from "@/lib/checkout-schedule";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DeliveryFlowEditorial, type CheckoutFieldFocusRequest } from "@/components/checkout-flow-editorial";

type CheckoutErrors = {
  name?: string;
  phone?: string;
  area?: string;
  scheduledTime?: string;
};
type OrderMode = "pickup" | "delivery";
type CouponStatusTone = "success" | "error" | "info";
type CheckoutIssueTone = "warning" | "error";
type CheckoutMessageItems = Parameters<typeof generateWhatsAppMessage>[0];
type SavedOrder = {
  orderNumber?: number;
  subtotal?: number;
  deliveryFee?: number;
  total?: number;
  totalDiscount?: number;
  codeApplied?: string | null;
  items?: CheckoutMessageItems;
};

const PREFERRED_ORDER_TYPE_KEY = "amal_preferred_order_type";
const CHECKOUT_EVENTS_KEY = "amal_checkout_events";
const DELIVERY_BUFFER_MINUTES = 120;

function normalizeSaudiPhoneDigits(value: string): string {
  let digits = normalizeArabicDigits(value).replace(/\D/g, "");

  if (digits.startsWith("00966")) digits = `0${digits.slice(5)}`;
  if (digits.startsWith("966")) digits = `0${digits.slice(3)}`;
  if (!digits.startsWith("0") && digits.length === 9) digits = `0${digits}`;

  return digits.slice(0, 10);
}

function formatSaudiPhoneInput(value: string): string {
  const digits = normalizeSaudiPhoneDigits(value);

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
}

function trackCheckoutEvent(
  event: string,
  details: Record<string, boolean | number | string | null> = {},
) {
  if (typeof window === "undefined") return;

  try {
    const raw = window.localStorage.getItem(CHECKOUT_EVENTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const existing = Array.isArray(parsed) ? parsed : [];
    const next = [
      ...existing.slice(-39),
      {
        event,
        details,
        timestamp: new Date().toISOString(),
      },
    ];

    window.localStorage.setItem(CHECKOUT_EVENTS_KEY, JSON.stringify(next));
  } catch {
    // Local funnel tracking is best-effort only.
  }
}

function scrollToSection(node: HTMLElement | null) {
  if (!node) return;
  node.scrollIntoView({ behavior: "smooth", block: "start" });
}

function isLikelyIOSDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/i.test(navigator.userAgent);
}

function renderWhatsAppHandoffWindow(
  popup: Window,
  state: "saving" | "opening" | "error",
  whatsappUrl?: string,
) {
  const content =
    state === "saving"
      ? {
          title: "جاري حفظ الطلب",
          description: "سنفتح واتساب بعد حفظ الطلب. اضغط «إرسال» داخل واتساب لإتمام الطلب.",
          badge: "الخطوة 1 من 2",
          action: "",
          statusClass: "is-saving",
        }
      : state === "opening"
        ? {
            title: "تم حفظ الطلب",
            description:
              "اضغط «إرسال» داخل واتساب لإتمام الطلب. إذا لم يفتح تلقائيًا، استخدم الزر بالأسفل.",
            badge: "الخطوة 2 من 2",
            action: whatsappUrl
              ? `<a class="action" href="${whatsappUrl}">فتح واتساب يدويًا</a>`
              : "",
            statusClass: "is-opening",
          }
        : {
            title: "تعذر حفظ الطلب",
            description: "حدثت مشكلة أثناء الحفظ. ارجع للمتجر وحاول مرة أخرى.",
            badge: "لم يكتمل الطلب",
            action: "",
            statusClass: "is-error",
          };

  popup.document.write(`
    <!doctype html>
    <html lang="ar" dir="rtl">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>حالة الطلب</title>
        <style>
          body {
            margin: 0;
            min-height: 100vh;
            display: grid;
            place-items: center;
            background:
              radial-gradient(circle at top, rgba(37, 211, 102, 0.12), transparent 32%),
              linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%);
            color: #0f172a;
            font-family: system-ui, sans-serif;
          }
          .card {
            width: min(30rem, calc(100vw - 2rem));
            background: rgba(255, 255, 255, 0.92);
            border: 1px solid rgba(148, 163, 184, 0.18);
            border-radius: 28px;
            padding: 28px;
            box-shadow: 0 20px 40px rgba(15, 23, 42, 0.12);
            text-align: center;
            backdrop-filter: blur(14px);
          }
          .badge {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 2rem;
            padding: 0 0.85rem;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.06);
            color: #334155;
            font-size: 0.8rem;
            font-weight: 700;
          }
          .indicator {
            width: 54px;
            height: 54px;
            margin: 18px auto 16px;
            border-radius: 999px;
            display: grid;
            place-items: center;
            font-size: 1.2rem;
            font-weight: 800;
          }
          .is-saving .indicator {
            border: 3px solid #d1d5db;
            border-top-color: #25d366;
            animation: spin 0.9s linear infinite;
          }
          .is-opening .indicator {
            background: rgba(34, 197, 94, 0.12);
            color: #15803d;
          }
          .is-opening .indicator::before {
            content: "✓";
          }
          .is-error .indicator {
            background: rgba(239, 68, 68, 0.12);
            color: #b91c1c;
          }
          .is-error .indicator::before {
            content: "!";
          }
          h1 {
            margin: 0;
            font-size: 1.5rem;
          }
          p {
            margin: 0.75rem 0 0;
            color: #475569;
            line-height: 1.7;
          }
          .action {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 3rem;
            margin-top: 1.5rem;
            padding: 0 1.2rem;
            border-radius: 999px;
            background: #25d366;
            color: white;
            font-weight: 800;
            text-decoration: none;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        </style>
      </head>
      <body>
        <div class="card ${content.statusClass}">
          <div class="badge">${content.badge}</div>
          <div class="indicator"></div>
          <h1>${content.title}</h1>
          <p>${content.description}</p>
          ${content.action}
        </div>
      </body>
    </html>
  `);
  popup.document.close();
  popup.document.querySelector("a.action")?.addEventListener("click", () => recordCheckoutEvent("whatsapp_manual_clicked"));
}

void renderWhatsAppHandoffWindow;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMakingTimeMinutes(value: number): number {
  if (!value || value <= 0) return 0;
  // Backward compatibility: some old records stored "24" meaning 24 hours.
  if (value === 24) return 24 * 60;
  return value;
}

function CheckoutLoading() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 text-center text-sm text-muted-foreground" dir="rtl">
      <p role="status">جاري تحميل السلة…</p>
    </main>
  );
}

function CheckoutContent() {
  const menuReturnHref = useMenuReturnHref()
  const searchParams = useSearchParams();
  const orderTypeParam = searchParams.get("type");
  const orderType = orderTypeParam === "pickup" ? "pickup" : "delivery";
  const isPickup = orderType === "pickup";

  const router = useRouter();
  const { items, totalPrice, deliveryInfo, setDeliveryInfo, clearCart, removeItem, storageReady } =
    useCart();
  const { areas: deliveryAreas, loading: loadingDeliveryAreas } = useDeliveryAreas();
  const { config: discountConfig } = useDiscountConfig();
  const { config: orderScheduleConfig, loading: loadingSchedule } = useOrderScheduleConfig();
  const areaSectionRef = useRef<HTMLDivElement | null>(null);
  const detailsSectionRef = useRef<HTMLDivElement | null>(null);
  const scheduleSectionRef = useRef<HTMLDivElement | null>(null);
  const schedulePickerRef = useRef<HTMLDivElement | null>(null);
  const previousRevealStateRef = useRef(true);
  const previousInfoDoneRef = useRef(false);
  const previousCheckoutSnapshotRef = useRef<string | null>(null);
  const orderAttemptRef = useRef<{ body: string; key: string } | null>(null);
  const animatedTotalRef = useRef<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [fieldFocusRequest, setFieldFocusRequest] =
    useState<CheckoutFieldFocusRequest | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [, setAreaFocused] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [, setIsSchedulePickerHighlighted] = useState(false);
  const [schedulePickerOpenSignal, setSchedulePickerOpenSignal] = useState(0);
  const [manualWhatsAppUrl, setManualWhatsAppUrl] = useState<string | null>(
    null,
  );
  const [savedMobileWhatsAppUrl, setSavedMobileWhatsAppUrl] = useState<string | null>(null);
  const [checkoutIssue, setCheckoutIssue] = useState<{
    unavailableItemIds?: string[];
    tone: CheckoutIssueTone;
    message: string;
  } | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(
    null,
  );
  const [couponStatus, setCouponStatus] = useState<string | null>(null);
  const [couponStatusTone, setCouponStatusTone] =
    useState<CouponStatusTone | null>(null);
  const [step, setStep] = useState<2 | 3>(2);

  useEffect(() => {
    router.prefetch("/confirmation");
  }, [router]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePageShow = () => {
      setIsSubmitting(false);
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let storedOrderType: string | null;
    try {
      if (orderTypeParam === "pickup" || orderTypeParam === "delivery") {
        window.localStorage.setItem(PREFERRED_ORDER_TYPE_KEY, orderType);
        return;
      }

      storedOrderType = window.localStorage.getItem(PREFERRED_ORDER_TYPE_KEY);
    } catch {
      return;
    }
    if (storedOrderType !== "pickup" && storedOrderType !== "delivery") return;

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("type", storedOrderType);
    router.replace(`/checkout?${nextParams.toString()}`, { scroll: false });
  }, [orderType, orderTypeParam, router, searchParams]);

  const showActionFeedback = useCallback((message: string) => {
    setActionFeedback(message);
    window.setTimeout(() => {
      setActionFeedback((prev) => (prev === message ? null : prev));
    }, 1500);
  }, []);

  const handleInputChange = useCallback(
    (field: keyof typeof deliveryInfo, value: string) => {
      const nextValue =
        field === "phone" ? formatSaudiPhoneInput(value) : value;
      setDeliveryInfo({ ...deliveryInfo, [field]: nextValue });
      if (submitted || errors[field as keyof CheckoutErrors]) {
        setErrors((prev) => ({ ...prev, [field]: undefined }));
      }
    },
    [deliveryInfo, setDeliveryInfo, submitted, errors],
  );

  const pickArea = useCallback(
    (areaName: string) => {
      handleInputChange("area", areaName);
      trackCheckoutEvent("area_selected", { area: areaName });
    },
    [handleInputChange],
  );

  const handleScheduleChange = useCallback(
    (value: string | null) => {
      setDeliveryInfo({ ...deliveryInfo, scheduledTime: value });
      if (submitted || errors.scheduledTime) {
        setErrors((prev) => ({ ...prev, scheduledTime: undefined }));
      }
    },
    [deliveryInfo, errors.scheduledTime, setDeliveryInfo, submitted],
  );

  const focusSchedulePicker = useCallback(() => {
    setSchedulePickerOpenSignal((previous) => previous + 1);
    setIsSchedulePickerHighlighted(true);
    scrollToSection(schedulePickerRef.current ?? scheduleSectionRef.current);
    window.setTimeout(() => {
      setIsSchedulePickerHighlighted(false);
    }, 1200);
  }, []);

  const focusFirstInvalidSection = useCallback(
    (nextErrors: CheckoutErrors) => {
      if (nextErrors.name || nextErrors.phone) {
        scrollToSection(detailsSectionRef.current);
        return;
      }

      if (nextErrors.area) {
        scrollToSection(areaSectionRef.current);
        return;
      }

      if (nextErrors.scheduledTime) {
        focusSchedulePicker();
      }
    },
    [focusSchedulePicker],
  );

  const selectedArea = deliveryAreas.find((a) => a.name === deliveryInfo.area);
  const deliveryFee = isPickup ? 0 : selectedArea?.price || 0;
  const canRevealFulfillmentDetails = true;
  const isFinalTotalReady = isPickup || Boolean(selectedArea);
  const discountResult = useMemo(
    () =>
      resolveDiscount({
        config: discountConfig,
        subtotal: totalPrice,
        deliveryFee,
        couponCode: appliedCouponCode,
      }),
    [discountConfig, totalPrice, deliveryFee, appliedCouponCode],
  );
  const grandTotal = discountResult.finalTotal;
  const activeCouponCode = discountResult.codeApplied ?? null;

  const applyCoupon = useCallback(() => {
    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) {
      setAppliedCouponCode(null);
      setCouponStatus("اكتب كود الخصم أولا");
      setCouponStatusTone("info");
      return;
    }
    if (!discountConfig.enabled) {
      setAppliedCouponCode(null);
      setCouponStatus("الخصومات غير مفعلة حاليا");
      setCouponStatusTone("error");
      return;
    }
    const matched = discountConfig.codes.find(
      (code) => code.code === normalized && code.active,
    );
    if (!matched) {
      setAppliedCouponCode(null);
      setCouponStatus("كود الخصم غير صحيح أو غير فعال");
      setCouponStatusTone("error");
      return;
    }
    const currentTotal = totalPrice + deliveryFee;
    if (matched.minOrder && currentTotal < matched.minOrder) {
      setAppliedCouponCode(null);
      setCouponStatus(`هذا الكود يتطلب حد أدنى ${matched.minOrder}`);
      setCouponStatusTone("error");
      return;
    }
    setAppliedCouponCode(normalized);
    setCouponStatus("تم تطبيق الكود");
    setCouponStatusTone("success");
    trackCheckoutEvent("coupon_applied", { code: normalized });
    showActionFeedback("تم تطبيق كود الخصم");
  }, [
    couponInput,
    discountConfig,
    totalPrice,
    deliveryFee,
    showActionFeedback,
  ]);

  const clearCoupon = () => {
    setAppliedCouponCode(null);
    setCouponInput("");
    setCouponStatus(null);
    setCouponStatusTone(null);
  };

  const maxMakingTime = items.reduce(
    (max, item) =>
      Math.max(max, normalizeMakingTimeMinutes(item.makingTime || 0)),
    0,
  );
  const minimumLeadTimeMinutes = maxMakingTime + DELIVERY_BUFFER_MINUTES;
  const closedDates = orderScheduleConfig.closedDates;
  const scheduleWindows = orderScheduleConfig.windows;
  const availableScheduleDays = useMemo(
    () => generateDeliveryDaySlots(minimumLeadTimeMinutes, closedDates, scheduleWindows),
    [closedDates, minimumLeadTimeMinutes, scheduleWindows],
  );
  const availableScheduleLabels = useMemo(
    () =>
      new Set(
        availableScheduleDays.flatMap((day) =>
          day.slots.map((slot) => `${day.dayLabel} ${day.dateLabel} - ${slot}`),
        ),
      ),
    [availableScheduleDays],
  );
  const isTodayClosed = useMemo(
    () => isSaudiDateClosed(new Date(), closedDates),
    [closedDates],
  );
  const hasAvailableScheduleDays = availableScheduleDays.length > 0;
  const [displayGrandTotal, setDisplayGrandTotal] = useState(grandTotal);
  const [, setIsTotalAnimating] = useState(false);
  const checkoutSnapshot = useMemo(
    () =>
      JSON.stringify({
        orderType,
        area: selectedArea?.name ?? deliveryInfo.area,
        name: deliveryInfo.name,
        phone: deliveryInfo.phone,
        locationUrl: deliveryInfo.locationUrl,
        scheduledTime: deliveryInfo.scheduledTime,
        couponCode: activeCouponCode,
        items: items.map((item) => ({
          cartKey: item.cartKey,
          quantity: item.quantity,
        })),
      }),
    [
      activeCouponCode,
      deliveryInfo.area,
      deliveryInfo.locationUrl,
      deliveryInfo.name,
      deliveryInfo.phone,
      deliveryInfo.scheduledTime,
      items,
      orderType,
      selectedArea?.name,
    ],
  );

  useEffect(() => {
    if (animatedTotalRef.current === null) {
      animatedTotalRef.current = grandTotal;
      setDisplayGrandTotal(grandTotal);
      return;
    }

    const previousValue = animatedTotalRef.current;
    if (previousValue === grandTotal) {
      setDisplayGrandTotal(grandTotal);
      return;
    }

    const durationMs = 360;
    const startTime = performance.now();
    setIsTotalAnimating(true);

    const step = (timestamp: number) => {
      const progress = Math.min((timestamp - startTime) / durationMs, 1);
      const nextValue = Math.round(
        previousValue + (grandTotal - previousValue) * progress,
      );
      animatedTotalRef.current = nextValue;
      setDisplayGrandTotal(nextValue);

      if (progress < 1) {
        window.requestAnimationFrame(step);
        return;
      }

      animatedTotalRef.current = grandTotal;
      setDisplayGrandTotal(grandTotal);
      window.setTimeout(() => setIsTotalAnimating(false), 180);
    };

    const frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [grandTotal]);

  useEffect(() => {
    if (!appliedCouponCode || activeCouponCode === appliedCouponCode) return;

    setAppliedCouponCode(null);
    setCouponStatus(
      discountConfig.enabled
        ? "تم إلغاء الكود لأن الطلب لم يعد يطابق شروط الخصم"
        : "تم تعطيل الخصومات حاليًا",
    );
    setCouponStatusTone("error");
  }, [activeCouponCode, appliedCouponCode, discountConfig.enabled]);

  useEffect(() => {
    if (isPickup || !deliveryInfo.area || selectedArea) return;
    const normalizedInput = normalizeText(deliveryInfo.area);
    const exactMatch = deliveryAreas.find(
      (a) => normalizeText(a.name) === normalizedInput,
    );
    if (exactMatch) {
      setDeliveryInfo({ ...deliveryInfo, area: exactMatch.name });
      setAreaFocused(false);
      setErrors((prev) => ({ ...prev, area: undefined }));
    }
  }, [deliveryInfo, isPickup, selectedArea, setDeliveryInfo, deliveryAreas]);

  useEffect(() => {
    if (
      !canRevealFulfillmentDetails ||
      previousRevealStateRef.current === canRevealFulfillmentDetails
    ) {
      previousRevealStateRef.current = canRevealFulfillmentDetails;
      return;
    }

    previousRevealStateRef.current = canRevealFulfillmentDetails;
    window.setTimeout(() => scrollToSection(detailsSectionRef.current), 150);
  }, [canRevealFulfillmentDetails]);

  const infoDone = useMemo(() => {
    return Boolean(deliveryInfo.name.trim() && deliveryInfo.phone.trim());
  }, [deliveryInfo.name, deliveryInfo.phone]);

  useEffect(() => {
    if (infoDone && !previousInfoDoneRef.current) {
      window.setTimeout(() => scrollToSection(scheduleSectionRef.current), 160);
    }

    previousInfoDoneRef.current = infoDone;
  }, [infoDone]);

  useEffect(() => {
    if (!deliveryInfo.scheduledTime) return;
    if (availableScheduleLabels.has(deliveryInfo.scheduledTime)) return;

    setDeliveryInfo({
      ...deliveryInfo,
      scheduledTime: null,
    });
  }, [availableScheduleLabels, deliveryInfo, setDeliveryInfo]);

  useEffect(() => {
    if (previousCheckoutSnapshotRef.current === null) {
      previousCheckoutSnapshotRef.current = checkoutSnapshot;
      return;
    }

    if (
      previousCheckoutSnapshotRef.current !== checkoutSnapshot &&
      manualWhatsAppUrl &&
      !isSubmitting
    ) {
      setManualWhatsAppUrl(null);
    }

    previousCheckoutSnapshotRef.current = checkoutSnapshot;
  }, [checkoutSnapshot, isSubmitting, manualWhatsAppUrl]);

  const validate = useCallback((): CheckoutErrors => {
    const next: CheckoutErrors = {};
    if (!deliveryInfo.name.trim()) next.name = "الاسم مطلوب";

    if (!deliveryInfo.phone.trim()) next.phone = "رقم الهاتف مطلوب";

    if (!isPickup && !selectedArea) next.area = "اختر منطقة التوصيل من القائمة";
    if (!hasAvailableScheduleDays)
      next.scheduledTime = "لا توجد مواعيد متاحة حاليا";
    else if (!deliveryInfo.scheduledTime)
      next.scheduledTime = isTodayClosed
        ? "اليوم مغلق، اختر موعدًا في يوم آخر"
        : "اختر موعدًا قبل إتمام الطلب";
    return next;
  }, [
    deliveryInfo.name,
    deliveryInfo.phone,
    deliveryInfo.scheduledTime,
    hasAvailableScheduleDays,
    isPickup,
    isTodayClosed,
    selectedArea,
  ]);

  const deliveryAccuracyText = useMemo(() => {
    if (isPickup) return "جاهزية الطلب حسب موعد الاستلام المختار.";
    if (isTodayClosed && !deliveryInfo.scheduledTime)
      return "اليوم مغلق بالكامل، لذا يلزم تحديد موعد من يوم آخر.";
    if (deliveryInfo.scheduledTime)
      return `التسليم المتوقع ضمن 15-25 دقيقة من الموعد: ${deliveryInfo.scheduledTime}`;
    return "سنؤكد وقت التسليم المناسب بعد مراجعة وقت التحضير.";
  }, [isPickup, isTodayClosed, deliveryInfo.scheduledTime]);
  const missingCheckoutSteps = useMemo(() => {
    const steps: string[] = [];

    if (!deliveryInfo.name.trim()) steps.push("الاسم");
    if (!deliveryInfo.phone.trim()) steps.push("رقم الجوال");
    if (!isPickup && !selectedArea) steps.push("المنطقة");
    if (!deliveryInfo.scheduledTime) steps.push("الموعد");

    return steps;
  }, [
    deliveryInfo.name,
    deliveryInfo.phone,
    deliveryInfo.scheduledTime,
    isPickup,
    selectedArea,
  ]);
  const checkoutButtonLabel = isSubmitting
    ? "جاري حفظ الطلب…"
    : "تأكيد الطلب";

  const goToReview = useCallback(() => {
    setSubmitted(true);
    const nextErrors = validate();
    setErrors(nextErrors);
    const invalidField = (["area", "scheduledTime", "name", "phone"] as const)
      .find((field) => nextErrors[field]);
    if (invalidField) {
      recordCheckoutEvent("validation_failed");
      showActionFeedback("يرجى تصحيح الحقول المحددة");
      if (
        invalidField === "scheduledTime" && !nextErrors.name && !nextErrors.phone &&
        !loadingSchedule && hasAvailableScheduleDays
      ) {
        setFieldFocusRequest(null);
        focusSchedulePicker();
      } else {
        setFieldFocusRequest({ field: invalidField });
      }
      return;
    }

    trackCheckoutEvent("checkout_step_advanced", { orderType });
    recordCheckoutEvent("review_opened");
    setFieldFocusRequest(null);
    setStep(3);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
  }, [focusSchedulePicker, hasAvailableScheduleDays, loadingSchedule, orderType, setFieldFocusRequest, showActionFeedback, validate]);

  const goToDetails = useCallback(() => {
    setStep(2);
    window.setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 50);
  }, []);

  const handleWhatsAppCheckout = async () => {
    setSubmitted(true);
    setCheckoutIssue(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      recordCheckoutEvent("validation_failed");
      showActionFeedback("يرجى تصحيح الحقول المحددة");
      window.setTimeout(() => focusFirstInvalidSection(nextErrors), 120);
      return;
    }

    const cartItems = items.map((item) => ({
      id: item.id,
      name: item.name,
      nameEn: (item as { nameEn?: string }).nameEn || "",
      quantity: item.quantity,
      price: item.price,
      selectedIngredients: item.selectedIngredients,
      makingTime: item.makingTime || 0,
    }));

    const whatsAppDiscount = {
      total: grandTotal,
      amount: discountResult.totalDiscount,
      code: activeCouponCode,
    };
    const buildHandoff = (
      messageItems: CheckoutMessageItems,
      subtotal: number,
      fee: number,
      discount: WhatsAppDiscountInfo,
      orderNumber?: number,
    ) => {
      const encoded = isPickup
        ? generatePickupWhatsAppMessage(messageItems, subtotal, deliveryInfo, discount, orderNumber)
        : generateWhatsAppMessage(messageItems, subtotal, deliveryInfo, fee, discount, orderNumber);
      const message = decodeURIComponent(encoded);
      return { message, url: buildCheckoutWhatsAppUrl(message) };
    };

    const getSavedHandoff = (order: SavedOrder) => {
      const discount = {
        total: order.total ?? grandTotal,
        amount: order.totalDiscount ?? whatsAppDiscount.amount,
        code: order.codeApplied === undefined ? activeCouponCode : order.codeApplied,
      };
      return {
        ...buildHandoff(
          order.items ?? cartItems,
          order.subtotal ?? totalPrice,
          order.deliveryFee ?? deliveryFee,
          discount,
          order.orderNumber,
        ),
        discount,
      };
    };

    const rememberPreferredOrderType = () => {
      try {
        window.localStorage.setItem(PREFERRED_ORDER_TYPE_KEY, orderType);
      } catch {
        // The preference is optional, so a storage error must not interrupt checkout.
      }
    };

    const orderPayload = {
      customerName: deliveryInfo.name,
      customerPhone: deliveryInfo.phone,
      customerArea: isPickup ? "" : selectedArea?.name || "",
      orderType: isPickup ? "pickup" : "delivery",
      items: cartItems.map((item) => ({
        id: item.id,
        quantity: item.quantity,
        selectedIngredients: item.selectedIngredients,
      })),
      notes: "",
      scheduledTime: deliveryInfo.scheduledTime,
      couponCode: activeCouponCode,
    };
    const orderBody = JSON.stringify(orderPayload);
    if (orderAttemptRef.current?.body !== orderBody) {
      orderAttemptRef.current = { body: orderBody, key: crypto.randomUUID() };
    }
    const orderHeaders = { "Content-Type": "application/json", "Idempotency-Key": orderAttemptRef.current.key };
    const { url: whatsappUrl } = buildHandoff(cartItems, totalPrice, deliveryFee, whatsAppDiscount);

    setManualWhatsAppUrl(null);
    const handleOrderConflict = async (response: Response) => {
      if (response.status !== 409) return false;
      const conflict = await response.json().catch(() => null);
      const ids = new Set(Array.isArray(conflict?.unavailableItemIds) ? conflict.unavailableItemIds : []);
      const unavailable = items.filter((item) => ids.has(item.id));
      setCheckoutIssue({
        tone: "error",
        message: unavailable.length
          ? `نفدت الأصناف التالية: ${[...new Set(unavailable.map((item) => item.name))].join("، ")}. احذفها لمتابعة الطلب.`
          : "تعذر تأكيد الأصناف المختارة. راجع السلة ثم أعد المحاولة.",
        unavailableItemIds: unavailable.map((item) => item.id),
      });
      return true;
    };

    if (isLikelyIOSDevice()) {
      setIsSubmitting(true);
      trackCheckoutEvent("checkout_started", {
        orderType,
        itemsCount: items.length,
        areaSelected: Boolean(selectedArea),
        handoffMode: "ios_await",
      });

      const iosController = new AbortController();
      const iosTimeoutId = window.setTimeout(() => iosController.abort(), 15000);

      try {
        const orderResponse = await fetch("/api/orders", {
          method: "POST",
          headers: orderHeaders,
          body: orderBody,
          signal: iosController.signal,
        });

        if (await handleOrderConflict(orderResponse)) return;
        if (!orderResponse.ok) throw new Error("save failed");
        const orderData: SavedOrder = await orderResponse.json();

        const savedHandoff = getSavedHandoff(orderData);
        setSavedMobileWhatsAppUrl(savedHandoff.url);

        orderAttemptRef.current = null;
        clearCart();
        rememberPreferredOrderType();
        trackCheckoutEvent("checkout_saved", {
          orderType,
          total: savedHandoff.discount.total,
          discount: savedHandoff.discount.amount,
        });
        // Go straight to WhatsApp instead of routing through /confirmation first: Safari
        // only reliably treats window.location.href as a same-app navigation - opening
        // another app's URL scheme (wa.me -> WhatsApp) without a direct, in-page tap is
        // liable to be silently blocked once a route change has happened in between and
        // the click's user-activation is gone. This mirrors the failure branch below,
        // which already used this exact approach because it's the one proven to work.
        window.location.href = savedHandoff.url;
        track("whatsapp_handoff");
      } catch (error) {
        // Order save failed or timed out — still send the customer to WhatsApp,
        // since that's the channel the business actually fulfills orders from.
        trackCheckoutEvent("checkout_failed", {
          reason: error instanceof Error ? error.name : "unknown",
          handoffMode: "ios_await",
        });
        setManualWhatsAppUrl(whatsappUrl);
        setCheckoutIssue({
          tone: "warning",
          message:
            error instanceof Error && error.name === "AbortError"
              ? "استغرق حفظ الطلب وقتًا أطول من المتوقع — إذا لم يفتح واتساب تلقائيًا استخدم الزر بالأسفل."
              : "تعذر حفظ الطلب تلقائيًا — إذا لم يفتح واتساب تلقائيًا استخدم الزر اليدوي بالأسفل.",
        });
        window.location.href = whatsappUrl;
      } finally {
        window.clearTimeout(iosTimeoutId);
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    trackCheckoutEvent("checkout_started", {
      orderType,
      itemsCount: items.length,
      areaSelected: Boolean(selectedArea),
    });

    const whatsappWindow = window.open("", "_blank");
    if (whatsappWindow) {
      renderWhatsAppHandoffWindow(whatsappWindow, "saving");
      trackCheckoutEvent("whatsapp_popup_opened", { blocked: false });
    } else {
      trackCheckoutEvent("whatsapp_popup_opened", { blocked: true });
      setCheckoutIssue({
        tone: "warning",
        message:
          "تعذر فتح نافذة واتساب تلقائيًا. استخدم الزر اليدوي بالأسفل إذا لم يتم الانتقال.",
      });
      showActionFeedback(
        "إذا لم يفتح واتساب تلقائيًا فاستخدم الزر اليدوي بالأسفل.",
      );
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: orderHeaders,
        body: orderBody,
        signal: controller.signal,
      });

      if (await handleOrderConflict(orderResponse)) {
        window.clearTimeout(timeoutId);
        setIsSubmitting(false);
        try {
          whatsappWindow?.close();
        } catch {
          // The original tab already shows the stock conflict.
        }
        return;
      }
      if (!orderResponse.ok) throw new Error("save failed");
      const orderData: SavedOrder = await orderResponse.json();
      window.clearTimeout(timeoutId);
      const savedHandoff = getSavedHandoff(orderData);

      orderAttemptRef.current = null;
      clearCart();
      rememberPreferredOrderType();

      let whatsappActuallyOpened = false;
      if (whatsappWindow && !whatsappWindow.closed) {
        renderWhatsAppHandoffWindow(whatsappWindow, "opening", savedHandoff.url);
        // Wait out the same 250ms so the "opening" state is visible before redirecting, but
        // await it (rather than fire-and-forget) so we can re-check whether the popup is
        // still open *after* the redirect attempt - if the customer closed it during this
        // window, waOpened must reflect that so the confirmation page still offers a retry.
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        if (!whatsappWindow.closed) {
          try {
            whatsappWindow.opener = null;
            whatsappWindow.location.replace(savedHandoff.url);
            whatsappActuallyOpened = true;
            track("whatsapp_handoff");
          } catch {
            // The confirmation page can retry the handoff and provides a manual link.
          }
        }
      }
      const confirmationId = rememberCheckoutConfirmation({
        name: deliveryInfo.name,
        area: isPickup ? "" : selectedArea?.name || "",
        total: savedHandoff.discount.total,
        discount: savedHandoff.discount.amount,
        code: savedHandoff.discount.code ?? "",
        type: isPickup ? "pickup" : "delivery",
        time: deliveryInfo.scheduledTime ?? "",
        message: savedHandoff.message,
        whatsAppOpened: whatsappActuallyOpened,
      });
      trackCheckoutEvent("checkout_saved", {
        orderType,
        total: savedHandoff.discount.total,
        discount: savedHandoff.discount.amount,
      });
      router.push(`/confirmation?order=${confirmationId}`);
    } catch (error) {
      window.clearTimeout(timeoutId);
      setManualWhatsAppUrl(whatsappUrl);
      if (whatsappWindow && !whatsappWindow.closed) {
        renderWhatsAppHandoffWindow(whatsappWindow, "error");
      }
      try {
        if (!whatsappWindow || whatsappWindow.closed) {
          window.open(whatsappUrl, "_blank");
        }
      } catch {
        window.open(whatsappUrl, "_blank");
      }
      trackCheckoutEvent("checkout_failed", {
        reason: error instanceof Error ? error.name : "unknown",
      });
      setCheckoutIssue({
        tone: "error",
        message:
          error instanceof Error && error.name === "AbortError"
            ? "استغرق حفظ الطلب وقتًا أطول من المتوقع، لكن تم تجهيز واتساب لإكمال الطلب يدويًا."
            : "تعذر حفظ الطلب تلقائيًا، لكن ما زال بإمكانك المتابعة عبر واتساب اليدوي.",
      });
      setIsSubmitting(false);
    }
  };

  if (!storageReady) return <CheckoutLoading />;

  if (items.length === 0) {
    if (savedMobileWhatsAppUrl) {
      return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-white p-6 text-center" dir="rtl">
          <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-[24px] bg-[#F5F5F7] p-6">
            <h1 className="font-serif-text m-0 text-[24px] font-black text-[#1D1D1F]">طلبك جاهز للإرسال</h1>
            <p className="m-0 text-sm leading-relaxed text-[#6E6E73]">اضغط «إرسال» داخل واتساب لإتمام الطلب.</p>
            <Button asChild className="h-[52px] w-full rounded-[12px] bg-[#1E6B45] text-[15px] font-extrabold text-white hover:bg-[#175537]">
              <a href={savedMobileWhatsAppUrl} onClick={() => recordCheckoutEvent("whatsapp_manual_clicked")}>فتح واتساب يدويًا</a>
            </Button>
            <Link href={menuReturnHref} className="inline-flex min-h-11 items-center text-sm font-bold text-[#1D1D1F] underline">
              العودة للقائمة
            </Link>
          </div>
        </main>
      );
    }
    return (
      <main
        className="flex min-h-dvh flex-col items-center justify-center bg-white p-6 text-center"
        dir="rtl"
      >
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#F5F5F7]">
          <Trash2 className="h-9 w-9 text-[#6E6E73]" />
        </div>
        <h1 className="font-serif-text mb-2 text-[24px] font-black text-[#1D1D1F]">السلة فارغة</h1>
        <p className="mb-6 text-sm text-[#6E6E73]">
          لم تقم بإضافة أي منتجات بعد
        </p>
        <Link href={menuReturnHref}>
          <Button className="h-12 rounded-[12px] bg-[#B84B2B] px-8 text-[15px] font-extrabold text-white hover:bg-[#9A3D22]">
            تصفح المنتجات
          </Button>
        </Link>
      </main>
    );
  }

  {
    const selectFulfillment = (method: OrderMode) => {
      setFieldFocusRequest(null);
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.set("type", method);
      router.replace(`/checkout?${nextParams.toString()}`, { scroll: false });
    };

    return (
      <DeliveryFlowEditorial
        isPickup={isPickup}
        onSelectFulfillment={selectFulfillment}
        deliveryInfo={deliveryInfo}
        onNameChange={(v) => handleInputChange("name", v)}
        onPhoneChange={(v) => handleInputChange("phone", v)}
        nameError={errors.name}
        phoneError={errors.phone}
        fieldFocusRequest={fieldFocusRequest}
        deliveryAreas={deliveryAreas}
        loadingDeliveryAreas={loadingDeliveryAreas}
        selectedArea={selectedArea}
        onPickArea={pickArea}
        areaError={errors.area}
        scheduledTime={deliveryInfo.scheduledTime}
        scheduleDays={availableScheduleDays}
        loadingSchedule={loadingSchedule}
        onScheduleChange={handleScheduleChange}
        minimumLeadTimeMinutes={minimumLeadTimeMinutes}
        closedDates={closedDates}
        windows={scheduleWindows}
        schedulePickerOpenSignal={schedulePickerOpenSignal}
        onOpenSchedulePicker={focusSchedulePicker}
        deliveryAccuracyText={deliveryAccuracyText}
        scheduleError={errors.scheduledTime}
        areaSectionRef={areaSectionRef}
        scheduleSectionRef={scheduleSectionRef}
        detailsSectionRef={detailsSectionRef}
        step={step}
        onGoToReview={goToReview}
        onGoToDetails={goToDetails}
        missingCheckoutSteps={missingCheckoutSteps}
        actionFeedback={actionFeedback}
        items={items}
        totalPrice={totalPrice}
        deliveryFee={deliveryFee}
        totalDiscount={discountResult.totalDiscount}
        grandTotal={displayGrandTotal}
        isFinalTotalReady={isFinalTotalReady}
        couponInput={couponInput}
        hasAvailableDiscountCodes={
          discountConfig.enabled && discountConfig.codes.some((code) => code.active)
        }
        onCouponInputChange={setCouponInput}
        onApplyCoupon={applyCoupon}
        onClearCoupon={clearCoupon}
        appliedCouponCode={activeCouponCode}
        couponStatus={couponStatus}
        couponStatusTone={couponStatusTone}
        onConfirmOrder={handleWhatsAppCheckout}
        isSubmitting={isSubmitting}
        checkoutButtonLabel={checkoutButtonLabel}
        manualWhatsAppUrl={manualWhatsAppUrl}
        checkoutIssue={checkoutIssue}
        onRemoveUnavailable={checkoutIssue?.unavailableItemIds?.length ? () => {
          for (const item of items) {
            if (checkoutIssue.unavailableItemIds?.includes(item.id)) removeItem(item.cartKey);
          }
          setCheckoutIssue(null);
        } : undefined}
        onDismissCheckoutIssue={() => setCheckoutIssue(null)}
      />
    );
  }

}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent />
    </Suspense>
  );
}

import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PreviewAdminVariationProvider } from "@/components/admin-orders-preview/variations"
import AdminOrdersPreview from "./page"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("AdminOrdersPreview mobile RTL flows", () => {
  it("shows orders by day and time without status labels, opens details, previews bilingual print, and switches variations", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))

    render(
      <PreviewAdminVariationProvider>
        <AdminOrdersPreview />
      </PreviewAdminVariationProvider>,
    )

    // Orders load showing full receipt card with day & time, items, Print & Invoice — no status UI
    const trayOrderCard = within(await screen.findByRole("article", { name: "الطلب #2403" }))
    expect(trayOrderCard.getByText("نورة القحطاني")).toBeVisible()
    expect(trayOrderCard.getByText(/4:30 م/)).toBeVisible()
    expect(trayOrderCard.getByText(/صينية تقديمات فاخرة/)).toBeVisible()
    expect(trayOrderCard.getByText(/تغليف منفصل/)).toBeVisible()
    expect(trayOrderCard.getByRole("button", { name: "طباعة الطلب #2403" })).toBeVisible()
    expect(trayOrderCard.getByRole("button", { name: "فاتورة الطلب #2403" })).toBeVisible()
    expect(screen.queryByRole("tablist", { name: "تصفية حسب الحالة" })).not.toBeInTheDocument()
    expect(screen.queryByText("قيد التحضير")).not.toBeInTheDocument()
    expect(screen.queryByText("بدء التحضير")).not.toBeInTheDocument()

    // Open order #2403 detail sheet
    fireEvent.click(trayOrderCard.getByText("نورة القحطاني"))
    const detailSheet = within(screen.getByRole("dialog", { name: "تفاصيل الطلب #2403" }))
    expect(detailSheet.getByText("Premium Serving Tray")).toBeVisible()
    expect(detailSheet.getByText(/حجم الصينية: صغير/)).toBeVisible()
    expect(detailSheet.getByText("Kibbeh")).toBeVisible()
    expect(detailSheet.getByText("اليوم")).toBeVisible()
    expect(detailSheet.getByText("وقت الطلب")).toBeVisible()

    // Open bilingual Arabic & English print ticket preview
    fireEvent.click(detailSheet.getByRole("button", { name: "طباعة" }))
    const printDialog = within(screen.getByRole("dialog", { name: /معاينة تذكرة المطبخ/ }))
    expect(printDialog.getByText("Amal Snack")).toBeVisible()
    expect(printDialog.getByText("Kitchen Ticket / تذكرة المطبخ")).toBeVisible()
    expect(printDialog.getByText(/1x\s+Premium Serving Tray/)).toBeVisible()
    expect(printDialog.getByText("صينية تقديمات فاخرة")).toBeVisible()

    // Simulate print and verify printed feedback
    vi.useFakeTimers()
    fireEvent.click(printDialog.getByRole("button", { name: "محاكاة الطباعة" }))
    await act(async () => {
      vi.advanceTimersByTime(400)
    })
    expect(detailSheet.getByRole("status")).toHaveTextContent("تم إرسال الطلب إلى الطابعة")

    // Close detail sheet and test preview demo controls
    vi.useRealTimers()
    fireEvent.click(detailSheet.getByRole("button", { name: "إغلاق تفاصيل الطلب" }))
    fireEvent.click(screen.getByRole("button", { name: "أدوات المعاينة التجريبية" }))
    fireEvent.click(screen.getByRole("button", { name: /محاكاة طلب جديد/ }))
    expect(await screen.findByText(/وصل طلب/)).toBeVisible()
    expect(await screen.findByRole("article", { name: "الطلب #2404" })).toBeVisible()

    fireEvent.click(screen.getByRole("button", { name: "محاكاة انقطاع الاتصال" }))
    expect(await screen.findByText(/تعذّر التحديث/)).toBeVisible()
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()

    // Switch across all 4 minimal Apple variations
    fireEvent.click(screen.getByRole("button", { name: "٢ · مكثّف" }))
    expect(screen.getByRole("button", { name: "٢ · مكثّف" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()
    expect(screen.getByRole("button", { name: "طباعة الطلب #2403" })).toBeVisible()

    fireEvent.click(screen.getByRole("button", { name: "٣ · أمل الدافئ" }))
    expect(screen.getByRole("button", { name: "٣ · أمل الدافئ" })).toHaveAttribute("aria-pressed", "true")

    fireEvent.click(screen.getByRole("button", { name: "٤ · Pro داكن" }))
    expect(screen.getByRole("button", { name: "٤ · Pro داكن" })).toHaveAttribute("aria-pressed", "true")
  })
})

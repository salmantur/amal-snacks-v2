import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PreviewAdminVariationProvider } from "@/components/admin-orders-preview/variations"
import AdminOrdersPreview from "./page"

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("AdminOrdersPreview mobile RTL flows", () => {
  it("lets staff scan orders, filter by status, open details, change status with undo, and preview bilingual print", async () => {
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

    // Orders load in Arabic RTL
    const trayOrderCard = within(await screen.findByRole("article", { name: "الطلب #2403" }))
    expect(trayOrderCard.getByText("نورة القحطاني")).toBeVisible()
    expect(trayOrderCard.getByText(/صينية تقديمات فاخرة/)).toBeVisible()
    expect(trayOrderCard.getByText(/تغليف منفصل/)).toBeVisible()

    // Status filter narrows down to pending orders
    const statusTabs = within(screen.getByRole("tablist", { name: "تصفية حسب الحالة" }))
    fireEvent.click(statusTabs.getByRole("tab", { name: /جديد/ }))
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()
    expect(screen.queryByRole("article", { name: "الطلب #2402" })).not.toBeInTheDocument()

    // Reset back to all
    fireEvent.click(statusTabs.getByRole("tab", { name: /الكل/ }))
    expect(screen.getByRole("article", { name: "الطلب #2402" })).toBeVisible()

    // Open order #2403 detail sheet
    fireEvent.click(trayOrderCard.getByText("نورة القحطاني"))
    const detailSheet = within(screen.getByRole("dialog", { name: "تفاصيل الطلب #2403" }))
    expect(detailSheet.getByText("Premium Serving Tray")).toBeVisible()
    expect(detailSheet.getByText(/حجم الصينية: صغير/)).toBeVisible()
    expect(detailSheet.getByText("Kibbeh")).toBeVisible()

    // Advance status from pending -> preparing inside detail sheet
    fireEvent.click(detailSheet.getByRole("button", { name: "بدء التحضير" }))
    expect(detailSheet.getByRole("button", { name: "جاهز للتسليم" })).toBeVisible()
    expect(screen.getByRole("button", { name: "تراجع" })).toBeVisible()

    // Undo reverts back to pending
    fireEvent.click(screen.getByRole("button", { name: "تراجع" }))
    expect(detailSheet.getByRole("button", { name: "بدء التحضير" })).toBeVisible()

    // Open bilingual Arabic & English print ticket preview
    fireEvent.click(detailSheet.getByRole("button", { name: "طباعة" }))
    const printDialog = within(screen.getByRole("dialog", { name: /معاينة تذكرة المطبخ/ }))
    expect(printDialog.getByText("Amal Snack")).toBeVisible()
    expect(printDialog.getByText("Kitchen Ticket / تذكرة المطبخ")).toBeVisible()
    expect(printDialog.getByText(/1x\s+Premium Serving Tray/)).toBeVisible()
    expect(printDialog.getByText("صينية تقديمات فاخرة")).toBeVisible()

    // Simulate print and verify printed badge feedback
    vi.useFakeTimers()
    fireEvent.click(printDialog.getByRole("button", { name: "محاكاة الطباعة" }))
    await act(async () => {
      vi.advanceTimersByTime(400)
    })
    expect(detailSheet.getByRole("status")).toHaveTextContent("تم إرسال الطلب إلى الطابعة")

    // Close detail sheet and test preview demo controls (incoming order + refresh failure)
    vi.useRealTimers()
    fireEvent.click(detailSheet.getByRole("button", { name: "إغلاق تفاصيل الطلب" }))
    fireEvent.click(screen.getByRole("button", { name: "أدوات المعاينة التجريبية" }))
    fireEvent.click(screen.getByRole("button", { name: /محاكاة طلب جديد/ }))
    expect(await screen.findByText(/وصل طلب جديد/)).toBeVisible()
    expect(await screen.findByRole("article", { name: "الطلب #2404" })).toBeVisible()

    fireEvent.click(screen.getByRole("button", { name: "محاكاة انقطاع الاتصال" }))
    expect(await screen.findByText(/تعذّر التحديث/)).toBeVisible()
    // Orders remain visible during interrupted refresh
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()

    // Switch through all 4 minimal Apple variations and confirm orders + print remain accessible
    fireEvent.click(screen.getByRole("button", { name: "٢ · قائمة iOS" }))
    expect(screen.getByRole("button", { name: "٢ · قائمة iOS" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()
    expect(screen.getByRole("button", { name: "طباعة الطلب #2403" })).toBeVisible()

    fireEvent.click(screen.getByRole("button", { name: "٣ · أمل الدافئ" }))
    expect(screen.getByRole("button", { name: "٣ · أمل الدافئ" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()

    fireEvent.click(screen.getByRole("button", { name: "٤ · Pro داكن" }))
    expect(screen.getByRole("button", { name: "٤ · Pro داكن" })).toHaveAttribute("aria-pressed", "true")
    expect(screen.getByRole("article", { name: "الطلب #2403" })).toBeVisible()
  })
})

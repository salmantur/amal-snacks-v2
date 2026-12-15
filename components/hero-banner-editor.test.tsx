import { fireEvent, render, screen } from "@testing-library/react"
import { expect, it, vi } from "vitest"
import { DEFAULT_STORE, bannerError, editableBanner, DEFAULT_BANNER } from "@/lib/banner"
import { HeroBannerEditor } from "./hero-banner-editor"

const publishDraft = vi.fn()
vi.mock("@/hooks/use-banner-config", () => ({
  useBannerConfig: () => ({ ...DEFAULT_STORE, publishDraft }),
}))
vi.mock("swr", () => ({ default: () => ({ data: [] }) }))

it("shows only applicable controls and never publishes an invalid image", async () => {
  render(<HeroBannerEditor design="atelier" onDraftChange={vi.fn()} />)
  const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }))
  expect(screen.queryByLabelText("رفع صورة")).toBeNull()
  click("بانر مع صورة مخصصة")
  expect(screen.getByLabelText("رفع صورة")).toBeInTheDocument()
  click("نشر الآن")
  expect(screen.getByRole("alert")).toHaveTextContent("ارفع صورة")
  expect(publishDraft).not.toHaveBeenCalled()
  click("عرض منتج مميز")
  expect(screen.getByLabelText("المنتج المميز")).toBeInTheDocument()
  click("إخفاء البانر بالكامل")
  expect(screen.queryByLabelText("المنتج المميز")).toBeNull()
  expect(screen.queryByLabelText("العنوان")).toBeNull()
  expect(screen.queryByText("التنسيق")).toBeNull()
  click("نشر الآن")
  expect(await screen.findByText("تم نشر البانر")).toBeInTheDocument()
  expect(publishDraft).toHaveBeenCalledWith(expect.objectContaining({ mode: "hidden" }))
})

it("preserves legacy artwork and rejects unsafe CTA destinations", () => {
  const config = editableBanner({ ...DEFAULT_BANNER, full_design_mode: true, full_design_url: "/art.webp", featured_product_id: "old" })
  expect(config).toMatchObject({ mode: "image", image_url: "/art.webp", headline: "" })
  for (const href of ["javascript:alert(1)", "//example.com", "/\\evil", "https://"]) {
    expect(bannerError({ ...config, cta: "زر", href }, false)).toBeTruthy()
  }
})

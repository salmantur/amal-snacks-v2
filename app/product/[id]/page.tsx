"use client"

import { Suspense } from "react"
import { useMenuReturnHref } from "@/lib/menu-return"
import { PreviewDesignSwitcher, usePreviewDesign } from "@/lib/preview-design"
import { useParams, useRouter } from "next/navigation"
import { useMenu } from "@/hooks/use-menu"
import { TrayPicker } from "@/components/tray-picker"

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", "SF Pro Text", var(--font-thmanyah-sans), sans-serif'
const ASOS_FONT = "var(--font-asos-sans), var(--font-tajawal), sans-serif"
const EASY_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", var(--font-tajawal), var(--font-thmanyah-sans), sans-serif'

function ProductPageContent() {
  const menuReturnHref = useMenuReturnHref()
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const { design, setDesign, bannerHidden, hideBanner } = usePreviewDesign()
  const { menuItems, isLoading } = useMenu()
  const item = menuItems.find((menuItem) => menuItem.id === params.id)
  const isAsos = design === "asos"
  const isEasy = design === "easy"
  const activeFont = isEasy ? EASY_FONT : isAsos ? ASOS_FONT : APPLE_FONT

  const hasIngredients = (item?.ingredients?.length || 0) > 0
  const isTraySizeVariant =
    item?.category === "trays" &&
    item.limit === 1 &&
    hasIngredients &&
    (item.ingredients || []).some((ingredient) => ingredient.includes("::"))

  if (isLoading) {
    return (
      <div
        className={
          isEasy
            ? "flex min-h-dvh items-center justify-center bg-[#FFFDF9] text-[18px] font-bold text-[#4A4543]"
            : "flex min-h-dvh items-center justify-center bg-white text-sm text-[#6E6E73]"
        }
        dir="rtl"
        style={{ fontFamily: activeFont }}
      >
        جارِ التحميل...
      </div>
    )
  }

  if (!item || !isTraySizeVariant) {
    return (
      <div
        className={
          isEasy
            ? "flex min-h-dvh flex-col items-center justify-center gap-5 bg-[#FFFDF9] p-6 text-center"
            : "flex min-h-dvh flex-col items-center justify-center gap-4 bg-white p-6 text-center"
        }
        dir="rtl"
        style={{ fontFamily: activeFont }}
      >
        <p className={isEasy ? "text-[18px] font-bold text-[#111111]" : "text-sm text-[#6E6E73]"}>
          {!item ? "لم يتم العثور على هذا المنتج." : "هذا المنتج لا يدعم صفحة العرض هذه حاليًا."}
        </p>
        <button
          type="button"
          onClick={() => router.push(menuReturnHref)}
          className={
            isEasy
              ? "min-h-14 rounded-[16px] border-none bg-[#A82B52] px-8 text-[17px] font-extrabold text-white"
              : isAsos
                ? "min-h-11 border-none bg-[#111111] px-6 text-sm font-extrabold text-white"
                : "min-h-11 rounded-[10px] border-none bg-[#0071E3] px-6 text-sm font-normal text-white"
          }
        >
          العودة للرئيسية
        </button>
      </div>
    )
  }

  return (
    <div className={isEasy ? "flex h-dvh flex-col overflow-hidden bg-[#FFFDF9]" : "flex h-dvh flex-col overflow-hidden bg-white"}>
      <PreviewDesignSwitcher
        design={design}
        onChange={setDesign}
        hidden={bannerHidden}
        onHide={hideBanner}
      />
      <div
        className={
          isEasy
            ? "min-h-0 flex-1 overflow-hidden bg-[#FFFDF9] md:bg-[#F4EFE6] md:py-5"
            : "min-h-0 flex-1 overflow-hidden bg-white md:bg-[#F5F5F7] md:py-5"
        }
      >
        <div
          className={
            isEasy
              ? "mx-auto h-full w-full overflow-hidden bg-[#FFFDF9] md:max-w-[560px] md:rounded-[24px] md:border-[1.5px] md:border-[#CFC6B8] md:shadow-[0_20px_50px_-24px_rgba(17,17,17,0.18)]"
              : isAsos
                ? "mx-auto h-full w-full overflow-hidden bg-white md:max-w-[520px] md:border md:border-[#E5E5E8]"
                : "mx-auto h-full w-full overflow-hidden bg-white md:max-w-[520px] md:rounded-[28px] md:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.18)]"
          }
        >
          <TrayPicker
            item={item}
            design={design}
            onBack={() => router.back()}
            onAdded={() => router.push(menuReturnHref)}
          />
        </div>
      </div>
    </div>
  )
}

export default function ProductPage() {
  return (
    <Suspense fallback={null}>
      <ProductPageContent />
    </Suspense>
  )
}

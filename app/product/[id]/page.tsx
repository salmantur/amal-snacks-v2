"use client"

import { useMenuReturnHref } from "@/lib/menu-return"
import { useParams, useRouter } from "next/navigation"
import { useTransition } from "react"
import { useSWRConfig } from "swr"
import { MENU_API_PATH, useMenu } from "@/hooks/use-menu"
import { TrayPicker } from "@/components/tray-picker"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"

export default function ProductPage() {
  const menuReturnHref = useMenuReturnHref()
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const { menuItems, error, isLoading } = useMenu()
  const { mutate } = useSWRConfig()
  const [isRetrying, startRetry] = useTransition()
  const item = menuItems.find((menuItem) => menuItem.id === params.id)
  const loadFailed = !item && Boolean(error)

  if (isLoading || isRetrying) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground" dir="rtl">
        جارِ التحميل...
      </div>
    )
  }

  if (!item || !isTraySizeVariantItem(item)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-6 text-center" dir="rtl">
        {loadFailed ? (
          <>
            <p role="alert" className="text-sm text-muted-foreground">تعذّر تحميل المنتج. حاول مرة أخرى.</p>
            <button
              type="button"
              className="min-h-11 rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-background"
              onClick={() => startRetry(async () => {
                await mutate(MENU_API_PATH).catch(() => {
                  // useMenu reports the request error.
                })
              })}
            >
              إعادة المحاولة
            </button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{!item ? "لم يتم العثور على هذا المنتج." : "هذا المنتج لا يدعم صفحة العرض هذه حاليًا."}</p>
        )}
        <button
          type="button"
          onClick={() => router.push(menuReturnHref)}
          className={loadFailed ? "min-h-11 px-5 text-sm font-bold underline" : "min-h-11 rounded-full bg-foreground px-5 py-2.5 text-sm font-bold text-background"}
        >
          العودة للرئيسية
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-background p-0 md:flex md:items-center md:justify-center md:p-6">
      <div className="mx-auto h-dvh w-full overflow-hidden bg-[#f7f2ea] shadow-none md:h-[min(860px,calc(100dvh-3rem))] md:max-w-[420px] md:rounded-[38px] md:shadow-[0_40px_80px_-30px_rgba(20,15,10,0.42)]">
        <TrayPicker item={item} onBack={() => router.replace(menuReturnHref)} onAdded={() => router.push(menuReturnHref)} />
      </div>
    </div>
  )
}

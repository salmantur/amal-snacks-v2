"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { useCart } from "@/components/cart-provider"
import { choose, consent, enabled, preference, stopAnalytics, storefrontPage, track } from "@/lib/store-analytics"

export function useProductView(id?: string) {
  const viewed = useRef<string | undefined>(undefined)
  useEffect(() => {
    function report() {
      if (!id || !enabled() || consent() !== "yes") {
        viewed.current = undefined
      } else if (viewed.current !== id) {
        viewed.current = id
        track("view_item", [{ id }])
      }
    }
    report()
    window.addEventListener("amal-consent", report)
    return () => window.removeEventListener("amal-consent", report)
  }, [id])
}

export function StoreAnalytics() {
  const path = usePathname()
  const { items, storageReady } = useCart()
  const [visible, setVisible] = useState(false)
  const [allowed, setAllowed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const last = useRef({ path: "", checkout: false })

  useEffect(() => {
    function sync() {
      const active = enabled() && !!storefrontPage(path)
      if (!active || consent() !== "yes") stopAnalytics(consent() !== "yes")
      setVisible(active)
      setAllowed(active && consent() === "yes")
      if (active && consent() === null) dialog.current?.showModal()
      else dialog.current?.close()
    }
    function storage(event: StorageEvent) {
      if (!event.key || event.key === preference) sync()
    }
    sync()
    window.addEventListener("storage", storage)
    window.addEventListener("amal-consent", sync)
    return () => {
      window.removeEventListener("storage", storage)
      window.removeEventListener("amal-consent", sync)
    }
  }, [path])

  useEffect(() => {
    if (!allowed || !storefrontPage(path)) {
      last.current = { path: "", checkout: false }
      return
    }
    if (last.current.path !== path) {
      last.current = { path, checkout: false }
      track("page_view")
    }
    if (path === "/checkout" && storageReady && items.length && !last.current.checkout) {
      last.current.checkout = true
      track("begin_checkout", items)
    }
  }, [allowed, path, storageReady, items])

  if (!storefrontPage(path)) return null
  return (
    <>
      {visible && (
        <footer className="bg-canvas px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] text-center">
          <button type="button" className="min-h-11 text-ink underline" onClick={() => dialog.current?.showModal()}>
            الخصوصية وإعدادات التحليلات
          </button>
        </footer>
      )}
      <dialog ref={dialog} aria-labelledby="privacy-title" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[20px] bg-white p-5 text-start text-ink backdrop:bg-black/30">
        <h2 id="privacy-title" className="text-xl font-bold">خصوصية التصفح</h2>
        <p className="my-3 leading-7">
          بموافقتك نستخدم Google Analytics لتحسين المتجر. بعد الموافقة يتصل متصفحك بجوجل ويشارك عنوان الإنترنت ومعلومات الجهاز ومعرّفات المتصفح والجلسة ومصدر الزيارة ورموز الحملات المعتمدة ومدة التفاعل وصفحات التصفح ومعرّفات المنتجات والكميات وبدء الدفع والانتقال إلى واتساب. قد تُعالج البيانات خارج المملكة. لا نرسل اسمك أو هاتفك أو عنوانك أو رسائلك إلى جوجل.
        </p>
        <p className="mb-3 leading-7">
          نحفظ اختيارك في هذا المتصفح وتستخدم جوجل ملفات تعريف ارتباط للتحليلات لمدة ٣٠ دقيقة تتجدد مع الاستخدام. يمكنك الطلب دون موافقة وتغيير اختيارك في أسفل الصفحة.
          {" "}<a href="https://policies.google.com/privacy?hl=ar" target="_blank" rel="noreferrer" className="underline">سياسة خصوصية جوجل</a>
        </p>
        <form method="dialog" className="flex gap-3">
          <button className="min-h-11 flex-1 rounded-xl border border-line" onClick={() => choose("yes")}>أوافق</button>
          <button className="min-h-11 flex-1 rounded-xl border border-line" onClick={() => choose("no")}>أرفض</button>
        </form>
      </dialog>
    </>
  )
}

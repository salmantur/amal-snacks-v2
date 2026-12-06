import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight, Sparkles } from "lucide-react"
import { ADMIN_NAV_GROUPS } from "@/app/admin/nav-items"
import { PreviewAdminMenuButton } from "@/components/admin-orders-preview/preview-admin-shell"

export default async function PreviewAdminSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  const item = ADMIN_NAV_GROUPS.flatMap((group) => group.items).find((entry) => entry.href === "/admin/" + section)
  if (!item) notFound()

  return (
    <>
      <header
        className="sticky top-0 z-20 border-b border-admin-border bg-white/95 backdrop-blur-md"
        style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
      >
        <div className="mx-auto flex min-h-14 max-w-[1280px] items-center justify-between gap-3 px-4 pb-2 sm:px-8">
          <div className="flex items-center gap-2.5">
            <PreviewAdminMenuButton />
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amal-pink-light text-primary ring-1 ring-primary/15 xl:hidden"
            >
              <Sparkles className="size-4" />
            </span>
            <div>
              <h1 className="font-serif-text text-xl font-extrabold leading-tight text-admin-ink">
                {item.label}
              </h1>
              <p className="text-[11px] font-medium text-admin-muted">أمل سناك · معاينة التنقل</p>
            </div>
          </div>
          <Link
            href="/preview/admin-orders"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-admin-ink px-3.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
          >
            <ArrowRight aria-hidden="true" className="size-3.5" />
            <span>العودة للطلبات</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8">
        <div className="rounded-2xl border border-admin-border bg-white p-5">
          <p className="text-sm font-bold text-admin-ink">قسم «{item.label}» — قيد التصميم لاحقًا</p>
          <p className="mt-1.5 text-xs leading-relaxed text-admin-muted">
            تبدأ هذه المعاينة بتصميم صفحة الطلبات على الجوال أولًا. بعد اعتماد تصميم الطلبات، سننتقل لتوحيد باقي أقسام لوحة التحكم بنفس الهوية.
          </p>
        </div>
      </main>
    </>
  )
}

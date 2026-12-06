import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { ADMIN_NAV_GROUPS } from "@/app/admin/nav-items"
import { PreviewAdminMenuButton } from "@/components/admin-orders-preview/preview-admin-shell"
import { APPLE_HEADING_FONT, APPLE_TOKENS } from "@/components/admin-orders-preview/types"

export default async function PreviewAdminSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  const item = ADMIN_NAV_GROUPS.flatMap((group) => group.items).find((entry) => entry.href === "/admin/" + section)
  if (!item) notFound()

  return (
    <>
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-xl"
        style={{
          background: APPLE_TOKENS.headerBg,
          borderColor: APPLE_TOKENS.line,
          paddingTop: "max(0.75rem, env(safe-area-inset-top))",
        }}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 pb-3 sm:px-8">
          <div className="flex items-center gap-3">
            <PreviewAdminMenuButton />
            <div>
              <h1
                className="text-[24px] font-bold leading-none tracking-tight"
                style={{ color: APPLE_TOKENS.ink, fontFamily: APPLE_HEADING_FONT }}
              >
                {item.label}
              </h1>
              <p className="mt-1 text-[12px]" style={{ color: APPLE_TOKENS.muted }}>
                أمل سناك · معاينة التنقل
              </p>
            </div>
          </div>
          <Link
            href="/preview/admin-orders"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            style={{ background: APPLE_TOKENS.ink }}
          >
            <ArrowRight aria-hidden="true" className="size-3.5" />
            <span>العودة للطلبات</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8">
        <div
          className="rounded-[20px] bg-white p-6"
          style={{ boxShadow: APPLE_TOKENS.cardShadow }}
        >
          <p className="text-[16px] font-semibold" style={{ color: APPLE_TOKENS.ink }}>
            قسم «{item.label}» — قيد التصميم لاحقًا
          </p>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: APPLE_TOKENS.muted }}>
            تبدأ هذه المعاينة بتصميم صفحة الطلبات على الجوال بنفس مبادئ تصميم Apple أولًا. بعد اعتمادها سنوحّد باقي أقسام لوحة التحكم بنفس اللغة.
          </p>
        </div>
      </main>
    </>
  )
}

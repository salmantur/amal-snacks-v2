import { notFound } from "next/navigation"
import { AdminPageHeader } from "@/app/admin/page-header"
import { ADMIN_NAV_GROUPS } from "@/app/admin/nav-items"

export default async function PreviewAdminSection({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params
  const item = ADMIN_NAV_GROUPS.flatMap((group) => group.items).find((entry) => entry.href === "/admin/" + section)
  if (!item) notFound()

  return (
    <>
      <AdminPageHeader title={item.label} />
      <main className="mx-auto max-w-[1280px] px-4 py-5 sm:px-8">
        <p className="rounded-xl border border-admin-border bg-white px-4 py-3 text-sm text-admin-muted">
          هذه معاينة للتنقل بين أقسام الإدارة.
        </p>
      </main>
    </>
  )
}

import { Suspense } from "react"
import { unstable_cache } from "next/cache"
import { SWRConfig } from "swr"
import type { Metadata } from "next"
import { LuxuryDesignsPage } from "@/components/luxury-designs-page"
import { fetchMenuItems } from "@/lib/fetch-menu"
import { decodeMenuItems } from "@/lib/text"

export const metadata: Metadata = {
  title: "تصاميم المتجر الجديدة | أمل سناكس",
  description: "معرض التصاميم الجديدة لمتجر أمل سناكس وفق معايير واجهة المستخدم الفاخرة",
}

const getCachedMenu = unstable_cache(async () => fetchMenuItems(), ["home-page-menu"], {
  revalidate: 30,
  tags: ["menu"],
})

async function DesignsData() {
  const { data, error } = await getCachedMenu()
  const menuFallback = { data: decodeMenuItems(data), error }

  return (
    <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
      <LuxuryDesignsPage />
    </SWRConfig>
  )
}

export default function DesignsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#FAF8F5] p-6 text-center text-sm text-[#6B6566]">
          جارٍ تحميل التصاميم...
        </div>
      }
    >
      <DesignsData />
    </Suspense>
  )
}

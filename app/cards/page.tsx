import { Suspense } from "react"
import { unstable_cache } from "next/cache"
import { SWRConfig } from "swr"
import type { Metadata } from "next"
import { AppleCardsShowcase } from "@/components/apple-cards-showcase"
import { fetchMenuItems } from "@/lib/fetch-menu"
import { decodeMenuItems } from "@/lib/text"

export const metadata: Metadata = {
  title: "بطاقات المنتجات | أمل سناكس",
  description: "معرض تصاميم بطاقات المنتجات الكبيرة بدون إطار بأسلوب Apple",
}

const getCachedMenu = unstable_cache(async () => fetchMenuItems(), ["home-page-menu"], {
  revalidate: 30,
  tags: ["menu"],
})

async function CardsData() {
  const { data, error } = await getCachedMenu()
  const menuFallback = { data: decodeMenuItems(data), error }

  return (
    <SWRConfig value={{ fallback: { "/api/menu": menuFallback } }}>
      <AppleCardsShowcase />
    </SWRConfig>
  )
}

export default function CardsPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F5F5F7] p-6 text-center text-sm text-[#6E6E73]">
          جارٍ تحميل البطاقات...
        </div>
      }
    >
      <CardsData />
    </Suspense>
  )
}

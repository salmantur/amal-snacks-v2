// Instant-render fallback for the Suspense boundary around HomeData in
// app/page.tsx - shown while the (now cached, but still async) menu fetch
// resolves, so the customer sees a shaped, on-brand shell immediately
// instead of a blank white page. Colors match components/home-layout-preview.tsx's
// EditorialPreview so the swap-in doesn't flash.

const INK = "oklch(16% 0.01 280)"
const SURFACE = "oklch(98% 0.003 75)"
const IMG_BG = "oklch(93% 0.02 75)"
const BORDER = "oklch(93% 0.008 270)"

export function HomeSkeleton() {
  return (
    <div className="min-h-dvh" dir="rtl" style={{ background: SURFACE }}>
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col" style={{ background: SURFACE }}>
        <div className="grid h-[calc(4rem+env(safe-area-inset-top))] shrink-0 grid-cols-[1fr_auto_1fr] items-center px-5 pt-[env(safe-area-inset-top)]">
          <span className="flex h-11 w-11 items-center justify-center">
            <span className="flex h-[34px] w-[34px] flex-col items-start justify-center gap-[5px]">
              <span className="h-[1.5px] w-[18px]" style={{ background: INK }} />
              <span className="h-[1.5px] w-[11px]" style={{ background: INK }} />
            </span>
          </span>
          <span className="font-serif-text text-[17px] font-black tracking-[0.2px]" style={{ color: INK }}>
            أمل سناك
          </span>
          <span className="h-11 w-11" />
        </div>

        <div className="px-5 pb-[22px] pt-5">
          <div className="mb-2.5 h-3 w-24 rounded-full motion-safe:animate-pulse" style={{ background: IMG_BG }} />
          <div className="h-[84px] w-2/3 rounded-xl motion-safe:animate-pulse" style={{ background: IMG_BG }} />
        </div>

        <div className="px-5">
          <div className="mb-5 h-9 rounded-lg motion-safe:animate-pulse" style={{ background: IMG_BG }} />
          <div className="flex gap-2 overflow-hidden border-b pb-3" style={{ borderColor: BORDER }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 w-20 flex-shrink-0 motion-safe:animate-pulse rounded-full" style={{ background: IMG_BG }} />
            ))}
          </div>
        </div>

        <div className="mt-2.5 px-5 pb-6">
          <div className="mb-3.5 h-4 w-24 motion-safe:animate-pulse rounded" style={{ background: IMG_BG }} />
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-[4/3] motion-safe:animate-pulse rounded-[24px]" style={{ background: IMG_BG }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

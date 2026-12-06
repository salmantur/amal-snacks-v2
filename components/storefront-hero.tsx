import { cn } from "@/lib/utils"

export type HomePreviewVariant = "studio" | "soft" | "market" | "editorial"

const appearance = {
  editorial: {
    surface: "border-[#e9ded2] bg-[#f8f1e8] text-[#302118]",
    layout: "px-5 py-7 sm:px-9 sm:py-9",
    title: "text-[clamp(2.2rem,8vw,4.1rem)]",
    english: "mt-3 text-[14px] tracking-[0.12em] text-[#7b4c37]",
  },
  studio: {
    surface: "border-[#dfcfb6] bg-[#efe3cf] text-[#35271f]",
    layout: "border-s-[6px] border-s-[#85462f] px-5 py-9 sm:px-10 sm:py-12",
    title: "text-[clamp(2.45rem,9vw,5rem)]",
    english: "mt-4 text-sm tracking-[0.19em] text-[#70452d]",
  },
  soft: {
    surface: "border-[#ebdce5] bg-[linear-gradient(145deg,#f9eef0_0%,#f2edf7_100%)] text-[#392940]",
    layout: "px-4 py-10 text-center sm:px-7 sm:py-12",
    title: "text-[clamp(2.35rem,9vw,4.4rem)]",
    english: "mt-3 text-base tracking-[0.06em] text-[#71536e]",
  },
  market: {
    surface: "border-[#264434] bg-[#264434] text-[#fff9ee]",
    layout: "px-5 py-5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-8 sm:py-7",
    title: "text-[clamp(2.1rem,8vw,3.5rem)]",
    english: "mt-2 text-sm tracking-[0.08em] text-[#ebe0cc]",
  },
} satisfies Record<HomePreviewVariant, Record<"surface" | "layout" | "title" | "english", string>>

export function StorefrontHero({ variant, catering }: { variant: HomePreviewVariant; catering: boolean }) {
  const style = appearance[variant]
  return (
    <section
      aria-labelledby="storefront-brand"
      className={cn("mx-5 mb-5 mt-3 rounded-[24px] border", style.surface, style.layout)}
    >
      <div>
        <h1 id="storefront-brand" className={cn("font-serif-text font-black leading-[1.16]", style.title)}>
          أمل سناكس
        </h1>
        <p lang="en" dir="ltr" className={cn("inline-block font-semibold leading-tight", style.english)}>
          Amal Snacks
        </p>
      </div>
      <p className="mt-3 max-w-md text-sm leading-relaxed sm:text-base">
        {catering ? "باقات كاترينج لمناسباتك، مع خيارات أطباق تناسب ضيوفك." : "مأكولات وضيافة لمناسباتك"}
      </p>
    </section>
  )
}

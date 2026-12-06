"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Menu, X } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { ADMIN_NAV_GROUPS, ADMIN_QUICK_LINKS } from "@/app/admin/nav-items"
import { APPLE_FONT, APPLE_HEADING_FONT, APPLE_TOKENS } from "./types"

const PreviewDrawerContext = createContext<{
  open: boolean
  openDrawer: (trigger: HTMLButtonElement) => void
} | null>(null)

export function PreviewAdminMenuButton() {
  const drawer = useContext(PreviewDrawerContext)
  if (!drawer) return null
  return (
    <button
      type="button"
      onClick={(event) => drawer.openDrawer(event.currentTarget)}
      aria-label="فتح القائمة"
      aria-expanded={drawer.open}
      aria-haspopup="dialog"
      className="hidden size-11 flex-none items-center justify-center rounded-full bg-white text-[#1D1D1F] transition-transform active:scale-95 sm:flex xl:hidden"
      style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}
    >
      <Menu aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />
    </button>
  )
}

function navHref(href: string, basePath: string) {
  return basePath + href.slice("/admin".length)
}

function isCurrent(pathname: string, href: string, basePath: string) {
  return pathname === href || (href !== basePath && pathname.startsWith(href + "/"))
}

function BrandWordmark() {
  return (
    <div className="min-w-0">
      <p
        className="text-[19px] font-bold leading-tight tracking-tight"
        style={{ color: APPLE_TOKENS.ink, fontFamily: APPLE_HEADING_FONT }}
      >
        أمل سناك
      </p>
      <p className="mt-0.5 text-[11px] font-medium" style={{ color: APPLE_TOKENS.muted }}>
        لوحة الإدارة
      </p>
    </div>
  )
}

function PreviewNavList({
  basePath,
  pathname,
  onNavigate,
}: {
  basePath: string
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <>
      <nav aria-label="أقسام الإدارة" className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {ADMIN_NAV_GROUPS.map(({ label, items }) => (
          <section key={label} aria-label={label}>
            <h2
              className="mb-2 px-3 text-[11px] font-semibold tracking-wide"
              style={{ color: APPLE_TOKENS.mutedLight }}
            >
              {label}
            </h2>
            <div className="space-y-0.5">
              {items.map((item) => {
                const href = navHref(item.href, basePath)
                const current = isCurrent(pathname, href, basePath)
                return (
                  <Link
                    key={item.href}
                    href={href}
                    prefetch={false}
                    onClick={onNavigate}
                    aria-current={current ? "page" : undefined}
                    className="flex min-h-[44px] items-center gap-3 rounded-[12px] px-3 text-[14px] transition-colors"
                    style={{
                      background: current ? APPLE_TOKENS.surfaceSoft : "transparent",
                      color: current ? APPLE_TOKENS.ink : APPLE_TOKENS.muted,
                      fontWeight: current ? 600 : 500,
                    }}
                  >
                    <item.icon
                      aria-hidden="true"
                      className="size-[18px] shrink-0"
                      strokeWidth={current ? 2.1 : 1.75}
                      style={{ color: current ? APPLE_TOKENS.berry : APPLE_TOKENS.muted }}
                    />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="border-t px-3 py-3" style={{ borderColor: APPLE_TOKENS.line }}>
        <Link
          href="/"
          prefetch={false}
          onClick={onNavigate}
          className="flex min-h-[44px] items-center gap-2.5 rounded-[12px] px-3 text-[14px] font-medium transition-colors hover:bg-[#F5F5F7]"
          style={{ color: APPLE_TOKENS.muted }}
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          <span>عرض المتجر</span>
        </Link>
      </div>
    </>
  )
}

export function PreviewAdminShell({
  children,
  basePath = "/preview/admin-orders",
}: {
  children: ReactNode
  basePath?: string
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1280px)")
    const closeOnDesktop = () => {
      if (query.matches) setOpen(false)
    }
    query.addEventListener("change", closeOnDesktop)
    return () => query.removeEventListener("change", closeOnDesktop)
  }, [])

  function openDrawer(trigger: HTMLButtonElement) {
    opener.current = trigger
    setOpen(true)
  }

  return (
    <PreviewDrawerContext.Provider value={{ open, openDrawer }}>
      <div
        dir="rtl"
        className="min-h-dvh xl:grid xl:grid-cols-[15rem_minmax(0,1fr)]"
        style={{
          background: APPLE_TOKENS.canvas,
          color: APPLE_TOKENS.ink,
          fontFamily: APPLE_FONT,
        }}
      >
        {/* Desktop Sidebar */}
        <aside
          className="sticky top-0 hidden h-dvh flex-col border-e bg-white xl:flex"
          style={{ borderColor: APPLE_TOKENS.line }}
        >
          <div className="border-b px-5 py-5" style={{ borderColor: APPLE_TOKENS.line }}>
            <BrandWordmark />
          </div>
          <PreviewNavList basePath={basePath} pathname={pathname} />
        </aside>

        {/* Main Viewport */}
        <div className="min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:pb-0">
          {children}
        </div>

        {/* Native iOS Frosted Tab Bar */}
        <nav
          aria-label="التنقل السريع"
          className="fixed inset-x-0 bottom-0 z-30 border-t px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:hidden"
          style={{
            background: APPLE_TOKENS.tabBarBg,
            borderColor: APPLE_TOKENS.line,
          }}
        >
          <div className="mx-auto grid max-w-md grid-cols-4">
            {ADMIN_QUICK_LINKS.map((item) => {
              const href = navHref(item.href, basePath)
              const current = isCurrent(pathname, href, basePath)
              return (
                <Link
                  key={item.href}
                  href={href}
                  prefetch={false}
                  aria-current={current ? "page" : undefined}
                  className="flex min-h-[48px] flex-col items-center justify-center gap-1 text-[11px] transition-opacity active:opacity-60"
                  style={{
                    color: current ? APPLE_TOKENS.ink : APPLE_TOKENS.mutedLight,
                    fontWeight: current ? 600 : 400,
                  }}
                >
                  <item.icon aria-hidden="true" className="size-[20px]" strokeWidth={current ? 2.1 : 1.6} />
                  <span className="leading-none">{item.label}</span>
                </Link>
              )
            })}
            <button
              type="button"
              aria-expanded={open}
              aria-haspopup="dialog"
              onClick={(event) => openDrawer(event.currentTarget)}
              className="flex min-h-[48px] flex-col items-center justify-center gap-1 text-[11px] font-normal transition-opacity active:opacity-60"
              style={{ color: APPLE_TOKENS.mutedLight }}
            >
              <Menu aria-hidden="true" className="size-[20px]" strokeWidth={1.6} />
              <span className="leading-none">المزيد</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Navigation Drawer */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!opener.current?.isConnected) return
            event.preventDefault()
            opener.current.focus()
          }}
          className="flex w-[min(85vw,19.5rem)] flex-col gap-0 border-[#E8E8ED] bg-white p-0 pb-[env(safe-area-inset-bottom)] text-[#1D1D1F] sm:max-w-xs [&>button:last-child]:hidden"
          style={{ fontFamily: APPLE_FONT }}
          dir="rtl"
        >
          <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: APPLE_TOKENS.line }}>
            <SheetTitle className="sr-only">لوحة التحكم</SheetTitle>
            <BrandWordmark />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق القائمة"
              className="grid size-10 place-items-center rounded-full bg-[#F5F5F7] text-[#1D1D1F] transition-opacity active:opacity-60"
            >
              <X aria-hidden="true" className="size-4" strokeWidth={2} />
            </button>
          </div>
          <PreviewNavList basePath={basePath} pathname={pathname} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </PreviewDrawerContext.Provider>
  )
}

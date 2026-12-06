"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Menu, X } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { ADMIN_NAV_GROUPS, ADMIN_QUICK_LINKS } from "@/app/admin/nav-items"
import { APPLE_FONT } from "./types"
import { useAdminVariation } from "./variations"

const PreviewDrawerContext = createContext<{
  open: boolean
  openDrawer: (trigger: HTMLButtonElement) => void
} | null>(null)

export function PreviewAdminMenuButton() {
  const drawer = useContext(PreviewDrawerContext)
  const { theme } = useAdminVariation()
  if (!drawer) return null
  return (
    <button
      type="button"
      onClick={(event) => drawer.openDrawer(event.currentTarget)}
      aria-label="فتح القائمة"
      aria-expanded={drawer.open}
      aria-haspopup="dialog"
      className="hidden size-10 flex-none items-center justify-center rounded-full transition-opacity active:opacity-60 sm:flex xl:hidden"
      style={{
        background: theme.surface,
        color: theme.ink,
        boxShadow: theme.cardShadow,
      }}
    >
      <Menu aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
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
  const { theme } = useAdminVariation()
  return (
    <div className="min-w-0">
      <p
        className="text-[19px] font-bold leading-tight tracking-tight"
        style={{ color: theme.ink, fontFamily: theme.headingFont }}
      >
        أمل سناك
      </p>
      <p className="mt-0.5 text-[11px] font-medium" style={{ color: theme.muted }}>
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
  const { theme } = useAdminVariation()
  return (
    <>
      <nav aria-label="أقسام الإدارة" className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {ADMIN_NAV_GROUPS.map(({ label, items }) => (
          <section key={label} aria-label={label}>
            <h2
              className="mb-2 px-3 text-[11px] font-semibold tracking-wide"
              style={{ color: theme.mutedLight }}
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
                      background: current ? theme.surfaceSoft : "transparent",
                      color: current ? theme.ink : theme.muted,
                      fontWeight: current ? 600 : 500,
                    }}
                  >
                    <item.icon
                      aria-hidden="true"
                      className="size-[18px] shrink-0"
                      strokeWidth={current ? 2.1 : 1.7}
                      style={{ color: current ? theme.accent : theme.muted }}
                    />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="border-t px-3 py-3" style={{ borderColor: theme.line }}>
        <Link
          href="/"
          prefetch={false}
          onClick={onNavigate}
          className="flex min-h-[44px] items-center gap-2.5 rounded-[12px] px-3 text-[14px] font-medium transition-opacity hover:opacity-80"
          style={{ color: theme.muted }}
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
  const { theme } = useAdminVariation()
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
        className="min-h-dvh transition-colors duration-200 xl:grid xl:grid-cols-[15rem_minmax(0,1fr)]"
        style={{
          background: theme.canvas,
          color: theme.ink,
          fontFamily: APPLE_FONT,
        }}
      >
        {/* Desktop Sidebar */}
        <aside
          className="sticky top-0 hidden h-dvh flex-col border-e xl:flex"
          style={{
            background: theme.surface,
            borderColor: theme.line,
          }}
        >
          <div className="border-b px-5 py-5" style={{ borderColor: theme.line }}>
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
            background: theme.tabBarBg,
            borderColor: theme.line,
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
                    color: current ? theme.ink : theme.mutedLight,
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
              style={{ color: theme.mutedLight }}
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
          className="flex w-[min(85vw,19.5rem)] flex-col gap-0 p-0 pb-[env(safe-area-inset-bottom)] sm:max-w-xs [&>button:last-child]:hidden"
          style={{
            background: theme.surface,
            color: theme.ink,
            borderColor: theme.line,
            fontFamily: APPLE_FONT,
          }}
          dir="rtl"
        >
          <div className="flex items-center justify-between border-b px-5 py-4" style={{ borderColor: theme.line }}>
            <SheetTitle className="sr-only">لوحة التحكم</SheetTitle>
            <BrandWordmark />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق القائمة"
              className="grid size-9 place-items-center rounded-full transition-opacity active:opacity-60"
              style={{ background: theme.surfaceSoft, color: theme.ink }}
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

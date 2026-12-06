"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, Menu, Sparkles, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { ADMIN_NAV_GROUPS, ADMIN_QUICK_LINKS } from "@/app/admin/nav-items"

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
      className="hidden size-10 flex-none items-center justify-center rounded-xl border border-admin-border bg-white text-admin-ink transition-colors hover:bg-admin-bg active:scale-95 sm:flex xl:hidden"
    >
      <Menu aria-hidden="true" className="size-[18px]" />
    </button>
  )
}

function navHref(href: string, basePath: string) {
  return basePath + href.slice("/admin".length)
}

function isCurrent(pathname: string, href: string, basePath: string) {
  return pathname === href || (href !== basePath && pathname.startsWith(href + "/"))
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amal-pink-light text-primary ring-1 ring-primary/15"
      >
        <Sparkles className="size-4" />
      </span>
      <div className="min-w-0">
        <p className={cn("font-serif-text font-extrabold leading-tight text-admin-ink", compact ? "text-base" : "text-lg")}>
          أمل سناك
        </p>
        <p className="text-[11px] font-medium text-admin-muted">لوحة الإدارة</p>
      </div>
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
      <nav aria-label="أقسام الإدارة" className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {ADMIN_NAV_GROUPS.map(({ label, items }) => (
          <section key={label} aria-label={label}>
            <h2 className="mb-1.5 px-3 text-[11px] font-bold text-admin-muted-2">{label}</h2>
            <div className="space-y-1">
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
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
                      current
                        ? "bg-admin-ink text-white shadow-sm"
                        : "text-admin-ink/85 hover:bg-admin-bg",
                    )}
                  >
                    <item.icon
                      aria-hidden="true"
                      className={cn("size-4 shrink-0", current ? "text-amal-pink" : "text-admin-muted")}
                    />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="border-t border-admin-border-soft px-3 py-3">
        <Link
          href="/"
          prefetch={false}
          onClick={onNavigate}
          className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-sm font-semibold text-admin-muted transition-colors hover:bg-admin-bg hover:text-admin-ink"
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
        className="min-h-dvh bg-admin-bg font-sans text-admin-ink xl:grid xl:grid-cols-[15rem_minmax(0,1fr)]"
      >
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-dvh flex-col border-e border-admin-border bg-white xl:flex">
          <div className="border-b border-admin-border-soft px-4 py-4">
            <BrandMark />
          </div>
          <PreviewNavList basePath={basePath} pathname={pathname} />
        </aside>

        {/* Main Viewport */}
        <div className="min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:pb-0">
          {children}
        </div>

        {/* Mobile Bottom Navigation Bar — iPhone thumb-optimized */}
        <nav
          aria-label="التنقل السريع"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-admin-border bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(17,24,39,0.05)] backdrop-blur-md sm:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
            {ADMIN_QUICK_LINKS.map((item) => {
              const href = navHref(item.href, basePath)
              const current = isCurrent(pathname, href, basePath)
              return (
                <Link
                  key={item.href}
                  href={href}
                  prefetch={false}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[11px] font-bold transition-all active:scale-95",
                    current
                      ? "bg-amal-pink-light/70 text-primary"
                      : "text-admin-muted hover:text-admin-ink",
                  )}
                >
                  {current ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-0.5 h-1 w-6 rounded-full bg-primary"
                    />
                  ) : null}
                  <item.icon aria-hidden="true" className="size-[19px]" strokeWidth={current ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                </Link>
              )
            })}
            <button
              type="button"
              aria-expanded={open}
              aria-haspopup="dialog"
              onClick={(event) => openDrawer(event.currentTarget)}
              className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[11px] font-bold text-admin-muted transition-all hover:text-admin-ink active:scale-95"
            >
              <Menu aria-hidden="true" className="size-[19px]" strokeWidth={1.9} />
              <span>المزيد</span>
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
          className="flex w-[min(86vw,20rem)] flex-col gap-0 border-admin-border bg-white p-0 pb-[env(safe-area-inset-bottom)] text-admin-ink sm:max-w-xs [&>button:last-child]:hidden"
          dir="rtl"
        >
          <div className="flex items-center justify-between border-b border-admin-border-soft px-4 py-4">
            <SheetTitle className="sr-only">لوحة التحكم</SheetTitle>
            <BrandMark compact />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق القائمة"
              className="grid size-10 place-items-center rounded-full bg-admin-bg text-admin-ink transition-colors hover:bg-admin-header active:scale-95"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <PreviewNavList basePath={basePath} pathname={pathname} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </PreviewDrawerContext.Provider>
  )
}

"use client"

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ArrowRight, LogOut, Menu } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ADMIN_NAV_GROUPS, ADMIN_QUICK_LINKS } from "./nav-items"

const AdminDrawerContext = createContext<{
  open: boolean
  openDrawer: (trigger: HTMLButtonElement) => void
} | null>(null)

export function AdminMenuButton() {
  const drawer = useContext(AdminDrawerContext)
  if (!drawer) throw new Error("AdminMenuButton must be used within AdminShell")
  return (
    <button
      type="button"
      onClick={(event) => drawer.openDrawer(event.currentTarget)}
      aria-label="القائمة"
      aria-expanded={drawer.open}
      aria-haspopup="dialog"
      className="hidden size-11 flex-none items-center justify-center rounded-lg border border-admin-border bg-white text-admin-ink hover:bg-admin-bg sm:flex xl:hidden"
    >
      <Menu aria-hidden="true" className="size-5" />
    </button>
  )
}

type AdminNavigationProps = {
  basePath: string
  pathname: string
  onNavigate?: () => void
  onLogout?: () => void
}

function navHref(href: string, basePath: string) {
  return basePath + href.slice("/admin".length)
}

function isCurrent(pathname: string, href: string, basePath: string) {
  return pathname === href || (href !== basePath && pathname.startsWith(href + "/"))
}

function AdminNavigation({ basePath, pathname, onNavigate, onLogout }: AdminNavigationProps) {
  return (
    <>
      <nav aria-label="أقسام الإدارة" className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4">
        {ADMIN_NAV_GROUPS.map(({ label, items }) => (
          <section key={label} aria-label={label}>
            <h2 className="mb-1 px-3 text-xs font-bold text-admin-muted">{label}</h2>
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
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-semibold",
                      current ? "bg-admin-ink text-white" : "text-admin-ink hover:bg-admin-bg",
                    )}
                  >
                    <item.icon aria-hidden="true" className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </section>
        ))}
      </nav>

      {onLogout ? (
        <div className="border-t border-admin-border px-3 py-2">
          <Link href="/" prefetch={false} onClick={onNavigate} className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-semibold hover:bg-admin-bg">
            <ArrowRight aria-hidden="true" className="size-4" />
            عرض المتجر
          </Link>
          <button type="button" onClick={onLogout} className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-semibold text-admin-urgent hover:bg-red-50">
            <LogOut aria-hidden="true" className="size-4" />
            تسجيل الخروج
          </button>
        </div>
      ) : null}
    </>
  )
}

export function AdminNavigationFrame({ children, basePath = "/admin", onLogout }: {
  children: ReactNode
  basePath?: string
  onLogout?: () => void
}) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1280px)")
    const closeOnDesktop = () => { if (query.matches) setOpen(false) }
    query.addEventListener("change", closeOnDesktop)
    return () => query.removeEventListener("change", closeOnDesktop)
  }, [])

  function openDrawer(trigger: HTMLButtonElement) {
    opener.current = trigger
    setOpen(true)
  }

  return (
    <AdminDrawerContext.Provider value={{ open, openDrawer }}>
      <div dir="rtl" className="min-h-dvh bg-admin-bg font-sans text-admin-ink xl:grid xl:grid-cols-[14rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col border-e border-admin-border bg-white xl:flex">
          <div className="border-b border-admin-border px-5 py-5">
            <p className="font-serif-text text-lg font-extrabold">أمل سناكس</p>
            <p className="mt-1 text-xs font-semibold text-admin-muted">لوحة التحكم</p>
          </div>
          <AdminNavigation basePath={basePath} pathname={pathname} onLogout={onLogout} />
        </aside>
        <div className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pb-0">
          {children}
        </div>
        <nav
          aria-label="التنقل السريع"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 gap-1 border-t border-admin-border bg-white px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:hidden"
        >
          {ADMIN_QUICK_LINKS.map((item) => {
            const href = navHref(item.href, basePath)
            const current = isCurrent(pathname, href, basePath)
            return (
              <Link
                key={item.href}
                href={href}
                prefetch={false}
                aria-current={current ? "page" : undefined}
                className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-xs font-bold", current ? "bg-admin-ink text-white" : "text-admin-muted")}
              >
                <item.icon aria-hidden="true" className="size-[18px]" />
                {item.label}
              </Link>
            )
          })}
          <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={(event) => openDrawer(event.currentTarget)} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-xs font-bold text-admin-muted">
            <Menu aria-hidden="true" className="size-[18px]" />
            المزيد
          </button>
        </nav>
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            if (!opener.current?.isConnected) return
            event.preventDefault()
            opener.current.focus()
          }}
          className="flex w-[min(88vw,20rem)] flex-col gap-0 border-admin-border bg-white p-0 pb-[env(safe-area-inset-bottom)] text-admin-ink sm:max-w-xs"
          dir="rtl"
        >
          <SheetHeader className="border-b border-admin-border px-5 py-4 pr-12 text-start">
            <SheetTitle className="text-base font-bold text-admin-ink">لوحة التحكم</SheetTitle>
          </SheetHeader>
          <AdminNavigation basePath={basePath} pathname={pathname} onNavigate={() => setOpen(false)} onLogout={onLogout} />
        </SheetContent>
      </Sheet>
    </AdminDrawerContext.Provider>
  )
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()

  if (pathname === "/admin/login") return <>{children}</>

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/admin/login")
  }

  return <AdminNavigationFrame onLogout={() => void handleLogout()}>{children}</AdminNavigationFrame>
}

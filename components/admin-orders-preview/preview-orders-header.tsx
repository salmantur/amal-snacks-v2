"use client"

import { useRef, useState, type ReactNode } from "react"
import {
  AlertTriangle,
  FlaskConical,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { ORDER_STATUS_FLOW, ORDER_STATUS_META } from "./types"

export type StatusFilter = "all" | Order["status"]

interface PreviewOrdersHeaderProps {
  tabs: { key: string; label: string }[]
  day: string
  onSelectDay: (day: string) => void
  count?: number
  statusFilter: StatusFilter
  onSelectStatusFilter: (status: StatusFilter) => void
  statusCounts: Record<StatusFilter, number>
  searchQuery: string
  onSearchChange: (value: string) => void
  refreshing: boolean
  updatedAt: Date | null
  loadError: string | null
  onRefresh: () => void
  onSimulateNewOrder: () => void
  onSimulateFailure: () => void
  simulatedOrdersAdded: number
  menu?: ReactNode
}

const syncTime = new Intl.DateTimeFormat("ar-SA", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Riyadh",
})

export function PreviewOrdersHeader({
  tabs,
  day,
  onSelectDay,
  count,
  statusFilter,
  onSelectStatusFilter,
  statusCounts,
  searchQuery,
  onSearchChange,
  refreshing,
  updatedAt,
  loadError,
  onRefresh,
  onSimulateNewOrder,
  onSimulateFailure,
  simulatedOrdersAdded,
  menu,
}: PreviewOrdersHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [demoToolsOpen, setDemoToolsOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  const toggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false)
      onSearchChange("")
    } else {
      setSearchOpen(true)
      window.setTimeout(() => searchInputRef.current?.focus(), 40)
    }
  }

  return (
    <header className="sticky top-0 z-20 border-b border-admin-border bg-white/95 backdrop-blur-md">
      <div
        className="mx-auto max-w-[1280px] px-4 sm:px-8"
        style={{ paddingTop: "max(0.5rem, env(safe-area-inset-top))" }}
      >
        {/* Top Brand + Title + Compact Utility Actions */}
        <div className="flex min-h-12 items-center justify-between gap-2 pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {menu}
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amal-pink-light text-primary ring-1 ring-primary/15 xl:hidden"
            >
              <Sparkles className="size-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif-text text-[22px] font-extrabold leading-none tracking-tight text-admin-ink">
                  الطلبات
                </h1>
                {count !== undefined ? (
                  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-admin-bg px-2 font-admin-mono text-xs font-bold tabular-nums text-admin-ink ring-1 ring-admin-border">
                    {count}
                  </span>
                ) : null}
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-admin-muted">
                <span>أمل سناك</span>
                {updatedAt ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 rounded-full",
                          loadError ? "bg-amber-500" : "bg-emerald-500",
                        )}
                      />
                      <time dateTime={updatedAt.toISOString()}>{syncTime.format(updatedAt)}</time>
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleSearch}
              aria-label={searchOpen ? "إغلاق البحث" : "بحث في الطلبات"}
              aria-expanded={searchOpen}
              className={cn(
                "grid size-10 place-items-center rounded-xl border text-admin-ink transition-all active:scale-95",
                searchOpen || searchQuery
                  ? "border-admin-ink bg-admin-ink text-white"
                  : "border-admin-border bg-white hover:bg-admin-bg",
              )}
            >
              {searchOpen ? <X aria-hidden="true" className="size-4" /> : <Search aria-hidden="true" className="size-4" />}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="تحديث الطلبات"
              className={cn(
                "grid size-10 place-items-center rounded-xl border transition-all active:scale-95 disabled:opacity-60",
                loadError
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-admin-border bg-white text-admin-ink hover:bg-admin-bg",
              )}
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-4", refreshing && "motion-safe:animate-spin")}
              />
            </button>

            <button
              type="button"
              onClick={() => setDemoToolsOpen((prev) => !prev)}
              aria-expanded={demoToolsOpen}
              aria-label="أدوات المعاينة التجريبية"
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition-all active:scale-95",
                demoToolsOpen
                  ? "border-primary/30 bg-amal-pink-light text-primary"
                  : "border-admin-border bg-admin-bg/80 text-admin-ink hover:bg-admin-header",
              )}
            >
              <FlaskConical aria-hidden="true" className="size-3.5" />
              <span>معاينة</span>
            </button>
          </div>
        </div>

        {/* Collapsible Search Input */}
        {searchOpen ? (
          <div className="pb-2.5">
            <div className="relative flex items-center">
              <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 size-4 text-admin-muted" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ابحث برقم الطلب، اسم العميل، أو الصنف…"
                className="h-11 w-full rounded-xl border border-admin-border bg-admin-bg pe-10 ps-10 text-sm font-medium text-admin-ink placeholder:text-admin-muted focus:border-admin-ink focus:bg-white focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="مسح البحث"
                  className="absolute end-1.5 grid size-8 place-items-center rounded-lg text-admin-muted hover:text-admin-ink"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Collapsible Preview/Demo Controls Drawer */}
        {demoToolsOpen ? (
          <div className="mb-2.5 rounded-2xl border border-primary/20 bg-amal-pink-light/45 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-admin-ink">
                أدوات المعاينة · طلبات تجريبية (لا تؤثر على الطلبات الفعلية أو الطابعة)
              </p>
              <button
                type="button"
                onClick={() => setDemoToolsOpen(false)}
                aria-label="إغلاق أدوات المعاينة"
                className="grid size-7 place-items-center rounded-lg text-admin-muted hover:bg-white/70 hover:text-admin-ink"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={onSimulateNewOrder}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-admin-ink px-3 text-xs font-bold text-white transition-all hover:opacity-90 active:scale-[0.98]"
              >
                <Plus aria-hidden="true" className="size-3.5" />
                <span>
                  محاكاة طلب جديد{simulatedOrdersAdded > 0 ? ` (${simulatedOrdersAdded})` : ""}
                </span>
              </button>
              <button
                type="button"
                onClick={onSimulateFailure}
                disabled={refreshing}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-admin-border bg-white px-3 text-xs font-bold text-admin-ink transition-all hover:bg-admin-bg active:scale-[0.98] disabled:opacity-60"
              >
                <WifiOff aria-hidden="true" className="size-3.5 text-amber-700" />
                <span>محاكاة انقطاع الاتصال</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Day Selector Strip */}
        <nav
          aria-label="أيام الطلبات"
          className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const active = day === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDay(tab.key)}
                className={cn(
                  "min-h-10 shrink-0 snap-start rounded-full px-3.5 text-[13px] font-bold transition-all active:scale-95",
                  active
                    ? "bg-admin-ink text-white shadow-sm"
                    : "bg-admin-bg text-admin-ink/80 hover:bg-admin-header",
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Status Quick-Filter Strip */}
        <div
          role="tablist"
          aria-label="تصفية حسب الحالة"
          className="-mx-4 flex gap-1.5 overflow-x-auto border-t border-admin-border-soft px-4 py-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <StatusFilterPill
            active={statusFilter === "all"}
            label="الكل"
            count={statusCounts.all}
            onClick={() => onSelectStatusFilter("all")}
          />
          {ORDER_STATUS_FLOW.map((status) => {
            const meta = ORDER_STATUS_META[status]
            const countForStatus = statusCounts[status]
            return (
              <StatusFilterPill
                key={status}
                active={statusFilter === status}
                label={meta.label}
                count={countForStatus}
                dotClass={meta.dotClass}
                pulse={status === "pending" && countForStatus > 0}
                onClick={() => onSelectStatusFilter(status)}
              />
            )
          })}
        </div>
      </div>

      {/* Connection Error Banner (only visible on interrupted refresh, keeps orders below intact) */}
      {loadError ? (
        <div
          role="status"
          className="border-t border-amber-200 bg-amber-50 px-4 py-2.5 text-amber-950 sm:px-8"
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-xs font-semibold">
              <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-amber-600" />
              <p className="leading-snug">
                {updatedAt ? "تعذّر التحديث — تظهر آخر الطلبات المحمّلة." : loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-9 shrink-0 rounded-lg bg-amber-900 px-3 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {refreshing ? "جاري…" : "إعادة المحاولة"}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}

function StatusFilterPill({
  active,
  label,
  count,
  dotClass,
  pulse,
  onClick,
}: {
  active: boolean
  label: string
  count: number
  dotClass?: string
  pulse?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition-all active:scale-95",
        active
          ? "border-primary/35 bg-amal-pink-light text-primary"
          : "border-admin-border-soft bg-white text-admin-muted hover:border-admin-border hover:text-admin-ink",
      )}
    >
      {dotClass ? (
        <span className="relative flex size-2 items-center justify-center">
          {pulse ? (
            <span
              aria-hidden="true"
              className={cn("absolute inline-flex size-full rounded-full opacity-75 motion-safe:animate-ping", dotClass)}
            />
          ) : null}
          <span aria-hidden="true" className={cn("relative inline-flex size-2 rounded-full", dotClass)} />
        </span>
      ) : null}
      <span>{label}</span>
      <span
        className={cn(
          "inline-flex min-w-[18px] items-center justify-center rounded-full px-1 font-admin-mono text-[11px] font-bold tabular-nums",
          active ? "bg-primary text-white" : "bg-admin-bg text-admin-ink/70",
        )}
      >
        {count}
      </span>
    </button>
  )
}

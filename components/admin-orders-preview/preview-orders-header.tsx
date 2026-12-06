"use client"

import { useRef, useState, type ReactNode } from "react"
import { AlertTriangle, Plus, RefreshCw, Search, WifiOff, X } from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import { getThemedStatusColors, ORDER_STATUS_FLOW, ORDER_STATUS_META } from "./types"
import { AdminVariationSwitcher, useAdminVariation } from "./variations"

export type StatusFilter = "all" | Order["status"]

interface PreviewOrdersHeaderProps {
  tabs: { key: string; label: string }[]
  day: string
  onSelectDay: (day: string) => void
  count?: number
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
  const { theme } = useAdminVariation()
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
    <header
      className="sticky top-0 z-20 border-b backdrop-blur-xl transition-colors duration-200"
      style={{
        background: theme.headerBg,
        borderColor: theme.line,
        paddingTop: "env(safe-area-inset-top)",
      }}
    >
      {/* Slim Interactive Design Variation Switcher */}
      <AdminVariationSwitcher />

      <div className="mx-auto max-w-[1160px] px-4 pt-2.5 sm:px-8">
        {/* Minimal iOS Large-Title Bar */}
        <div className="flex items-center justify-between gap-3 pb-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {menu}
            <div className="flex items-baseline gap-2">
              <h1
                className="text-[28px] font-bold leading-none tracking-tight"
                style={{ color: theme.ink, fontFamily: theme.headingFont }}
              >
                الطلبات
              </h1>
              {count !== undefined ? (
                <span
                  className="font-admin-mono text-[14px] font-medium tabular-nums"
                  style={{ color: theme.mutedLight }}
                >
                  {count}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={toggleSearch}
              aria-label={searchOpen ? "إغلاق البحث" : "بحث في الطلبات"}
              aria-expanded={searchOpen}
              className="grid size-10 place-items-center rounded-full transition-colors active:opacity-50"
              style={{
                background:
                  searchOpen || searchQuery
                    ? theme.isDark
                      ? "#F5F5F7"
                      : theme.ink
                    : "transparent",
                color:
                  searchOpen || searchQuery
                    ? theme.isDark
                      ? "#000000"
                      : "#FFFFFF"
                    : theme.ink,
              }}
            >
              {searchOpen ? (
                <X aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
              ) : (
                <Search aria-hidden="true" className="size-[18px]" strokeWidth={1.8} />
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="تحديث الطلبات"
              className="grid size-10 place-items-center rounded-full transition-colors active:opacity-50 disabled:opacity-40"
              style={{
                color: loadError ? theme.orange : theme.ink,
              }}
            >
              <RefreshCw
                aria-hidden="true"
                strokeWidth={1.8}
                className={cn("size-[17px]", refreshing && "motion-safe:animate-spin")}
              />
            </button>

            <button
              type="button"
              onClick={() => setDemoToolsOpen((prev) => !prev)}
              aria-expanded={demoToolsOpen}
              aria-label="أدوات المعاينة التجريبية"
              className="inline-flex h-10 items-center rounded-full px-2.5 text-[13px] font-medium transition-opacity active:opacity-50"
              style={{
                color: demoToolsOpen ? theme.accent : theme.muted,
              }}
            >
              معاينة
            </button>
          </div>
        </div>

        {/* Collapsible Minimal iOS Search Input (16px text-base prevents Safari zoom) */}
        {searchOpen ? (
          <div className="pb-2.5">
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3.5 size-4"
                style={{ color: theme.mutedLight }}
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="بحث برقم الطلب أو الاسم…"
                className="h-10 w-full rounded-[12px] pe-9 ps-10 text-base font-normal focus:outline-none"
                style={{
                  background: theme.surface,
                  color: theme.ink,
                }}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="مسح البحث"
                  className="absolute end-1 grid size-8 place-items-center rounded-full"
                  style={{ color: theme.mutedLight }}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Collapsible Demo Panel */}
        {demoToolsOpen ? (
          <div
            className="mb-3 rounded-[16px] p-3.5"
            style={{
              background: theme.surface,
              border: `1px solid ${theme.cardBorder}`,
              boxShadow: theme.cardShadow,
            }}
          >
            <div
              className="mb-2.5 flex items-center justify-between gap-2 text-[12px]"
              style={{ color: theme.muted }}
            >
              <span>
                {theme.subtitle} · أمل سناك
                {updatedAt ? ` · ${syncTime.format(updatedAt)}` : ""}
              </span>
              <button
                type="button"
                onClick={() => setDemoToolsOpen(false)}
                aria-label="إغلاق أدوات المعاينة"
                className="grid size-7 place-items-center rounded-full"
                style={{ color: theme.mutedLight }}
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={onSimulateNewOrder}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-semibold transition-opacity active:opacity-80"
                style={{
                  background: theme.isDark ? "#F5F5F7" : theme.ink,
                  color: theme.isDark ? "#000000" : "#FFFFFF",
                }}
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
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] px-3.5 text-[13px] font-medium transition-opacity active:opacity-70 disabled:opacity-50"
                style={{ background: theme.surfaceSoft, color: theme.ink }}
              >
                <WifiOff aria-hidden="true" className="size-3.5" style={{ color: theme.orange }} />
                <span>محاكاة انقطاع الاتصال</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Minimal Single-Row Day Strip */}
        <nav
          aria-label="أيام الطلبات"
          className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const active = day === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDay(tab.key)}
                className="min-h-[34px] shrink-0 snap-start rounded-full px-3.5 text-[13px] transition-colors active:opacity-70"
                style={{
                  background: active
                    ? theme.id === "warm"
                      ? theme.accent
                      : theme.isDark
                        ? "#F5F5F7"
                        : theme.ink
                    : "transparent",
                  color: active
                    ? theme.isDark
                      ? "#000000"
                      : "#FFFFFF"
                    : theme.muted,
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Connection Error Banner (only when refresh fails — keeps orders visible) */}
      {loadError ? (
        <div
          role="status"
          className="border-t px-4 py-2.5 sm:px-8"
          style={{
            background: theme.orangeSoft,
            borderColor: theme.line,
            color: theme.ink,
          }}
        >
          <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
              <AlertTriangle aria-hidden="true" className="size-4 shrink-0" style={{ color: theme.orange }} />
              <p className="leading-snug">
                {updatedAt ? "تعذّر التحديث — تظهر آخر الطلبات المحمّلة." : loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-[34px] shrink-0 rounded-full px-3 text-[12px] font-semibold text-white disabled:opacity-50"
              style={{ background: theme.orange }}
            >
              {refreshing ? "جاري…" : "إعادة المحاولة"}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}

export function PreviewStatusFilterBar({
  statusFilter,
  onSelectStatusFilter,
  statusCounts,
}: {
  statusFilter: StatusFilter
  onSelectStatusFilter: (status: StatusFilter) => void
  statusCounts: Record<StatusFilter, number>
}) {
  const { theme } = useAdminVariation()

  return (
    <div
      role="tablist"
      aria-label="تصفية حسب الحالة"
      className="-mx-4 mb-3 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <MinimalStatusTab
        active={statusFilter === "all"}
        label="الكل"
        count={statusCounts.all}
        activeColor={theme.ink}
        mutedColor={theme.mutedLight}
        underlineColor={theme.id === "warm" ? theme.accent : theme.ink}
        onClick={() => onSelectStatusFilter("all")}
      />
      {ORDER_STATUS_FLOW.map((status) => {
        const meta = ORDER_STATUS_META[status]
        const colors = getThemedStatusColors(status, theme)
        return (
          <MinimalStatusTab
            key={status}
            active={statusFilter === status}
            label={meta.shortLabel}
            ariaLabel={meta.label}
            count={statusCounts[status]}
            dotColor={colors.dotColor}
            activeColor={theme.ink}
            mutedColor={theme.mutedLight}
            underlineColor={theme.id === "warm" ? theme.accent : theme.ink}
            onClick={() => onSelectStatusFilter(status)}
          />
        )
      })}
    </div>
  )
}

function MinimalStatusTab({
  active,
  label,
  ariaLabel,
  count,
  dotColor,
  activeColor,
  mutedColor,
  underlineColor,
  onClick,
}: {
  active: boolean
  label: string
  ariaLabel?: string
  count: number
  dotColor?: string
  activeColor: string
  mutedColor: string
  underlineColor: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      aria-label={ariaLabel ? `${ariaLabel} ${count}` : undefined}
      onClick={onClick}
      className="flex min-h-[36px] shrink-0 items-center gap-1.5 border-b-2 pb-1.5 text-[13px] transition-colors"
      style={{
        color: active ? activeColor : mutedColor,
        fontWeight: active ? 600 : 400,
        borderColor: active ? underlineColor : "transparent",
      }}
    >
      {dotColor ? (
        <span
          aria-hidden="true"
          className="size-[6px] rounded-full"
          style={{ background: dotColor, opacity: active || count > 0 ? 1 : 0.4 }}
        />
      ) : null}
      <span>{label}</span>
      <span className="font-admin-mono text-[11.5px] tabular-nums opacity-70">{count}</span>
    </button>
  )
}

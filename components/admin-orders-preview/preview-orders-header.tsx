"use client"

import { useRef, useState, type ReactNode } from "react"
import {
  AlertTriangle,
  FlaskConical,
  Plus,
  RefreshCw,
  Search,
  WifiOff,
  X,
} from "lucide-react"
import type { Order } from "@/lib/data"
import { cn } from "@/lib/utils"
import {
  APPLE_HEADING_FONT,
  APPLE_TOKENS,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_META,
} from "./types"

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
    <header
      className="sticky top-0 z-20 border-b backdrop-blur-xl"
      style={{
        background: APPLE_TOKENS.headerBg,
        borderColor: APPLE_TOKENS.line,
      }}
    >
      <div
        className="mx-auto max-w-[1280px] px-4 sm:px-8"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        {/* Top Row — Calm Apple Title + Circular Frosted Actions */}
        <div className="flex items-center justify-between gap-3 pb-3">
          <div className="flex min-w-0 items-center gap-3">
            {menu}
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h1
                  className="text-[26px] font-bold leading-none tracking-tight"
                  style={{ color: APPLE_TOKENS.ink, fontFamily: APPLE_HEADING_FONT }}
                >
                  الطلبات
                </h1>
                {count !== undefined ? (
                  <span
                    className="font-admin-mono text-[13px] font-medium tabular-nums"
                    style={{ color: APPLE_TOKENS.muted }}
                  >
                    {count}
                  </span>
                ) : null}
              </div>
              <p
                className="mt-1 flex items-center gap-1.5 text-[12px] font-normal"
                style={{ color: APPLE_TOKENS.muted }}
              >
                <span>أمل سناك</span>
                {updatedAt ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="size-1.5 rounded-full"
                        style={{ background: loadError ? APPLE_TOKENS.orange : APPLE_TOKENS.green }}
                      />
                      <time dateTime={updatedAt.toISOString()}>{syncTime.format(updatedAt)}</time>
                    </span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleSearch}
              aria-label={searchOpen ? "إغلاق البحث" : "بحث في الطلبات"}
              aria-expanded={searchOpen}
              className="grid size-11 place-items-center rounded-full transition-all active:scale-95"
              style={{
                background: searchOpen || searchQuery ? APPLE_TOKENS.ink : APPLE_TOKENS.surface,
                color: searchOpen || searchQuery ? "#FFFFFF" : APPLE_TOKENS.ink,
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
              }}
            >
              {searchOpen ? (
                <X aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />
              ) : (
                <Search aria-hidden="true" className="size-[18px]" strokeWidth={1.9} />
              )}
            </button>

            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="تحديث الطلبات"
              className="grid size-11 place-items-center rounded-full transition-all active:scale-95 disabled:opacity-60"
              style={{
                background: loadError ? APPLE_TOKENS.orangeSoft : APPLE_TOKENS.surface,
                color: loadError ? APPLE_TOKENS.orange : APPLE_TOKENS.ink,
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
              }}
            >
              <RefreshCw
                aria-hidden="true"
                strokeWidth={1.9}
                className={cn("size-[17px]", refreshing && "motion-safe:animate-spin")}
              />
            </button>

            <button
              type="button"
              onClick={() => setDemoToolsOpen((prev) => !prev)}
              aria-expanded={demoToolsOpen}
              aria-label="أدوات المعاينة التجريبية"
              className="inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-all active:scale-95"
              style={{
                background: demoToolsOpen ? APPLE_TOKENS.berrySoft : APPLE_TOKENS.surface,
                color: demoToolsOpen ? APPLE_TOKENS.berry : APPLE_TOKENS.ink,
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
              }}
            >
              <FlaskConical aria-hidden="true" className="size-3.5" strokeWidth={2} />
              <span>معاينة</span>
            </button>
          </div>
        </div>

        {/* Collapsible iOS Search Field (16px text-base prevents Safari zoom) */}
        {searchOpen ? (
          <div className="pb-3">
            <div className="relative flex items-center">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3.5 size-4"
                style={{ color: APPLE_TOKENS.muted }}
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="ابحث برقم الطلب، الاسم، أو الصنف…"
                className="h-11 w-full rounded-[12px] bg-white pe-10 ps-10 text-base font-normal text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:ring-2 focus:ring-[#1D1D1F]/15"
                style={{ boxShadow: "0 1px 4px rgba(0,0,0,0.04)" }}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="مسح البحث"
                  className="absolute end-1.5 grid size-8 place-items-center rounded-full text-[#6E6E73] hover:text-[#1D1D1F]"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Collapsible Preview Demo Sheet Card */}
        {demoToolsOpen ? (
          <div
            className="mb-3 rounded-[18px] bg-white p-4"
            style={{ boxShadow: APPLE_TOKENS.cardShadow }}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium" style={{ color: APPLE_TOKENS.muted }}>
                طلبات تجريبية للمعاينة فقط — لا تؤثر على الطلبات الفعلية
              </p>
              <button
                type="button"
                onClick={() => setDemoToolsOpen(false)}
                aria-label="إغلاق أدوات المعاينة"
                className="grid size-8 place-items-center rounded-full bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              <button
                type="button"
                onClick={onSimulateNewOrder}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 active:scale-[0.98]"
                style={{ background: APPLE_TOKENS.ink }}
              >
                <Plus aria-hidden="true" className="size-4" />
                <span>
                  محاكاة طلب جديد{simulatedOrdersAdded > 0 ? ` (${simulatedOrdersAdded})` : ""}
                </span>
              </button>
              <button
                type="button"
                onClick={onSimulateFailure}
                disabled={refreshing}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] px-4 text-[13px] font-semibold transition-opacity hover:opacity-85 active:scale-[0.98] disabled:opacity-60"
                style={{
                  background: APPLE_TOKENS.surfaceSoft,
                  color: APPLE_TOKENS.ink,
                }}
              >
                <WifiOff aria-hidden="true" className="size-4" style={{ color: APPLE_TOKENS.orange }} />
                <span>محاكاة انقطاع الاتصال</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* Apple-Clean Capsule Day Tabs */}
        <nav
          aria-label="أيام الطلبات"
          className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-3 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab) => {
            const active = day === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDay(tab.key)}
                className="min-h-[38px] shrink-0 snap-start rounded-full px-4 text-[13px] transition-all active:scale-95"
                style={{
                  background: active ? APPLE_TOKENS.ink : APPLE_TOKENS.surface,
                  color: active ? "#FFFFFF" : APPLE_TOKENS.muted,
                  fontWeight: active ? 600 : 500,
                  boxShadow: active ? "none" : "0 1px 3px rgba(0,0,0,0.04)",
                }}
              >
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Borderless Apple Underline Status Tabs (zero competing pills) */}
        <div
          role="tablist"
          aria-label="تصفية حسب الحالة"
          className="-mx-4 flex gap-5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <AppleUnderlineTab
            active={statusFilter === "all"}
            label="الكل"
            count={statusCounts.all}
            onClick={() => onSelectStatusFilter("all")}
          />
          {ORDER_STATUS_FLOW.map((status) => {
            const meta = ORDER_STATUS_META[status]
            return (
              <AppleUnderlineTab
                key={status}
                active={statusFilter === status}
                label={meta.label}
                count={statusCounts[status]}
                dotColor={meta.dotColor}
                accentUnderline={status === "pending" ? APPLE_TOKENS.berry : APPLE_TOKENS.ink}
                onClick={() => onSelectStatusFilter(status)}
              />
            )
          })}
        </div>
      </div>

      {/* Calm Connection Error Banner — preserves orders below */}
      {loadError ? (
        <div
          role="status"
          className="border-t px-4 py-2.5 sm:px-8"
          style={{
            background: APPLE_TOKENS.orangeSoft,
            borderColor: "#F3D5C1",
            color: APPLE_TOKENS.ink,
          }}
        >
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-[13px] font-medium">
              <AlertTriangle
                aria-hidden="true"
                className="size-4 shrink-0"
                style={{ color: APPLE_TOKENS.orange }}
              />
              <p className="leading-snug">
                {updatedAt ? "تعذّر التحديث — تظهر آخر الطلبات المحمّلة." : loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-[36px] shrink-0 rounded-full px-3.5 text-[12px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ background: APPLE_TOKENS.orange }}
            >
              {refreshing ? "جاري…" : "إعادة المحاولة"}
            </button>
          </div>
        </div>
      ) : null}
    </header>
  )
}

function AppleUnderlineTab({
  active,
  label,
  count,
  dotColor,
  accentUnderline = APPLE_TOKENS.ink,
  onClick,
}: {
  active: boolean
  label: string
  count: number
  dotColor?: string
  accentUnderline?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className="relative flex min-h-[40px] shrink-0 items-center gap-1.5 pb-2.5 pt-1 text-[13px] transition-colors"
      style={{
        color: active ? APPLE_TOKENS.ink : APPLE_TOKENS.muted,
        fontWeight: active ? 600 : 400,
        borderBottom: active ? `2px solid ${accentUnderline}` : "2px solid transparent",
      }}
    >
      {dotColor ? (
        <span
          aria-hidden="true"
          className="size-[6px] rounded-full"
          style={{ background: dotColor }}
        />
      ) : null}
      <span>{label}</span>
      <span
        className="font-admin-mono text-[11px] tabular-nums"
        style={{ color: active ? APPLE_TOKENS.ink : APPLE_TOKENS.mutedLight }}
      >
        {count}
      </span>
    </button>
  )
}

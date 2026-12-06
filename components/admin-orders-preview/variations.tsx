"use client"

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react"
import { APPLE_FONT } from "./types"

export type AdminVariationId = "cards" | "list" | "warm" | "dark"

export interface AdminVariationTheme {
  id: AdminVariationId
  shortLabel: string
  subtitle: string
  layout: "cards" | "inset-list"
  isDark: boolean
  canvas: string
  headerBg: string
  tabBarBg: string
  surface: string
  surfaceSoft: string
  ink: string
  muted: string
  mutedLight: string
  line: string
  border: string
  accent: string
  accentSoft: string
  orange: string
  orangeSoft: string
  green: string
  greenSoft: string
  headingFont: string
  cardRadius: string
  cardShadow: string
  cardShadowSelected: string
  cardBorder: string
}

const FONT_APPLE_HEADING =
  '-apple-system, BlinkMacSystemFont, "SF Pro Arabic", "SF Pro Display", var(--font-thmanyah-sans), sans-serif'
const FONT_AMAL_SERIF =
  'var(--font-thmanyah-serif-text), -apple-system, BlinkMacSystemFont, "SF Pro Arabic", serif'

export const ADMIN_VARIATIONS: AdminVariationTheme[] = [
  {
    id: "cards",
    shortLabel: "١ · هادئ",
    subtitle: "بطاقات Apple البسيطة",
    layout: "cards",
    isDark: false,
    canvas: "#F5F5F7",
    headerBg: "rgba(245, 245, 247, 0.86)",
    tabBarBg: "rgba(255, 255, 255, 0.88)",
    surface: "#FFFFFF",
    surfaceSoft: "#F5F5F7",
    ink: "#1D1D1F",
    muted: "#6E6E73",
    mutedLight: "#86868B",
    line: "#EAEAEF",
    border: "#D2D2D7",
    accent: "#C23862",
    accentSoft: "#FDF1F4",
    orange: "#B85000",
    orangeSoft: "#FFF6EE",
    green: "#1E6B45",
    greenSoft: "#EEF7F2",
    headingFont: FONT_APPLE_HEADING,
    cardRadius: "18px",
    cardShadow: "0 1px 8px rgba(0, 0, 0, 0.03)",
    cardShadowSelected: "0 2px 16px rgba(0, 0, 0, 0.07)",
    cardBorder: "transparent",
  },
  {
    id: "list",
    shortLabel: "٢ · قائمة iOS",
    subtitle: "قائمة iOS المجمّعة (مسح أسرع)",
    layout: "inset-list",
    isDark: false,
    canvas: "#F2F2F7",
    headerBg: "rgba(242, 242, 247, 0.86)",
    tabBarBg: "rgba(255, 255, 255, 0.88)",
    surface: "#FFFFFF",
    surfaceSoft: "#F2F2F7",
    ink: "#1C1C1E",
    muted: "#636366",
    mutedLight: "#8E8E93",
    line: "#E5E5EA",
    border: "#D1D1D6",
    accent: "#007AFF",
    accentSoft: "#EAF3FF",
    orange: "#C95100",
    orangeSoft: "#FFF4EB",
    green: "#1E7B46",
    greenSoft: "#EAF7EF",
    headingFont: FONT_APPLE_HEADING,
    cardRadius: "20px",
    cardShadow: "0 1px 6px rgba(0, 0, 0, 0.025)",
    cardShadowSelected: "0 2px 12px rgba(0, 0, 0, 0.06)",
    cardBorder: "transparent",
  },
  {
    id: "warm",
    shortLabel: "٣ · أمل الدافئ",
    subtitle: "Apple × هوية أمل التحريرية",
    layout: "cards",
    isDark: false,
    canvas: "#FAF8F5",
    headerBg: "rgba(250, 248, 245, 0.88)",
    tabBarBg: "rgba(255, 255, 255, 0.90)",
    surface: "#FFFFFF",
    surfaceSoft: "#F2EDE4",
    ink: "#1A1718",
    muted: "#6B6566",
    mutedLight: "#8C8482",
    line: "#EAE3DA",
    border: "#DDD4C8",
    accent: "#C23862",
    accentSoft: "#FDF1F4",
    orange: "#A84A0A",
    orangeSoft: "#FDF3E7",
    green: "#2E6F52",
    greenSoft: "#EEF6F2",
    headingFont: FONT_AMAL_SERIF,
    cardRadius: "20px",
    cardShadow: "0 2px 14px rgba(26, 23, 24, 0.035)",
    cardShadowSelected: "0 4px 18px rgba(194, 56, 98, 0.10)",
    cardBorder: "rgba(229, 223, 214, 0.65)",
  },
  {
    id: "dark",
    shortLabel: "٤ · Pro داكن",
    subtitle: "وضع المطبخ الداكن (OLED)",
    layout: "cards",
    isDark: true,
    canvas: "#000000",
    headerBg: "rgba(0, 0, 0, 0.82)",
    tabBarBg: "rgba(22, 22, 24, 0.88)",
    surface: "#161618",
    surfaceSoft: "#242426",
    ink: "#F5F5F7",
    muted: "#A1A1A6",
    mutedLight: "#7C7C82",
    line: "rgba(255, 255, 255, 0.10)",
    border: "rgba(255, 255, 255, 0.16)",
    accent: "#FF375F",
    accentSoft: "rgba(255, 55, 95, 0.16)",
    orange: "#FF9F0A",
    orangeSoft: "rgba(255, 159, 10, 0.16)",
    green: "#30D158",
    greenSoft: "rgba(48, 209, 88, 0.16)",
    headingFont: FONT_APPLE_HEADING,
    cardRadius: "18px",
    cardShadow: "none",
    cardShadowSelected: "none",
    cardBorder: "rgba(255, 255, 255, 0.08)",
  },
]

const STORAGE_KEY = "amal_admin_orders_variation"

export function isAdminVariationId(value: string | null): value is AdminVariationId {
  return value === "cards" || value === "list" || value === "warm" || value === "dark"
}

export function getAdminVariationTheme(id: AdminVariationId): AdminVariationTheme {
  return ADMIN_VARIATIONS.find((v) => v.id === id) ?? ADMIN_VARIATIONS[0]
}

interface VariationContextValue {
  variationId: AdminVariationId
  theme: AdminVariationTheme
  setVariationId: (id: AdminVariationId) => void
}

const AdminVariationContext = createContext<VariationContextValue>({
  variationId: "cards",
  theme: ADMIN_VARIATIONS[0],
  setVariationId: () => {},
})

export function PreviewAdminVariationProvider({ children }: { children: ReactNode }) {
  const [variationId, setVariationIdState] = useState<AdminVariationId>("cards")

  useEffect(() => {
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("v")
      if (isAdminVariationId(fromUrl)) {
        setVariationIdState(fromUrl)
        return
      }
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (isAdminVariationId(stored)) {
        setVariationIdState(stored)
      }
    } catch {
      // ignore storage errors
    }
  }, [])

  const setVariationId = useCallback((next: AdminVariationId) => {
    setVariationIdState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
      const url = new URL(window.location.href)
      url.searchParams.set("v", next)
      window.history.replaceState(null, "", url.toString())
    } catch {
      // ignore URL/storage errors
    }
  }, [])

  const theme = getAdminVariationTheme(variationId)

  return (
    <AdminVariationContext.Provider value={{ variationId, theme, setVariationId }}>
      {children}
    </AdminVariationContext.Provider>
  )
}

export function useAdminVariation() {
  return useContext(AdminVariationContext)
}

export function AdminVariationSwitcher() {
  const { variationId, theme, setVariationId } = useAdminVariation()

  return (
    <div
      className="border-b"
      style={{
        borderColor: theme.line,
        fontFamily: APPLE_FONT,
      }}
    >
      <div className="mx-auto flex max-w-[1160px] items-center gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-8 [&::-webkit-scrollbar]:hidden">
        {ADMIN_VARIATIONS.map((variation) => {
          const active = variation.id === variationId
          return (
            <button
              key={variation.id}
              type="button"
              aria-pressed={active}
              onClick={() => setVariationId(variation.id)}
              className="min-h-[30px] shrink-0 rounded-full px-3 text-[12px] transition-all active:scale-95"
              style={{
                background: active
                  ? theme.isDark
                    ? "#F5F5F7"
                    : theme.ink
                  : theme.surfaceSoft,
                color: active
                  ? theme.isDark
                    ? "#000000"
                    : "#FFFFFF"
                  : theme.muted,
                fontWeight: active ? 600 : 500,
              }}
            >
              {variation.shortLabel}
            </button>
          )
        })}
      </div>
    </div>
  )
}

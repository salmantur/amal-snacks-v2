import {
  Receipt,
  ChefHat,
  BarChart3,
  Palette,
  Truck,
  BadgePercent,
  Bell,
  Users,
  Printer,
  Clock,
  type LucideIcon,
} from "lucide-react"

export interface AdminNavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const ADMIN_QUICK_LINKS: AdminNavItem[] = [
  { href: "/admin", label: "الطلبات", icon: Receipt },
  { href: "/admin/items", label: "الأصناف", icon: ChefHat },
  { href: "/admin/sales", label: "المبيعات", icon: BarChart3 },
]

export const ADMIN_NAV_GROUPS: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "العمل اليومي",
    items: [...ADMIN_QUICK_LINKS, { href: "/admin/customers", label: "العملاء", icon: Users }],
  },
  {
    label: "إعدادات المتجر",
    items: [
      { href: "/admin/delivery", label: "التوصيل", icon: Truck },
      { href: "/admin/hours", label: "ساعات العمل", icon: Clock },
      { href: "/admin/discounts", label: "الخصومات", icon: BadgePercent },
      { href: "/admin/appearance", label: "المظهر", icon: Palette },
    ],
  },
  {
    label: "الأجهزة والتنبيهات",
    items: [
      { href: "/admin/alerts", label: "التنبيهات", icon: Bell },
      { href: "/admin/printer", label: "الطابعة", icon: Printer },
    ],
  },
]

import type { ReactNode } from "react"
import { AdminNavigationFrame } from "@/app/admin/admin-shell"

export default function PreviewAdminLayout({ children }: { children: ReactNode }) {
  return <AdminNavigationFrame basePath="/preview/admin-orders">{children}</AdminNavigationFrame>
}

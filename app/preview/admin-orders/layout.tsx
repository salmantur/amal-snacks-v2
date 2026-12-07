import type { ReactNode } from "react"
import { IBM_Plex_Mono } from "next/font/google"
import { AdminNavigationFrame } from "@/app/admin/admin-shell"

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
})

export default function PreviewAdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={ibmPlexMono.variable}>
      <AdminNavigationFrame basePath="/preview/admin-orders">{children}</AdminNavigationFrame>
    </div>
  )
}

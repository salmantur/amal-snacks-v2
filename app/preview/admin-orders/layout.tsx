import type { ReactNode } from "react"
import { IBM_Plex_Mono } from "next/font/google"
import { PreviewAdminShell } from "@/components/admin-orders-preview/preview-admin-shell"
import { PreviewAdminVariationProvider } from "@/components/admin-orders-preview/variations"

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
})

export default function PreviewAdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={ibmPlexMono.variable}>
      <PreviewAdminVariationProvider>
        <PreviewAdminShell basePath="/preview/admin-orders">{children}</PreviewAdminShell>
      </PreviewAdminVariationProvider>
    </div>
  )
}

import { RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"

const syncTime = new Intl.DateTimeFormat("ar-SA", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Riyadh" })

export function AdminOrderQueueStatus({ updatedAt, error, refreshing, onRefresh }: {
  updatedAt: Date | null
  error: string | null
  refreshing: boolean
  onRefresh: () => void
}) {
  if (!updatedAt && !error) return null

  return (
    <div className={cn(
      "mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border px-3 py-1.5",
      error ? "border-amber-200 bg-amber-50 text-amber-950" : "border-admin-border bg-white text-admin-muted",
    )}>
      <div className="text-xs font-semibold" role={error ? "status" : undefined}>
        {error ? (
          <p>{updatedAt ? "تعذّر التحديث. تظهر آخر الطلبات التي تم تحميلها." : error}</p>
        ) : null}
        {updatedAt ? (
          <p>آخر تحديث <time dateTime={updatedAt.toISOString()}>{syncTime.format(updatedAt)}</time> بتوقيت الرياض</p>
        ) : null}
      </div>
      <button type="button" onClick={onRefresh} disabled={refreshing} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-xs font-bold hover:bg-black/5 disabled:opacity-60">
        <RefreshCw aria-hidden="true" className={cn("size-4", refreshing && "motion-safe:animate-spin")} />
        {refreshing ? "جاري التحديث…" : error ? "إعادة المحاولة" : "تحديث الطلبات"}
      </button>
    </div>
  )
}

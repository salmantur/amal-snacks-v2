import { AlertCircle, RefreshCw } from "lucide-react"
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
    <div
      className={cn(
        "mb-3 flex items-center justify-between gap-2 rounded-2xl border px-3 py-1.5 transition-colors",
        error
          ? "border-amber-300/90 bg-amber-50/90 text-amber-950"
          : "border-admin-border-soft bg-white/85 text-admin-muted",
      )}
    >
      <div className="flex min-w-0 items-center gap-2 text-xs font-semibold" role={error ? "status" : undefined}>
        {error ? (
          <AlertCircle aria-hidden="true" className="size-4 shrink-0 text-amber-600" />
        ) : (
          <span
            aria-hidden="true"
            className={cn(
              "size-2 shrink-0 rounded-full",
              refreshing ? "bg-amber-400 motion-safe:animate-pulse" : "bg-emerald-500",
            )}
          />
        )}
        <div className="min-w-0 leading-snug">
          {error ? (
            <p className="text-xs font-bold text-amber-950">
              {updatedAt ? "تعذّر التحديث. تظهر آخر الطلبات التي تم تحميلها." : error}
            </p>
          ) : null}
          {updatedAt ? (
            <p className={cn("text-xs font-semibold", error ? "text-amber-900/80" : "text-admin-muted")}>
              آخر تحديث{" "}
              <time dateTime={updatedAt.toISOString()} className="font-admin-mono text-xs tabular-nums">
                {syncTime.format(updatedAt)}
              </time>{" "}
              بتوقيت الرياض
            </p>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={onRefresh}
        disabled={refreshing}
        className={cn(
          "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors disabled:opacity-60",
          error
            ? "bg-amber-950 text-white hover:bg-amber-900"
            : "border border-admin-border-soft bg-admin-bg/80 text-admin-ink hover:bg-admin-header",
        )}
      >
        <RefreshCw aria-hidden="true" className={cn("size-3.5 shrink-0", refreshing && "motion-safe:animate-spin")} />
        <span className="text-xs">{refreshing ? "جاري التحديث…" : error ? "إعادة المحاولة" : "تحديث الطلبات"}</span>
      </button>
    </div>
  )
}

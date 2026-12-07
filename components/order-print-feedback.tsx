import { AlertCircle, CheckCircle2 } from "lucide-react"

export type PrintFeedback =
  | { status: "printing" }
  | { status: "sent" }
  | { status: "error"; message: string }

export function OrderPrintFeedback({ feedback }: { feedback?: PrintFeedback }) {
  if (feedback?.status === "error") {
    return (
      <p
        role="alert"
        className="flex items-start gap-2 whitespace-pre-line rounded-xl border border-red-200/80 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
      >
        <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span className="text-xs">{feedback.message}</span>
      </p>
    )
  }

  if (feedback?.status === "sent") {
    return (
      <p
        role="status"
        className="flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
      >
        <CheckCircle2 aria-hidden="true" className="size-3.5 shrink-0 text-emerald-600" />
        <span className="text-xs">تم إرسال الطلب إلى الطابعة</span>
      </p>
    )
  }

  return null
}

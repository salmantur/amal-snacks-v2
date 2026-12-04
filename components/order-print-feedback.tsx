export type PrintFeedback =
  | { status: "printing" }
  | { status: "sent" }
  | { status: "error"; message: string }

export function OrderPrintFeedback({ feedback }: { feedback?: PrintFeedback }) {
  if (feedback?.status === "error") {
    return (
      <p role="alert" className="whitespace-pre-line rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
        {feedback.message}
      </p>
    )
  }

  if (feedback?.status === "sent") {
    return (
      <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
        تم إرسال الطلب إلى الطابعة
      </p>
    )
  }

  return null
}

import { createClient } from "@/lib/supabase/client"

export async function requireStaff() {
  const client = createClient()
  const { data, error } = await client.auth.getUser()
  if (error || !data.user) throw new Error("يرجى تسجيل الدخول مجددًا")
  return client
}

export async function uploadPhoto(file: File, prefix: string, maxSide = 1600) {
  if (!/^image\/(jpeg|png|webp|avif)$/i.test(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error("اختر صورة JPG أو PNG أو WebP أو AVIF حتى 20 ميجابايت")
  }
  const client = await requireStaff()
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  try {
    const ratio = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("تعذر معالجة الصورة")
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  } finally {
    bitmap.close()
  }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.84))
  if (!blob || blob.size > 6 * 1024 * 1024) throw new Error("تعذر ضغط الصورة")
  const ext = blob.type === "image/webp" ? "webp" : "png"
  const name = `${prefix}_${crypto.getRandomValues(new Uint32Array(4)).join("-")}.${ext}`
  for (const bucket of prefix.startsWith("banner") ? ["Menu", "app-assets"] : ["Menu"]) {
    const storage = client.storage.from(bucket)
    const { data } = await storage.upload(name, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false })
    if (data) return storage.getPublicUrl(data.path).data.publicUrl
  }
  throw new Error("فشل رفع الصورة، تحقق من الاتصال والصلاحيات")
}

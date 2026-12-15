import { afterEach, describe, expect, it, vi } from "vitest"
import { uploadPhoto } from "@/lib/admin-photo"

const getUser = vi.fn()
const upload = vi.fn()
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getUser },
    storage: { from: () => ({ upload, getPublicUrl: (path: string) => ({ data: { publicUrl: path } }) }) },
  }),
}))

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe("admin photo uploads", () => {
  const file = new File(["photo"], "food.jpg", { type: "image/jpeg" })

  it("rejects an invalid format before accessing storage", async () => {
    await expect(uploadPhoto(new File(["svg"], "photo.svg", { type: "image/svg+xml" }), "product")).rejects.toThrow()
    expect(getUser).not.toHaveBeenCalled()
    expect(upload).not.toHaveBeenCalled()
  })

  it("requires an authenticated staff session", async () => {
    getUser.mockResolvedValue({ data: { user: null } })
    await expect(uploadPhoto(file, "product")).rejects.toThrow()
    expect(upload).not.toHaveBeenCalled()
  })

  it("bounds portrait images and avoids overwriting previous uploads", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "staff" } } })
    upload.mockImplementation(async (path: string) => ({ data: { path } }))
    const bitmap = { width: 2400, height: 4800, close: vi.fn() }
    vi.stubGlobal("createImageBitmap", async () => bitmap)
    const drawImage = vi.fn()
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((resolve, type) => resolve(new Blob(["webp"], { type })))
    const first = await uploadPhoto(file, "product")
    const replacement = await uploadPhoto(file, "product")
    expect(first).not.toBe(replacement)
    expect(drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 800, 1600)
    expect(bitmap.close).toHaveBeenCalledTimes(2)
    expect(upload).toHaveBeenCalledWith(first, expect.any(Blob), expect.objectContaining({ contentType: "image/webp", upsert: false }))
  })
})

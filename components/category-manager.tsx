"use client"

import Image from "next/image"
import { useMemo, useRef, useState } from "react"
import { Plus, Trash2, Eye, EyeOff, GripVertical, ImageIcon, Upload, RotateCcw, Loader2, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import { useCategories, saveCategory, deleteCategory, updateCategoryVisibility, type Category } from "@/hooks/use-categories"
import { useCategoryIcons } from "@/hooks/use-category-icons"
import { useCateringPhotosConfig } from "@/hooks/use-catering-photos-config"
import { useMenu } from "@/hooks/use-menu"

const SPECIAL_SLOTS = [
  { id: "editorial_best", label: "الأكثر طلبًا", dbCategories: [] as string[] },
  { id: "editorial_catering", label: "كاترينج", dbCategories: [] as string[] },
]

async function uploadCategoryIconFile(file: File, categoryId: string): Promise<string> {
  const supabase = createClient()
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"
  const safeId = categoryId.replace(/[^a-zA-Z0-9_-]/g, "_")
  const filename = `category-icons/${safeId}-${Date.now()}.${ext}`
  const first = await supabase.storage.from("Menu").upload(filename, file, {
    contentType: file.type || "image/jpeg",
    upsert: true,
  })
  if (!first.error && first.data) {
    return supabase.storage.from("Menu").getPublicUrl(first.data.path).data.publicUrl
  }
  const second = await supabase.storage.from("app-assets").upload(filename, file, {
    contentType: file.type || "image/jpeg",
    upsert: true,
  })
  if (second.error || !second.data) {
    throw second.error || first.error || new Error("تعذر رفع الصورة")
  }
  return supabase.storage.from("app-assets").getPublicUrl(second.data.path).data.publicUrl
}

export function CategoryManager() {
  const { categories, loading } = useCategories()
  const { icons, saveCategoryIcon } = useCategoryIcons()
  const { menuItems } = useMenu()
  const { config: cateringPhotosConfig } = useCateringPhotosConfig()
  const [cats, setCats] = useState<Category[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [newLabel, setNewLabel] = useState("")
  const [newDbKey, setNewDbKey] = useState("")
  const [saving, setSaving] = useState(false)
  const [editingIconId, setEditingIconId] = useState<string | null>(null)
  const [uploadingId, setUploadingId] = useState<string | null>(null)
  const [iconError, setIconError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const uploadTargetIdRef = useRef<string | null>(null)

  const displayed = cats ?? categories

  const autoThumbMap = useMemo(() => {
    const map = new Map<string, string>()
    const bestImg = menuItems.find((i) => i.image)?.image
    if (bestImg) map.set("editorial_best", bestImg)
    const cateringImg = cateringPhotosConfig.photos.find((p): p is string => Boolean(p))
    if (cateringImg) map.set("editorial_catering", cateringImg)
    for (const cat of displayed) {
      const match = menuItems.find((i) => i.image && (cat.dbCategories || []).includes(i.category))
      if (match?.image) map.set(cat.id, match.image)
    }
    return map
  }, [displayed, menuItems, cateringPhotosConfig.photos])

  const getCandidatePhotos = (slotId: string, dbCategories: string[]) => {
    if (slotId === "editorial_catering") {
      return cateringPhotosConfig.photos.filter((p): p is string => Boolean(p))
    }
    const matching = menuItems
      .filter((i) => i.image && (dbCategories.length === 0 || dbCategories.includes(i.category)))
      .map((i) => i.image!)
    return Array.from(new Set(matching)).slice(0, 12)
  }

  const handlePickIcon = async (categoryId: string, url: string | null) => {
    setIconError(null)
    setUploadingId(categoryId)
    try {
      await saveCategoryIcon(categoryId, url)
      setEditingIconId(null)
    } catch (err) {
      setIconError(err instanceof Error ? err.message : "تعذر حفظ الصورة")
    } finally {
      setUploadingId(null)
    }
  }

  const handleUploadTrigger = (categoryId: string) => {
    uploadTargetIdRef.current = categoryId
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const targetId = uploadTargetIdRef.current
    e.target.value = ""
    if (!file || !targetId) return
    setIconError(null)
    setUploadingId(targetId)
    try {
      const url = await uploadCategoryIconFile(file, targetId)
      await saveCategoryIcon(targetId, url)
      setEditingIconId(null)
    } catch (err) {
      setIconError(err instanceof Error ? err.message : "تعذر رفع الصورة")
    } finally {
      setUploadingId(null)
    }
  }

  const handleToggleVisibility = async (cat: Category) => {
    const updated = displayed.map((c) =>
      c.id === cat.id ? { ...c, isVisible: !c.isVisible } : c
    )
    setCats(updated)
    await updateCategoryVisibility(cat.id, !cat.isVisible)
  }

  const handleDelete = async (cat: Category) => {
    if (!confirm(`هل تريد حذف "${cat.label}"؟`)) return
    setCats(displayed.filter((c) => c.id !== cat.id))
    await deleteCategory(cat.id)
  }

  const handleAddCategory = async () => {
    if (!newLabel.trim() || !newDbKey.trim()) return
    setSaving(true)

    const id = `custom_${newDbKey.trim().toLowerCase().replace(/\s+/g, "_")}_${Date.now()}`
    const newCat: Category = {
      id,
      label: newLabel.trim(),
      dbCategories: [newDbKey.trim().toLowerCase().replace(/\s+/g, "_")],
      isVisible: true,
      sortOrder: displayed.length + 1,
      isCustom: true,
    }

    await saveCategory(newCat)
    setCats([...displayed, newCat])
    setNewLabel("")
    setNewDbKey("")
    setAdding(false)
    setSaving(false)
  }

  if (loading) {
    return <div className="h-40 bg-admin-bg rounded-2xl animate-pulse" />
  }

  const visibleCount = displayed.filter((c) => c.isVisible).length
  const hiddenCount = displayed.filter((c) => !c.isVisible).length

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex gap-3">
        <div className="flex-1 bg-[#1e5631]/10 rounded-2xl p-3 text-center">
          <p className="text-2xl font-bold text-[#1e5631]">{visibleCount}</p>
          <p className="text-xs text-admin-muted mt-0.5">ظاهر</p>
        </div>
        <div className="flex-1 bg-admin-bg rounded-2xl p-3 text-center">
          <p className="text-2xl font-bold text-admin-ink">{hiddenCount}</p>
          <p className="text-xs text-admin-muted mt-0.5">مخفي</p>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {iconError ? (
        <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
          {iconError}
        </div>
      ) : null}

      {/* Special Category Bar Icons (الأكثر طلبًا & كاترينج) */}
      <div className="space-y-2">
        <p className="m-0 text-xs font-bold text-admin-muted">صور شريط التصنيفات الرئيسي</p>
        {SPECIAL_SLOTS.map((slot) => {
          const currentUrl = icons[slot.id] ?? autoThumbMap.get(slot.id)
          const isCustomIcon = Boolean(icons[slot.id])
          const isOpen = editingIconId === slot.id
          const candidates = getCandidatePhotos(slot.id, slot.dbCategories)
          return (
            <div key={slot.id} className="rounded-xl bg-white p-3">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl bg-admin-bg">
                  {currentUrl ? (
                    <Image src={currentUrl} alt={slot.label} fill sizes="44px" className="object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-admin-muted">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 text-right">
                  <p className="m-0 text-sm font-semibold text-admin-ink">{slot.label}</p>
                  <p className="m-0 text-xs text-admin-muted">{isCustomIcon ? "صورة مخصصة" : "صورة تلقائية"}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingIconId(isOpen ? null : slot.id)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-admin-bg px-3 text-xs font-bold text-admin-ink"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{isOpen ? "إغلاق" : "تغيير الصورة"}</span>
                </button>
              </div>
              {isOpen ? (
                <div className="mt-3 space-y-2.5 border-t border-admin-border-soft pt-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={uploadingId === slot.id}
                      onClick={() => handleUploadTrigger(slot.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-admin-ink px-3 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {uploadingId === slot.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      <span>رفع صورة جديدة</span>
                    </button>
                    {isCustomIcon ? (
                      <button
                        type="button"
                        disabled={uploadingId === slot.id}
                        onClick={() => handlePickIcon(slot.id, null)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-admin-bg px-3 text-xs font-bold text-admin-muted"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>رجوع للتلقائي</span>
                      </button>
                    ) : null}
                  </div>
                  {candidates.length > 0 ? (
                    <div className="grid grid-cols-5 gap-2">
                      {candidates.map((url) => {
                        const selected = icons[slot.id] === url
                        return (
                          <button
                            key={url}
                            type="button"
                            onClick={() => handlePickIcon(slot.id, url)}
                            className={cn(
                              "relative aspect-square overflow-hidden rounded-xl border-2 p-0",
                              selected ? "border-[#C14334]" : "border-transparent"
                            )}
                          >
                            <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                            {selected ? (
                              <span className="absolute end-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C14334] text-white">
                                <Check className="h-2.5 w-2.5" strokeWidth={3} />
                              </span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Category list */}
      <div className="space-y-2">
        {displayed.map((cat) => {
          const currentUrl = icons[cat.id] ?? autoThumbMap.get(cat.id)
          const isCustomIcon = Boolean(icons[cat.id])
          const isOpen = editingIconId === cat.id
          const candidates = getCandidatePhotos(cat.id, cat.dbCategories)
          return (
            <div
              key={cat.id}
              className={cn(
                "rounded-xl border-2 p-3 transition-all",
                cat.isVisible ? "bg-white border-transparent" : "bg-admin-bg/50 border-transparent opacity-60"
              )}
            >
              <div className="flex items-center gap-3">
                <GripVertical className="h-4 w-4 text-admin-muted flex-shrink-0" />

                <button
                  type="button"
                  onClick={() => setEditingIconId(isOpen ? null : cat.id)}
                  title="تغيير صورة التصنيف"
                  className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl border border-admin-border-soft bg-admin-bg p-0"
                >
                  {currentUrl ? (
                    <Image src={currentUrl} alt={cat.label} fill sizes="44px" className="object-cover" />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center text-admin-muted">
                      <ImageIcon className="h-4 w-4" />
                    </span>
                  )}
                </button>

                <div className="flex-1 text-right min-w-0">
                  <p className={cn("font-medium text-sm", !cat.isVisible && "text-admin-muted")}>
                    {cat.label}
                  </p>
                  <p className="text-xs text-admin-muted truncate">
                    {isCustomIcon ? "صورة مخصصة · " : ""}{cat.dbCategories.join("، ")}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingIconId(isOpen ? null : cat.id)}
                  className="inline-flex min-h-9 items-center gap-1 rounded-xl bg-admin-bg px-2.5 text-xs font-bold text-admin-ink flex-shrink-0"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{isOpen ? "إغلاق" : "الصورة"}</span>
                </button>

                {/* Visibility toggle */}
                <button
                  onClick={() => handleToggleVisibility(cat)}
                  className={cn(
                    "w-9 h-9 rounded-xl flex items-center justify-center transition-colors flex-shrink-0",
                    cat.isVisible
                      ? "bg-[#1e5631]/10 text-[#1e5631] hover:bg-[#1e5631]/20"
                      : "bg-admin-bg text-admin-muted hover:bg-admin-bg/80"
                  )}
                  title={cat.isVisible ? "إخفاء" : "إظهار"}
                >
                  {cat.isVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>

                {/* Delete (custom only) */}
                {cat.isCustom && (
                  <button
                    onClick={() => handleDelete(cat)}
                    className="w-9 h-9 rounded-xl bg-red-50 text-red-400 flex items-center justify-center hover:bg-red-100 transition-colors flex-shrink-0"
                    title="حذف"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>

              {isOpen ? (
                <div className="mt-3 space-y-2.5 border-t border-admin-border-soft pt-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={uploadingId === cat.id}
                      onClick={() => handleUploadTrigger(cat.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-admin-ink px-3 text-xs font-bold text-white disabled:opacity-50"
                    >
                      {uploadingId === cat.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                      <span>رفع صورة جديدة</span>
                    </button>
                    {isCustomIcon ? (
                      <button
                        type="button"
                        disabled={uploadingId === cat.id}
                        onClick={() => handlePickIcon(cat.id, null)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-admin-bg px-3 text-xs font-bold text-admin-muted"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>رجوع للتلقائي</span>
                      </button>
                    ) : null}
                  </div>
                  {candidates.length > 0 ? (
                    <div className="grid grid-cols-5 gap-2">
                      {candidates.map((url) => {
                        const selected = icons[cat.id] === url
                        return (
                          <button
                            key={url}
                            type="button"
                            onClick={() => handlePickIcon(cat.id, url)}
                            className={cn(
                              "relative aspect-square overflow-hidden rounded-xl border-2 p-0",
                              selected ? "border-[#C14334]" : "border-transparent"
                            )}
                          >
                            <Image src={url} alt="" fill sizes="64px" className="object-cover" />
                            {selected ? (
                              <span className="absolute end-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C14334] text-white">
                                <Check className="h-2.5 w-2.5" strokeWidth={3} />
                              </span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Add new category */}
      {adding ? (
        <div className="bg-admin-bg rounded-2xl p-4 space-y-3">
          <h3 className="font-bold text-right">تصنيف جديد</h3>

          <input
            type="text"
            placeholder="اسم التصنيف (مثال: عروض العيد)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            className="w-full py-3 px-4 rounded-xl bg-white text-admin-ink placeholder:text-admin-muted focus:outline-none focus:ring-2 focus:ring-primary/20 text-right"
          />

          <input
            type="text"
            placeholder="مفتاح قاعدة البيانات (مثال: eid_packages)"
            value={newDbKey}
            onChange={(e) => setNewDbKey(e.target.value)}
            className="w-full py-3 px-4 rounded-xl bg-white text-admin-ink placeholder:text-admin-muted focus:outline-none focus:ring-2 focus:ring-primary/20 text-right"
            dir="ltr"
          />
          <p className="text-xs text-admin-muted text-right">
            هذا هو نفس قيمة حقل "category" في جدول menu بـ Supabase
          </p>

          <div className="flex gap-2">
            <button
              onClick={() => { setAdding(false); setNewLabel(""); setNewDbKey("") }}
              className="flex-1 py-3 rounded-xl bg-white text-admin-muted font-medium hover:bg-white/80 transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={handleAddCategory}
              disabled={saving || !newLabel.trim() || !newDbKey.trim()}
              className="flex-1 py-3 rounded-xl bg-[#1e5631] text-white font-bold hover:bg-[#174425] transition-colors disabled:opacity-50"
            >
              {saving ? "جاري الحفظ..." : "إضافة"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setAdding(true)}
          className="w-full py-3 rounded-xl border-2 border-dashed border-amal-grey-dark text-admin-muted flex items-center justify-center gap-2 hover:border-primary hover:text-primary transition-colors font-medium"
        >
          <Plus className="h-4 w-4" />
          إضافة تصنيف جديد
        </button>
      )}
    </div>
  )
}

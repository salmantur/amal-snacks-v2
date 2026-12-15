"use client"

import React, { useState, useEffect, useMemo, useRef } from "react"
import Image from "next/image"
import {
  Plus, Pencil, Trash2, Search, X, Check,
  Upload, Loader2, ChevronDown, ImageIcon, Star, ArrowUp, ArrowDown
} from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useCategories } from "@/hooks/use-categories"
import { getSupabaseConfig } from "@/lib/supabase/config"
import { requireStaff, uploadPhoto } from "@/lib/admin-photo"
import { mutate } from "swr"
import { useBestSellersConfig } from "@/hooks/use-best-sellers-config"
import { getBestSellerCandidates } from "@/lib/best-sellers"
import { isTraySizeVariantItem } from "@/lib/tray-configurator"
import { getTrayAddonPrice, parseTrayAddonAmount, replaceTrayAddon } from "@/lib/tray-addons"
import { PriceWithRiyalLogo } from "@/components/ui/price-with-riyal-logo"

interface MenuItem {
  id: string
  name: string
  nameEn: string
  description: string
  price: number
  image: string
  category: string
  ingredients: string
  limit: number
  inStock: boolean
  makingTime: number
  isFeatured: boolean
  images: string[]
  packageItems: { label: string; quantity: number; included?: boolean }[]
}

const EMPTY_ITEM: Omit<MenuItem, "id"> = {
  name: "", nameEn: "", description: "",
  price: 0, image: "", category: "",
  ingredients: "", limit: 0, inStock: true, makingTime: 0, isFeatured: false, images: [], packageItems: [],
}

export default function ItemsPage() {
  const { url: SUPABASE_URL } = getSupabaseConfig()
  const { categories } = useCategories()
  const categoryOptions = categories.flatMap(cat => (cat.dbCategories ?? []).map(value => {
    const section = cat.sections?.find(entry => entry.dbCategory === value)
    const label = section ? `${cat.label} — ${section.label}` : cat.label
    return { value, label: cat.isVisible ? label : `${label} (مخفية)`, visible: cat.isVisible }
  }))
  const [items, setItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [modalItem, setModalItem] = useState<Partial<MenuItem> | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [imageUploading, setImageUploading] = useState(false)
  const [galleryUploading, setGalleryUploading] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [ingredientInput, setIngredientInput] = useState("")
  const [trayFeeInput, setTrayFeeInput] = useState<string | null>(null)
  const [pkgLabelInput, setPkgLabelInput] = useState("")
  const [pkgQtyInput, setPkgQtyInput] = useState(1)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = useMemo(() => createClient(), [])
  const { orderIds: bestSellerOrderIds, loading: bestSellerOrderLoading, saveOrder } = useBestSellersConfig()

  const decodePossibleMojibake = React.useCallback((value: string): string => {
    if (!value) return value
    if (!/[ØÙÃÂâð]/.test(value)) return value
    try {
      const bytes = Uint8Array.from(Array.from(value).map((char) => char.charCodeAt(0) & 0xff))
      const decoded = new TextDecoder("utf-8").decode(bytes)
      return decoded.includes("�") ? value : decoded
    } catch {
      return value
    }
  }, [])

  const getDisplayImage = React.useCallback((img?: string | null) => {
    const raw = String(img ?? "").trim()
    if (!raw || raw === "null" || raw === "undefined") return null
    if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("data:image/") || raw.startsWith("blob:")) {
      return raw
    }
    if (raw.startsWith("/")) return raw
    const cleaned = raw
      .replace(/^\/+/, "")
      .replace(/[\u0000-\u001F\u007F]/g, "")
      .trim()
    if (!cleaned) return null
    try {
      return `${SUPABASE_URL}/storage/v1/object/public/Menu/${encodeURI(cleaned)}`
    } catch {
      // Fallback for malformed unicode sequences in legacy data.
      return `${SUPABASE_URL}/storage/v1/object/public/Menu/${cleaned}`
    }
  }, [SUPABASE_URL])

  function sanitizeModalItem(input: Partial<MenuItem>): Partial<MenuItem> {
    const safeImage = getDisplayImage(input.image || "") || ""
    const safeImages = Array.isArray(input.images)
      ? input.images.map((img) => getDisplayImage(String(img || ""))).filter((img): img is string => Boolean(img))
      : []
    const safePackageItems = Array.isArray(input.packageItems)
      ? input.packageItems.map((pkg) => ({
          label: String(pkg?.label || ""),
          quantity: Number(pkg?.quantity) > 0 ? Number(pkg.quantity) : 1,
          included: pkg?.included === true,
        }))
      : []
    return {
      ...input,
      name: String(input.name || ""),
      nameEn: String(input.nameEn || ""),
      description: String(input.description || ""),
      ingredients: String(input.ingredients || ""),
      category: String(input.category || ""),
      price: Number(input.price) || 0,
      limit: Number(input.limit) || 0,
      makingTime: Number(input.makingTime) || 0,
      inStock: input.inStock !== false,
      isFeatured: input.isFeatured === true,
      image: safeImage,
      images: safeImages,
      packageItems: safePackageItems,
    }
  }

  const normalize = React.useCallback((raw: Record<string, unknown>): MenuItem => {
    let img = String(raw.image || raw.img || raw.image_url || "")
    if (img.includes(",")) img = img.split(",")[0].trim()
    const normalizedImage = getDisplayImage(img) || ""
    const ingredientsText = Array.isArray(raw.ingredients)
      ? raw.ingredients.map((item) => decodePossibleMojibake(String(item || ""))).join(", ")
      : decodePossibleMojibake(String(raw.ingredients || ""))
    const packageItems = Array.isArray(raw.package_items)
      ? raw.package_items.map((item) => ({
          ...item,
          label: decodePossibleMojibake(String((item as { label?: string }).label || "")),
        }))
      : []
    const normalizedGalleryImages = Array.isArray(raw.images)
      ? raw.images
          .map((item) => getDisplayImage(String(item || "")))
          .filter((item): item is string => Boolean(item))
      : []
    return {
      id: String(raw.id),
      name: decodePossibleMojibake(String(raw.name || "")),
      nameEn: decodePossibleMojibake(String(raw.name_en || "")),
      description: decodePossibleMojibake(String(raw.description || "")),
      price: Number(raw.price) || 0,
      image: normalizedImage,
      category: String(raw.category || ""),
      ingredients: ingredientsText,
      limit: Number(raw.limit) || 0,
      inStock: raw.in_stock !== false,
      makingTime: Number(raw.making_time) || 0,
      isFeatured: raw.is_featured === true,
      images: normalizedGalleryImages,
      packageItems,
    }
  }, [decodePossibleMojibake, getDisplayImage])

  const loadItems = React.useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase.from("menu").select("*").order("category")
    if (error) setError(error.message)
    else setItems((data || []).map(normalize))
    setLoading(false)
  }, [normalize, supabase])

  useEffect(() => { void loadItems() }, [loadItems])

  function flash(msg: string) {
    setSuccessMsg(msg)
    setTimeout(() => setSuccessMsg(null), 3000)
  }

  function lockBodyScroll() {
    document.documentElement.classList.add("modal-open")
    document.body.classList.add("modal-open")
  }

  function unlockBodyScroll() {
    document.documentElement.classList.remove("modal-open")
    document.body.classList.remove("modal-open")
  }

  function openModal(item: Partial<MenuItem>, isNewItem: boolean) {
    setModalItem(sanitizeModalItem(item))
    setIsNew(isNewItem)
    setError(null)
    setIngredientInput("")
    setTrayFeeInput(null)
    setPkgLabelInput("")
    setPkgQtyInput(1)
    try {
      lockBodyScroll()
    } catch {
      // Prevent iOS/Safari edge-case failures from blocking modal open.
    }
  }

  function closeModal() {
    setModalItem(null)
    try {
      unlockBodyScroll()
    } catch {
      // Ignore body unlock errors to keep modal close responsive.
    }
  }

  useEffect(() => {
    return () => {
      document.documentElement.classList.remove("modal-open")
      document.body.classList.remove("modal-open")
    }
  }, [])

  const busy = saving || imageUploading || galleryUploading

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>, gallery: boolean) {
    const files = Array.from(e.target.files || [])
    e.target.value = ""
    if (!files.length || !modalItem || busy) return
    const setUploading = gallery ? setGalleryUploading : setImageUploading
    setUploading(true)
    setError(null)
    try {
      for (const file of files) {
        const url = await uploadPhoto(file, gallery ? "gallery" : "product")
        setModalItem(prev => prev && (gallery
          ? { ...prev, images: [...(prev.images || []), url] }
          : { ...prev, image: url }))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذر رفع الصورة")
    } finally {
      setUploading(false)
    }
  }

  async function handleSave() {
    if (!modalItem || busy) return
    if (!modalItem.name?.trim()) { setError("الاسم مطلوب"); return }
    if (!modalItem.category) { setError("الفئة مطلوبة"); return }
    if (!modalItem.price || modalItem.price <= 0) { setError("السعر يجب أن يكون أكبر من صفر"); return }
    if (!Number.isInteger(modalItem.limit) || (modalItem.limit ?? 0) < 0) {
      setError("حد الاختيار يجب أن يكون عددًا صحيحًا غير سالب")
      return
    }
    const updatedTrayFee = showTrayFee && trayFeeInput !== null ? parseTrayAddonAmount(trayFeeInput) : null
    if (showTrayFee && trayFeeInput !== null && updatedTrayFee === null) {
      setError("أدخل رسوم صينية صحيحة بمنزلتين عشريتين كحد أقصى")
      return
    }
    setSaving(true)
    setError(null)
    const payload = {
      name: modalItem.name.trim(),
      name_en: modalItem.nameEn || "",
      description: modalItem.description || "",
      price: modalItem.price,
      image: getDisplayImage(modalItem.image || "") || "",
      category: modalItem.category,
      ingredients: updatedTrayFee === null ? modalItem.ingredients || "" : replaceTrayAddon(tags, updatedTrayFee).join(", "),
      limit: modalItem.limit || 0,
      in_stock: modalItem.inStock !== false,
      making_time: modalItem.makingTime || 0,
      is_featured: modalItem.isFeatured === true,
      images: (modalItem.images || [])
        .map((img) => getDisplayImage(String(img || "")))
        .filter((img): img is string => Boolean(img)),
      package_items: modalItem.packageItems || [],
    }
    try {
      const staff = await requireStaff()
      const table = staff.from("menu")
      const query = isNew ? table.insert(payload) : table.update(payload).eq("id", modalItem.id)
      const { error } = await query.select("id").single()
      if (error) throw error
      flash(isNew ? "تم النشر ✓" : "تم الحفظ ✓")
      closeModal()
      void loadItems()
      void mutate("/api/menu")
      void mutate("admin-banner-menu", undefined, { revalidate: true })
    } catch {
      setError("تعذر حفظ الصنف. تحقق من بيانات الصنف وتسجيل الدخول.")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    setDeleting(id)
    try {
      const staff = await requireStaff()
      const { error } = await staff.from("menu").delete().eq("id", id).select("id").single()
      if (error) throw error
      flash("تم الحذف")
      setItems(prev => prev.filter(item => item.id !== id))
      void mutate("/api/menu")
      void mutate("admin-banner-menu", undefined, { revalidate: true })
    } catch {
      setError("تعذر حذف الصنف")
    } finally {
      setDeleting(null)
      setDeleteConfirm(null)
    }
  }

  function addIngredient(val: string) {
    const trimmed = val.trim()
    if (!trimmed) return
    const current = (modalItem?.ingredients || "").split(",").map(t => t.trim()).filter(Boolean)
    if (!current.includes(trimmed)) {
      setModalItem(p => p ? { ...p, ingredients: [...current, trimmed].join(", ") } : p)
    }
    setIngredientInput("")
  }

  const filtered = items.filter(item => {
    const matchSearch = item.name.includes(search) || item.nameEn.toLowerCase().includes(search.toLowerCase())
    const matchCat = filterCategory === "all" || item.category === filterCategory
    return matchSearch && matchCat
  })

  const bestSellerItems = useMemo(
    () => getBestSellerCandidates(items, bestSellerOrderIds),
    [items, bestSellerOrderIds]
  )

  async function moveBestSeller(itemId: string, direction: "up" | "down") {
    const currentIds = bestSellerItems.map((item) => item.id)
    const fromIndex = currentIds.indexOf(itemId)
    if (fromIndex === -1) return

    const toIndex = direction === "up" ? fromIndex - 1 : fromIndex + 1
    if (toIndex < 0 || toIndex >= currentIds.length) return

    const nextIds = [...currentIds]
    ;[nextIds[fromIndex], nextIds[toIndex]] = [nextIds[toIndex], nextIds[fromIndex]]
    await saveOrder(nextIds)
    flash("تم تحديث ترتيب صفحة الأكثر طلبًا")
  }

  const tags = (modalItem?.ingredients || "").split(",").map(t => t.trim()).filter(Boolean)
  const category = modalItem?.category ?? ""
  const trayAddons = tags.filter((option) => getTrayAddonPrice(option) > 0)
  const showTrayFee = trayAddons.length <= 1 && (category === "stuffed_dates" || category === "trays") &&
    !isTraySizeVariantItem({ category, limit: modalItem?.limit, ingredients: tags })
  const savedTrayFee = trayAddons.length === 1 ? getTrayAddonPrice(trayAddons[0]) : null
  const trayFeeValue = trayFeeInput ?? (savedTrayFee?.toString() ?? "")
  const trayFeePreview = parseTrayAddonAmount(trayFeeValue)
  const visibleOptions = tags.map((tag, index) => ({ tag, index }))
    .filter(({ tag }) => !showTrayFee || !getTrayAddonPrice(tag))
  const modalMainImage = getDisplayImage(modalItem?.image || "")

  return (
    <main className="min-h-screen bg-admin-bg overflow-x-hidden">

      {/* Toolbar */}
      <div className="sticky top-0 z-40 bg-admin-header border-b border-admin-border-soft">
        <div className="flex items-center justify-between gap-3 px-4 py-3 md:px-6">
          <p className="text-sm text-admin-muted">{items.length} {"\u0635\u0646\u0641"}</p>
          <button
            type="button"
            onClick={() => openModal({ ...EMPTY_ITEM }, true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-admin-ink text-white rounded-full font-medium text-sm active:scale-95 transition-transform flex-shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span dir="rtl">{"\u0625\u0636\u0627\u0641\u0629"}</span>
          </button>
        </div>

        {/* Search + filter */}
        <div className="flex gap-2 px-4 pb-3 md:px-6">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-admin-muted" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={"\u0628\u062d\u062b..."}
              dir="rtl"
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-admin-bg text-base focus:outline-none"
            />
          </div>
          <div className="relative flex-shrink-0">
            <select
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value)}
              dir="rtl"
              className="appearance-none ps-3 pe-7 py-2.5 rounded-xl bg-admin-bg text-base focus:outline-none cursor-pointer max-w-[160px]"
            >
              <option value="all">{"\u0627\u0644\u0643\u0644"}</option>
              {categoryOptions.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute end-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-admin-muted pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Toast */}
      {successMsg && (
        <div className="fixed top-4 end-4 start-4 z-50 p-4 bg-green-700 text-white rounded-2xl shadow-xl flex items-center gap-2">
          <Check className="h-5 w-5 flex-shrink-0" />
          <span className="font-medium" dir="rtl">{successMsg}</span>
        </div>
      )}

      <div className="w-full max-w-full p-4 pb-32 overflow-x-hidden space-y-4">
        <section className="bg-white rounded-2xl p-4 shadow-sm" dir="rtl">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="text-start">
              <h2 className="font-bold text-base">ترتيب صفحة الأكثر طلبًا</h2>
              <p className="text-xs text-admin-muted mt-1">غيّر مكان الأصناف في صفحة الأكثر طلبًا باستخدام الأسهم</p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-yellow-100 text-yellow-700 flex items-center justify-center flex-shrink-0">
              <Star className="h-4 w-4 fill-yellow-500" />
            </div>
          </div>

          {bestSellerOrderLoading ? (
            <div className="flex items-center justify-center py-6 text-sm text-admin-muted">
              <Loader2 className="h-4 w-4 animate-spin me-2" />
              جاري تحميل الترتيب...
            </div>
          ) : bestSellerItems.length === 0 ? (
            <div className="rounded-2xl bg-admin-bg px-4 py-5 text-sm text-admin-muted text-center">
              لا توجد أصناف مفعلة في صفحة الأكثر طلبًا
            </div>
          ) : (
            <div className="space-y-2">
              {bestSellerItems.map((item, index) => {
                const imageSrc = getDisplayImage(item.image)
                return (
                  <div key={`featured-order-${item.id}`} className="flex items-center gap-3 rounded-2xl bg-admin-bg p-3">
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => moveBestSeller(item.id, "up")}
                        disabled={index === 0}
                        className="w-9 h-9 rounded-xl bg-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-transform"
                        aria-label="نقل للأعلى"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBestSeller(item.id, "down")}
                        disabled={index === bestSellerItems.length - 1}
                        className="w-9 h-9 rounded-xl bg-white flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-transform"
                        aria-label="نقل للأسفل"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex-1 min-w-0 text-start">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-admin-muted">#{index + 1}</span>
                        <p className="font-semibold text-sm truncate">{item.name}</p>
                      </div>
                      <p className="text-xs text-admin-muted truncate mt-1">
                        {categoryOptions.find((category) => category.value === item.category)?.label || item.category}
                      </p>
                    </div>

                    <div className="relative w-12 h-12 rounded-xl bg-white overflow-hidden flex-shrink-0">
                      {imageSrc ? (
                        <Image
                          src={imageSrc}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <ImageIcon className="h-4 w-4 text-gray-300" />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>

      {/* Items list */}
      <div className="w-full max-w-full overflow-x-hidden">
        {loading ? (
          <div className="grid w-full gap-3">
            {[1,2,3,4].map(i => (
              <div key={i} className="bg-white rounded-2xl p-4 flex gap-3 animate-pulse">
                <div className="w-16 h-16 rounded-xl bg-admin-bg flex-shrink-0" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-admin-bg rounded w-1/2" />
                  <div className="h-3 bg-admin-bg rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-admin-muted">
            <ImageIcon className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p dir="rtl">لا توجد أصناف</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {filtered.map((item, idx) => {
              const imgSrc = getDisplayImage(item.image)
              return (
                <div key={`${item.id}-${idx}`} className="w-full max-w-full bg-white rounded-2xl p-3 flex items-center gap-3 shadow-sm overflow-hidden">

                  {/* Image */}
                  <div className="relative w-20 h-20 rounded-2xl bg-admin-bg overflow-hidden flex-shrink-0">
                    {imgSrc
                      ? <Image
                          src={imgSrc}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      : <div className="absolute inset-0 flex items-center justify-center"><ImageIcon className="h-6 w-6 text-gray-300" /></div>
                    }
                    {item.isFeatured && (
                      <div className="absolute top-1 start-1 w-5 h-5 bg-yellow-400 rounded-full flex items-center justify-center">
                        <Star className="h-2.5 w-2.5 fill-yellow-900 text-yellow-900" />
                      </div>
                    )}
                    {!item.inStock && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-2xl">
                        <span className="text-white text-[9px] font-bold">نفذ</span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <button
                    type="button"
                    onClick={() => openModal({ ...item }, false)}
                    className="flex-1 min-w-0 text-start bg-transparent border-0 p-0 m-0 cursor-pointer"
                    dir="rtl"
                  >
                    <p className="font-bold text-sm truncate">{item.name}</p>
                    {item.nameEn && <p className="text-xs text-admin-muted truncate">{item.nameEn}</p>}
                    <p className="text-sm font-bold mt-0.5">
                      <PriceWithRiyalLogo value={item.price} />
                    </p>
                    <p className="text-xs text-admin-muted truncate">{categoryOptions.find(c => c.value === item.category)?.label || item.category}</p>
                  </button>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openModal({ ...item }, false)
                      }}
                      className="w-10 h-10 rounded-xl bg-admin-bg flex items-center justify-center active:scale-95 transition-transform"
                    >
                      <Pencil className="h-4 w-4 text-admin-muted" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteConfirm(item.id)
                      }}
                      className="w-10 h-10 rounded-xl bg-admin-bg flex items-center justify-center active:scale-95 transition-transform"
                    >
                      {deleting === item.id
                        ? <Loader2 className="h-4 w-4 animate-spin text-red-500" />
                        : <Trash2 className="h-4 w-4 text-red-500" />
                      }
                    </button>
                  </div>

                </div>
              )
            })}
          </div>
        )}
      </div>
      </div>

      {/* Delete confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6" dir="rtl">
            <h3 className="text-lg font-bold text-center mb-2">تأكيد الحذف</h3>
            <p className="text-sm text-admin-muted text-center mb-6">هل أنت متأكد من حذف هذا الصنف؟</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 py-3.5 rounded-2xl bg-admin-bg font-medium active:scale-95 transition-transform">إلغاء</button>
              <button onClick={() => handleDelete(deleteConfirm)} className="flex-1 py-3.5 rounded-2xl bg-red-500 text-white font-medium active:scale-95 transition-transform">حذف</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit / Add Modal */}
      {modalItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={(e) => e.target === e.currentTarget && !busy && closeModal()}>
          <div
            className="w-full bg-white rounded-t-3xl flex flex-col"
            style={{ maxHeight: "92dvh", height: "92dvh" }}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-admin-border-soft flex-shrink-0">
              <button disabled={busy} onClick={closeModal} className="w-11 h-11 rounded-full bg-admin-bg flex items-center justify-center active:scale-95 transition-transform">
                <X className="h-5 w-5" />
              </button>
              <h2 className="text-base font-bold" dir="rtl">{isNew ? "إضافة صنف" : "تعديل الصنف"}</h2>
              <button
                onClick={handleSave}
                disabled={busy}
                className="flex items-center gap-2 px-5 py-3 bg-admin-ink text-white rounded-full text-sm font-medium disabled:opacity-50 active:scale-95 transition-transform"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span dir="rtl">{isNew ? "نشر" : "حفظ"}</span>
              </button>
            </div>

            {/* Modal body */}
            <div
              className="flex-1 overflow-y-auto px-5 py-4 space-y-5 touch-pan-y"
              style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain", touchAction: "pan-y" }}
            >
              {error && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl text-center" dir="rtl">{error}</div>
              )}

              {/* Main Image */}
              <div>
                <label className="block text-sm font-semibold mb-2 text-start" dir="rtl">الصورة الرئيسية</label>
                <div className="flex items-center gap-3">
                  <div className="relative w-24 h-24 rounded-2xl bg-admin-bg flex items-center justify-center overflow-hidden flex-shrink-0">
                    {modalMainImage
                      ? <Image
                          src={modalMainImage}
                          alt="preview"
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      : <ImageIcon className="h-7 w-7 text-gray-300" />
                    }
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={busy}
                      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-admin-border-soft text-sm active:scale-95 transition-transform"
                    >
                      {imageUploading
                        ? <><Loader2 className="h-4 w-4 animate-spin" /> جاري الرفع...</>
                        : <><Upload className="h-4 w-4" /> رفع صورة</>
                      }
                    </button>
                    <input
                      value={modalItem.image || ""}
                      onChange={e => setModalItem(p => p ? { ...p, image: e.target.value } : p)}
                      placeholder="أو الصق رابط الصورة"
                      dir="ltr"
                      className="w-full px-3 py-2.5 rounded-xl bg-admin-bg text-base focus:outline-none text-start"
                    />
                  </div>
                </div>
                <input ref={fileInputRef} disabled={busy} type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => handleUpload(e, false)} className="hidden" />
              </div>

              {/* Arabic Name */}
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">الاسم بالعربي <span className="text-red-500">*</span></label>
                <input
                  value={modalItem.name || ""}
                  onChange={e => setModalItem(p => p ? { ...p, name: e.target.value } : p)}
                  placeholder="مثال: سمبوسة جبن"
                  dir="rtl"
                  className="w-full px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-start text-base" style={{fontSize: "16px"}}
                />
              </div>

              {/* English Name */}
              <div>
                <label className="block text-sm font-semibold mb-1.5">English Name</label>
                <input
                  value={modalItem.nameEn || ""}
                  onChange={e => setModalItem(p => p ? { ...p, nameEn: e.target.value } : p)}
                  placeholder="e.g. Cheese Samboosa"
                  dir="ltr"
                  className="w-full px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-start text-base" style={{fontSize: "16px"}}
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">الوصف</label>
                <textarea
                  value={modalItem.description || ""}
                  onChange={e => setModalItem(p => p ? { ...p, description: e.target.value } : p)}
                  placeholder="وصف الصنف"
                  rows={2}
                  dir="rtl"
                  className="w-full px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-start resize-none text-base" style={{fontSize: "16px"}}
                />
              </div>

              {/* Price + Limit */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">السعر <span className="text-red-500">*</span></label>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    value={modalItem.price || ""}
                    onChange={e => setModalItem(p => p ? { ...p, price: Number(e.target.value) } : p)}
                    placeholder="0"
                    className="w-full px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-center text-base" style={{fontSize: "16px"}}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">حد الاختيار</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={modalItem.limit || ""}
                    onChange={e => setModalItem(p => p ? { ...p, limit: Number(e.target.value) } : p)}
                    placeholder="0"
                    className="w-full px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-center text-base" style={{fontSize: "16px"}}
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">الفئة <span className="text-red-500">*</span></label>
                <div className="relative">
                  <select
                    value={modalItem.category || ""}
                    onChange={e => setModalItem(p => p ? { ...p, category: e.target.value } : p)}
                    dir="rtl"
                    className="w-full appearance-none px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-start cursor-pointer text-base" style={{fontSize: "16px"}}
                  >
                    <option value="">اختر الفئة</option>
                    {modalItem.category && !categoryOptions.some(c => c.value === modalItem.category) && (
                      <option value={modalItem.category}>{modalItem.category}</option>
                    )}
                    {categoryOptions.filter(c => c.visible || c.value === modalItem.category).map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute end-4 top-1/2 -translate-y-1/2 h-4 w-4 text-admin-muted pointer-events-none" />
                </div>
              </div>

              {/* Toggles row: In Stock + Best Seller */}
              <div className="space-y-3">
                {/* In Stock */}
                <div className="flex items-center justify-between p-4 bg-admin-bg rounded-2xl">
                  <div dir="rtl">
                    <p className="font-semibold text-sm">متوفر في المخزون</p>
                    <p className="text-xs text-admin-muted mt-0.5">إيقاف يخفي الصنف من القائمة</p>
                  </div>
                  <button
                    onClick={() => setModalItem(p => p ? { ...p, inStock: !(p.inStock !== false) } : p)}
                    className={`w-14 h-8 rounded-full transition-colors relative flex-shrink-0 me-3 ${modalItem.inStock !== false ? "bg-admin-ink" : "bg-gray-300"}`}
                  >
                    <span className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-all duration-200 ${modalItem.inStock !== false ? "end-7" : "end-1"}`} />
                  </button>
                </div>

                {/* Best Sellers Page */}
                <div className="flex items-center justify-between p-4 bg-admin-bg rounded-2xl">
                  <div dir="rtl">
                    <p className="font-semibold text-sm">⭐ صفحة الأكثر طلبًا</p>
                    <p className="text-xs text-admin-muted mt-0.5">فعّل هذا الخيار ليظهر الصنف في صفحة الأكثر طلبًا</p>
                  </div>
                  <button
                    onClick={() => setModalItem(p => p ? { ...p, isFeatured: !p.isFeatured } : p)}
                    className={`w-14 h-8 rounded-full transition-colors relative flex-shrink-0 me-3 ${modalItem.isFeatured ? "bg-yellow-400" : "bg-gray-300"}`}
                  >
                    <span className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-all duration-200 ${modalItem.isFeatured ? "end-7" : "end-1"}`} />
                  </button>
                </div>
              </div>

              {/* Making Time */}
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">⏱️ وقت التحضير</label>
                <div className="relative">
                  <select
                    value={modalItem.makingTime || 0}
                    onChange={(e) => setModalItem((p) => p ? { ...p, makingTime: Number(e.target.value) } : p)}
                    className="w-full appearance-none px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-start text-base cursor-pointer" style={{fontSize: "16px"}}
                    dir="rtl"
                  >
                    <option value={0}>بدون وقت تحضير (فوري)</option>
                    <option value={30}>30 دقيقة</option>
                    <option value={60}>1 ساعة</option>
                    <option value={90}>1.5 ساعة</option>
                    <option value={120}>2 ساعة</option>
                    <option value={180}>3 ساعات</option>
                    <option value={240}>4 ساعات</option>
                    <option value={360}>6 ساعات</option>
                    <option value={720}>12 ساعة</option>
                    <option value={1440}>24 ساعة (يوم كامل)</option>
                  </select>
                  <ChevronDown className="absolute end-4 top-1/2 -translate-y-1/2 h-4 w-4 text-admin-muted pointer-events-none" />
                </div>
                <p className="text-xs text-admin-muted mt-1 text-start" dir="rtl">يحدد أقرب موعد توصيل متاح للعميل</p>
              </div>

              {/* Gallery Images */}
              <div dir="rtl">
                <p className="font-semibold text-sm mb-2">🖼️ صور إضافية (جاليري)</p>
                <div className="flex gap-2 flex-wrap mb-2">
                  {(modalItem.images || []).map((url, idx) => {
                    const gallerySrc = getDisplayImage(String(url || ""))
                    if (!gallerySrc) return null
                    return (
                      <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden bg-admin-bg flex-shrink-0">
                        <Image
                          src={gallerySrc}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                        <button
                          onClick={() => setModalItem(prev => prev ? ({ ...prev, images: (prev.images || []).filter((_, i) => i !== idx) }) : prev)}
                          className="absolute top-0.5 start-0.5 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center text-xs"
                        >
                          ×
                        </button>
                      </div>
                    )
                  })}
                  <label className="w-16 h-16 rounded-xl border-2 border-dashed border-admin-border-soft flex flex-col items-center justify-center cursor-pointer hover:border-gray-400 transition-colors flex-shrink-0">
                    {galleryUploading
                      ? <Loader2 className="h-5 w-5 animate-spin text-admin-muted" />
                      : <><Upload className="h-4 w-4 text-admin-muted" /><span className="text-[10px] text-admin-muted mt-0.5">إضافة</span></>
                    }
                    <input disabled={busy} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={e => handleUpload(e, true)} className="hidden" />
                  </label>
                </div>
                <p className="text-xs text-admin-muted">يمكنك إضافة أكثر من صورة — ستظهر في معرض المنتج</p>
              </div>

              {showTrayFee ? (
                <div className="rounded-2xl border border-admin-border-soft p-4">
                  <label htmlFor="admin-tray-fee" className="mb-1.5 block text-sm font-semibold">
                    رسوم الصينية الاختيارية
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      id="admin-tray-fee"
                      type="text"
                      inputMode="decimal"
                      dir="ltr"
                      value={trayFeeValue}
                      onChange={(event) => { setTrayFeeInput(event.target.value); setError(null) }}
                      placeholder="50"
                      aria-describedby="admin-tray-fee-help"
                      aria-invalid={trayFeePreview === null}
                      className="min-h-12 w-28 rounded-xl bg-admin-bg px-3 text-center text-base focus-visible:outline focus-visible:outline-2"
                    />
                    <span className="text-sm text-admin-muted">ر.س</span>
                  </div>
                  <p id="admin-tray-fee-help" className="mt-2 text-xs text-admin-muted">
                    اترك الحقل فارغًا لإزالة خيار الصينية.
                  </p>
                  {trayFeePreview !== null && trayFeePreview > 0 && (modalItem.price ?? 0) > 0 ? (
                    <p className="mt-2 flex flex-wrap items-center gap-1 text-sm font-semibold" aria-live="polite">
                      السعر مع الصينية
                      <PriceWithRiyalLogo value={(modalItem.price ?? 0) + trayFeePreview} />
                    </p>
                  ) : null}
                </div>
              ) : null}

              {/* Options / Ingredients */}
              <div>
                <label className="block text-sm font-semibold mb-1.5 text-start" dir="rtl">الخيارات / المكونات</label>
                {visibleOptions.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3 p-3 bg-admin-bg rounded-2xl">
                    {visibleOptions.map(({ tag, index }) => (
                      <span key={index} className="flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full text-sm border border-admin-border-soft shadow-sm" dir="rtl">
                        {tag}
                        <button
                          onClick={() => {
                            const newTags = tags.filter((_, idx) => idx !== index)
                            setModalItem(p => p ? { ...p, ingredients: newTags.join(", ") } : p)
                          }}
                          className="w-5 h-5 rounded-full bg-admin-bg flex items-center justify-center active:bg-red-100 flex-shrink-0"
                        >
                          <X className="h-3 w-3 text-admin-muted" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={ingredientInput}
                    onChange={e => setIngredientInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addIngredient(ingredientInput) } }}
                    placeholder="Example: Small (84 pcs)::300"
                    dir="rtl"
                    className="flex-1 px-4 py-3.5 rounded-2xl bg-admin-bg focus:outline-none text-start text-base" style={{fontSize: "16px"}}
                  />
                  <button
                    onClick={() => addIngredient(ingredientInput)}
                    className="w-12 h-12 rounded-2xl bg-admin-ink text-white flex items-center justify-center flex-shrink-0 active:scale-95 transition-transform"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
                <p className="text-xs text-admin-muted mt-1.5 text-start" dir="rtl">Type option then press Enter or +</p>
                <p className="text-[11px] text-admin-muted mt-1 text-start" dir="rtl">
                  For size pricing use: <span dir="ltr">Option Name::Price</span> e.g.
                  <span className="mx-1" dir="ltr">L (200 pcs)::500</span>
                </p>
              </div>


              {/* ── PACKAGE MODE (باقات العيد only) ── */}
              {modalItem.category === "eid" && (
                <div dir="rtl" className="border-2 border-yellow-300 bg-yellow-50 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🎁</span>
                    <p className="font-black text-base text-[#1e293b]">إعداد الباقة</p>
                    <span className="text-xs bg-yellow-400 text-yellow-900 font-bold px-2 py-0.5 rounded-full ms-auto">باقة عيد</span>
                  </div>

                  {/* Hint */}
                  <div className="bg-white rounded-xl p-3 text-xs text-admin-muted space-y-1">
                    <p>• <strong>حد الاختيار</strong> أعلاه = عدد السخانات (4 أو 6)</p>
                    <p>• أضف بلاتر الاجبان كـ "مشمول" أدناه</p>
                  </div>

                  {/* Current package items */}
                  {(modalItem.packageItems || []).length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-admin-muted">محتويات الباقة الحالية:</p>
                      {(modalItem.packageItems || []).map((pkg, i) => (
                        <div key={i} className="flex items-center gap-2 p-3 bg-white rounded-xl border border-admin-border-soft">
                          <button
                            onClick={() => setModalItem(p => p ? { ...p, packageItems: (p.packageItems || []).filter((_, idx) => idx !== i) } : p)}
                            className="w-6 h-6 rounded-full bg-red-100 text-red-500 flex items-center justify-center text-sm flex-shrink-0 active:scale-95"
                          >×</button>
                          <div className="flex-1 text-start">
                            <p className="font-semibold text-sm">{pkg.label}</p>
                          </div>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${pkg.included ? "bg-yellow-100 text-yellow-700" : "bg-admin-bg text-admin-muted"}`}>
                            {pkg.included ? "مشمول" : `${pkg.quantity} قطعة`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add item */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-admin-muted">إضافة عنصر:</p>
                    <input
                      value={pkgLabelInput}
                      onChange={e => setPkgLabelInput(e.target.value)}
                      placeholder="مثال: بلاتر الاجبان"
                      dir="rtl"
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-admin-border-soft text-sm focus:outline-none text-start"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={1}
                        value={pkgQtyInput}
                        onChange={e => setPkgQtyInput(Number(e.target.value))}
                        className="w-20 px-3 py-2.5 rounded-xl bg-white border border-admin-border-soft text-sm focus:outline-none text-center"
                      />
                      <button
                        onClick={() => {
                          if (!pkgLabelInput.trim()) return
                          setModalItem(p => p ? { ...p, packageItems: [...(p.packageItems || []), { label: pkgLabelInput.trim(), quantity: pkgQtyInput }] } : p)
                          setPkgLabelInput("")
                          setPkgQtyInput(1)
                        }}
                        className="flex-1 py-2.5 bg-[#1e293b] text-white rounded-xl text-sm font-medium active:scale-95"
                      >+ إضافة بعدد</button>
                    </div>
                    <button
                      onClick={() => {
                        if (!pkgLabelInput.trim()) return
                        setModalItem(p => p ? { ...p, packageItems: [...(p.packageItems || []), { label: pkgLabelInput.trim(), quantity: 1, included: true }] } : p)
                        setPkgLabelInput("")
                      }}
                      className="w-full py-2.5 bg-yellow-400 text-yellow-900 rounded-xl text-sm font-bold active:scale-95"
                    >⭐ إضافة كـ "مشمول"</button>
                  </div>
                </div>
              )}

              <div style={{ height: "calc(2rem + env(safe-area-inset-bottom))" }} />
            </div>
          </div>
        </div>
      )}

    </main>
  )
}

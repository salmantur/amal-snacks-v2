"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { normalizeCategories, type Category } from "@/lib/storefront-categories"

export type { Category } from "@/lib/storefront-categories"

export function useCategories(initialCategories?: Category[]) {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const hasInitialCategories = initialCategories !== undefined

  useEffect(() => {
    if (hasInitialCategories) return
    let cancelled = false

    createClient()
      .from("categories")
      .select("*")
      .order("sort_order")
      .then(({ data, error }) => {
        if (cancelled) return
        setCategories(normalizeCategories(error ? null : data))
        setLoading(false)
      })

    return () => { cancelled = true }
  }, [hasInitialCategories])

  return { categories: initialCategories ?? categories, loading: !hasInitialCategories && loading }
}

export async function saveCategory(cat: Omit<Category, "sections">): Promise<void> {
  const supabase = createClient()
  await supabase.from("categories").upsert(
    {
      id: cat.id,
      label: cat.label,
      db_categories: cat.dbCategories,
      is_visible: cat.isVisible,
      sort_order: cat.sortOrder,
      is_custom: cat.isCustom,
    },
    { onConflict: "id" },
  )
}

export async function deleteCategory(id: string): Promise<void> {
  const supabase = createClient()
  await supabase.from("categories").delete().eq("id", id)
}

export async function updateCategoryVisibility(
  id: string,
  isVisible: boolean,
): Promise<void> {
  const supabase = createClient()
  await supabase.from("categories").update({ is_visible: isVisible }).eq("id", id)
}

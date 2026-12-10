import { categories as hardcodedCategories } from "@/lib/data"
import { decodePossibleMojibake } from "@/lib/text"

export interface Category {
  id: string
  label: string
  dbCategories: string[]
  isVisible: boolean
  sortOrder: number
  isCustom: boolean
  sections?: { dbCategory: string; label: string }[]
}

const SECTIONS_CONFIG: Record<string, { dbCategory: string; label: string }[]> = {
  platters_breakfast: [
    { dbCategory: "platters", label: "البلاترات" },
    { dbCategory: "breakfast_heaters", label: "سخانات الفطور" },
  ],
}

function normalizeSections(sections?: { dbCategory: string; label: string }[]) {
  return sections?.map((section) => ({
    ...section,
    label: decodePossibleMojibake(section.label),
  }))
}

interface CategoryRow {
  id: string
  label: string
  db_categories: string[]
  is_visible: boolean
  sort_order: number
  is_custom: boolean
}

export function normalizeCategories(rows: CategoryRow[] | null): Category[] {
  if (rows?.length) {
    return rows.map((row) => ({
      id: row.id,
      label: decodePossibleMojibake(row.label),
      dbCategories: row.db_categories,
      isVisible: row.is_visible,
      sortOrder: row.sort_order,
      isCustom: row.is_custom,
      sections: normalizeSections(SECTIONS_CONFIG[row.id]),
    }))
  }

  return hardcodedCategories.map((category, i) => ({
    id: category.id,
    label: decodePossibleMojibake(category.label),
    dbCategories: category.dbCategories,
    isVisible: true,
    sortOrder: i + 1,
    isCustom: false,
    sections: normalizeSections(category.sections),
  }))
}

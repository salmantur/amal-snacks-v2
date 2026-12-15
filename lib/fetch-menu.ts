import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import type { MenuItem } from "@/components/cart-provider"
import { getSupabaseConfig } from "@/lib/supabase/config"

export async function fetchMenuItems(client?: SupabaseClient): Promise<{ data: MenuItem[]; error: string | null }> {
  try {
    const { url, publishableKey } = getSupabaseConfig()
    const supabase = client ?? createClient(url, publishableKey)

    const { data, error } = await supabase.from("menu").select("*")

    if (error) {
      console.error("Unable to load menu from Supabase", { code: error.code })
      return { error: "Unable to load menu", data: [] }
    }

    if (!data) {
      return { error: "No items found in menu table", data: [] }
    }

    const items: MenuItem[] = data.map((item: Record<string, unknown>) => {
      let imageValue = String(item.image || item.img || item.image_url || item.photo || item.picture || "")

      if (imageValue.includes(",")) {
        imageValue = imageValue.split(",")[0].trim()
      }

      if (imageValue && !imageValue.startsWith("http")) {
        imageValue = `${url}/storage/v1/object/public/Menu/${imageValue}`
      }

      let ingredients: string[] = []
      const ingredientsRaw = item.ingredients
      if (ingredientsRaw) {
        if (typeof ingredientsRaw === "string") {
          ingredients = ingredientsRaw.split(",").map((s: string) => s.trim()).filter(Boolean)
        } else if (Array.isArray(ingredientsRaw)) {
          ingredients = ingredientsRaw.map(String)
        }
      }

      return {
        id: String(item.id),
        name: String(item.name || ""),
        nameEn: String(item.name_en || ""),
        description: String(item.description || ""),
        price: Number(item.price) || 0,
        image: imageValue,
        category: String(item.category || ""),
        ingredients,
        limit: Number(item.limit) || 0,
        inStock: item.in_stock !== false,
        makingTime: Number(item.making_time) || 0,
        isFeatured: item.is_featured === true,
        images: Array.isArray(item.images) ? item.images : [],
        packageItems: Array.isArray(item.package_items) ? item.package_items : undefined,
      }
    })

    return { data: items, error: null }
  } catch (err) {
    console.error("Unable to load menu", err instanceof Error ? err.name : "Unknown error")
    return { error: "Unable to load menu", data: [] }
  }
}

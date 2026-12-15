import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { FeaturedBanner } from "@/components/featured-banner"
import { getAppleVariationTheme } from "@/components/home-apple-variations"
import { activeBanner, DEFAULT_BANNER, normalizeStore } from "@/lib/banner"

vi.mock("next/image", () => ({
  default: ({ src, alt, style }: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} style={style} />
  ),
}))

const item = { id: "42", name: "فطائر", description: "", image: "/product.webp", price: 35, category: "seasonal" }
const config = { ...DEFAULT_BANNER, featured_product_id: item.id, cta: "شاهد المنتج", headline: "جديدنا", show_price: true }

describe("featured product", () => {
  it("keeps drafts out of storefront settings and falls back on removal", () => {
    expect(activeBanner({ published: DEFAULT_BANNER, draft: config }).featured_product_id).toBeNull()
    expect(activeBanner({ published: config, draft: DEFAULT_BANNER }).featured_product_id).toBe(item.id)
    expect(activeBanner({ published: { ...config, featured_product_id: null } }).featured_product_id).toBeNull()
  })

  it.each(["mobile", "desktop"] as const)("restores the Atelier promo after a text-only reload in %s", preview => {
    const published = { ...config, product_subtitle: "طازج يوميًا", promo_url: "/promo.webp", hide_photo: true }
    const saved = activeBanner(normalizeStore(JSON.parse(JSON.stringify({ published }))))
    const props = { item, preview, theme: getAppleVariationTheme("atelier") }
    const { rerender } = render(<FeaturedBanner {...props} config={saved} />)
    expect(screen.queryByRole("img")).toBeNull()
    expect(screen.getByRole("heading")).toHaveTextContent(config.headline)
    expect(screen.getByText(published.product_subtitle)).toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(1)
    expect(screen.getByRole("button")).toHaveTextContent(config.cta)
    rerender(<FeaturedBanner {...props} config={{ ...saved, hide_photo: false }} />)
    expect(screen.getByRole("img")).toHaveAttribute("src", published.promo_url)
  })

  it.each(["hero", "hero-bar", "hero-full", "hero-full-bar", "story", "atelier"] as const)(
    "opens the original product and uses the selected photo in %s", id => {
      const onOpen = vi.fn()
      const props = { item, onOpen, theme: getAppleVariationTheme(id) }
      const { rerender } = render(<FeaturedBanner {...props} config={config} />)
      expect(screen.getByRole("img")).toHaveAttribute("src", item.image)
      expect(screen.getByText("35")).toBeInTheDocument()
      rerender(<FeaturedBanner {...props} config={{ ...config, promo_url: "/promo.webp", image_scale: 150, image_position_x: 25 }} />)
      expect(screen.getByRole("img")).toHaveAttribute("src", "/promo.webp")
      expect(screen.getByRole("img")).toHaveStyle({ transform: "scale(1.5)", objectPosition: "25% 50%" })
      fireEvent.click(screen.getByRole("button", { name: config.cta }))
      expect(onOpen).toHaveBeenCalledWith(item)
      rerender(<FeaturedBanner {...props} config={{ ...config, show_price: false, hide_photo: true }} />)
      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.queryByText("35")).toBeNull()
      expect(screen.getByRole("heading")).toHaveTextContent(config.headline)
    }
  )
})

it.each(["hero", "hero-bar", "hero-full", "hero-full-bar", "story", "atelier"] as const)(
  "honors explicit image, text and hidden modes despite stale product flags in %s", id => {
    const theme = getAppleVariationTheme(id)
    const saved = { ...config, mode: "image" as const, hide_photo: true, full_design_mode: true,
      image_url: "/chosen.webp", promo_url: "/stale.webp", href: "/catering", text_color: "#1A1718", alignment: "end" as const }
    const { rerender, container } = render(<FeaturedBanner theme={theme} config={saved} />)
    expect(screen.getByRole("img")).toHaveAttribute("src", saved.image_url)
    expect(screen.getByRole("link")).toHaveAttribute("href", saved.href)
    expect(container.firstChild).toHaveStyle({ textAlign: "end", color: "#1A1718" })
    rerender(<FeaturedBanner theme={theme} item={item} config={{ ...saved, mode: "text" }} />)
    expect(screen.queryByRole("img")).toBeNull()
    expect(screen.queryByText("35")).toBeNull()
    rerender(<FeaturedBanner theme={theme} item={item} config={{ ...saved, mode: "hidden" }} />)
    expect(container).toBeEmptyDOMElement()
  }
)

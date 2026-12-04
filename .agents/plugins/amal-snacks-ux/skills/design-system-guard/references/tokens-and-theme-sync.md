# Token Reference & Theme Config Sync

## Locked Storefront Palette (Target Standard)

| Role | Hex | Suggested Token / Usage | Notes |
| :--- | :--- | :--- | :--- |
| Primary Canvas (60%) | `#FAF8F5` | `bg-canvas` / warm page background | Replaces stark `#ffffff` page backgrounds on redesigned storefront surfaces |
| Elevated Card / Input | `#FFFFFF` | `bg-surface` / card containers | Clean lift above `#FAF8F5` canvas |
| Soft Surface / Fee Strip | `#F2EDE4` | `bg-sand` / delivery fee strip, subtle pills | Warm neutral surface |
| Hairline Border / Divider | `#E5DFD6` | `border-line` / `1px` dividers | Low-noise warm hairline |
| Primary Ink (30%) | `#1A1718` | `text-ink` / `bg-ink` contrast anchors | Never put editable inputs inside `bg-ink` |
| Muted Secondary Ink | `#6B6566` | `text-muted` / helper copy, descriptions | 5.2:1 contrast on `#FAF8F5` (WCAG AA) |
| Primary Brand CTA (10%) | `#C23862` | `bg-berry` (hover `#9E294C`) | White text is WCAG AA compliant; primary CTAs only |
| Selected State Tint | `#FDF1F4` | `bg-blush` + `1.5px solid #C23862` | Selected cards, radio options, active tabs |
| Semantic Success | `#2E6F52` | `text-success`, tint `#EEF6F2` | Promo applied, nearest slot chip, confirmation |

## Live CSS Variables vs. Runtime `app_settings` Override

`hooks/use-theme-config.ts` fetches row `theme_colors` from Supabase `app_settings`, caches it to `localStorage["amal_theme_colors"]`, and calls `applyTheme()` which writes inline CSS custom properties onto `document.documentElement`:

- `--primary`, `--primary-foreground`, `--ring` (converted via `hexToHsl`)
- `--secondary`, `--secondary-foreground`, `--accent`, `--accent-foreground`
- `--destructive`, `--destructive-foreground`
- `--checkout-green` (hex)
- `--background`, `--card` (HSL)
- `--bar-background` (hex), `--muted`, `--amal-grey` (HSL)
- `--item-card-bg`, `--item-card-title`, `--item-card-desc`, `--item-card-price` (hex)

> **Critical Trap**: Editing `:root` defaults in `app/globals.css` alone will appear to work on a clean local build, **then get overwritten in production** by whatever is stored in `app_settings.theme_colors` or cached in returning shoppers' `localStorage["amal_theme_colors"]`.
>
> When migrating storefront sections to the locked palette:
> 1. Define dedicated semantic tokens (or update `DEFAULT_THEME` + `app/layout.tsx` preload script + admin `/admin/appearance` presets) deliberately.
> 2. Decide explicitly whether a redesigned token should be admin-overridable (`ThemeEditor`) or locked to brand tokens.

## Admin Editorial Palette (`app/globals.css`)

Do not overwrite these with storefront berry/warm canvas tokens:
- `--admin-bg: #f7f6f4`
- `--admin-header: #eeeeea`
- `--admin-ink: #111827`
- `--admin-muted: #6b7280`, `--admin-muted-2: #9ca3af`, `--admin-muted-3: #c1c5cb`
- `--admin-border: rgba(17, 24, 39, 0.1)`, `--admin-border-soft: rgba(17, 24, 39, 0.06)`
- `--admin-delivery: #0d9488` (`--admin-delivery-tint: #e6f7f5`)
- `--admin-pickup: #4f46e5` (`--admin-pickup-tint: #eef0fd`)
- `--admin-urgent: #e11d48`
- `--admin-window: #7c5e10` (`--admin-window-tint: #fdf6e3`)

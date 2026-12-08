---
name: design-system-guard
description: >-
  Use this skill when designing, reviewing, or modifying colors, Tailwind tokens, typography,
  spacing, corners, cards, dark surfaces, or /admin/appearance theme editors for amalsnacks.com.
---

# Amal Snacks Design System Guard

Enforce visual consistency, WCAG AA contrast, and token synchronization across both the **Customer Storefront** and the **/admin Editorial Workspace**.

Read [tokens-and-theme-sync.md](./references/tokens-and-theme-sync.md) for the exact CSS variable map and 4-file sync checklist.

## Design System Rules

### 1. Strict Surface Separation
- **Storefront** (`/`, `/product/[id]`, `/catering*`, `/checkout`, `/confirmation`): Locked warm **60-30-10** palette:
  - **60% Canvas & Surfaces**: Canvas `#FAF8F5`, Elevated Cards/Inputs `#FFFFFF`, Soft Sand/Fee Strips `#F2EDE4`, Hairline Borders `#E5DFD6`.
  - **30% Ink**: Primary Ink `#1A1718`, Muted Ink `#6B6566` (5.2:1 contrast on `#FAF8F5`).
  - **10% Brand Accent**: Solid Berry `#C23862` (hover `#9E294C`, WCAG AA with `#FFFFFF`) **strictly for primary CTAs**.
  - **Selected State**: Blush `#FDF1F4` with a `1.5px` `#C23862` border — never solid berry on selected tabs/cards so they never compete with the primary CTA.
  - **Semantic Success**: `#2E6F52` (soft tint `#EEF6F2`) for promos, applied coupons, and nearest available slot badges.
- **Admin Workspace** (`/admin/*`): Preserve the distinct editorial tokens (`--admin-bg: #f7f6f4`, `--admin-header: #eeeeea`, `--admin-ink: #111827`, `--admin-delivery: #0d9488`, `--admin-pickup: #4f46e5`, `--admin-urgent: #e11d48`, `--admin-window: #7c5e10`).

### 2. Typography Pairing
- Headings (`h1`–`h6`): `Thmanyah Serif Text` (`--font-thmanyah-serif-text`, fallback `--font-tajawal`).
- Body & UI Controls: `Thmanyah Sans` (`--font-thmanyah-sans`, fallback `--font-tajawal`).
- Admin Tabular Metadata: `IBM Plex Mono` (`--font-ibm-plex-mono`, class `font-admin-mono`).
- Arabic readability: `:lang(ar)` keeps `letter-spacing: 0` and generous line-height (`1.65`). Never add unrequested Google/local fonts.

### 3. Spatial Rhythm & Geometry
- **8pt Spatial System**: `px-4` (16px) mobile page padding, `p-5` (20px) card padding, `gap-3` (12px) grouped controls, `space-y-6` / `space-y-8` (24–32px) section rhythm.
- **Concentric Corners**: Outer cards `rounded-[20px]`, inner controls/inputs `rounded-xl` (12px), primary CTAs `rounded-[14px]`.
- **Dark Surface Restraint**: `#1A1718` is reserved for deliberate contrast anchors (e.g., Boutique Catering Pass header). **Never place editable form inputs inside dark `#1A1718` containers.**

### 4. Mandatory 4-File Theme Sync Check
Before editing any storefront color token or default theme value:
1. Check `app/globals.css` (live stylesheet — **never** edit stale `styles/globals.css`).
2. Check `tailwind.config.ts` color/font utility mappings.
3. Check `hooks/use-theme-config.ts` (`DEFAULT_THEME`, `applyTheme`) — remember Supabase `app_settings` (`key = "theme_colors"`) overrides CSS variables at runtime!
4. Check the inline `themePreloadScript` in `app/layout.tsx` (`localStorage.getItem("amal_theme_colors")`) so first-paint colors match runtime colors without flash.

## Verification
- Confirm zero contrast regressions against WCAG AA (`>= 4.5:1` body text, `>= 3:1` large text & UI borders).
- Run `npm run lint` and `npm test` (including `hooks/use-theme-config.test.ts`).

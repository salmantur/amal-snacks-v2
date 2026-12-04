# Amal Snacks UX & Design Plugin Routing

When working on UI, UX, user flows, visual design, Arabic RTL layout, mobile Safari ergonomics, or frontend components for **amalsnacks.com**:

1. **Activate the right skill before editing**:
   - Auditing friction, drop-off, information architecture, or staff workflows -> load `ux-flow-audit`.
   - Changing colors, tokens, typography, spacing, cards, or `/admin/appearance` -> load `design-system-guard`.
   - Fixing RTL alignment, iOS Safari zoom/safe-area issues, WhatsApp/ticket handoff, or running QA -> load `rtl-mobile-qa`.
   - Prototyping or shipping a storefront/checkout/catering redesign -> load `storefront-redesign`.
2. **Delegate deep multi-file UX/design work** to the `amal-ux-designer` subagent when a focused design audit, competitive flow breakdown, or multi-component polish pass would benefit from a dedicated specialist context.
3. **Preserve Surface Boundaries**:
   - Storefront routes (`/`, `/product/[id]`, `/catering`, `/catering/build`, `/checkout`, `/confirmation`) use the locked warm 60-30-10 palette (`#FAF8F5`, `#1A1718`, `#C23862`, `#FDF1F4`, `#2E6F52`) and flat `components/` structure.
   - Back-office `/admin/*` routes keep their distinct editorial workspace theme (`--admin-*` tokens + `IBM Plex Mono` for order metadata).
4. **Never break backend or operational invariants**:
   - Edit `app/globals.css` only (never `styles/globals.css`).
   - Keep `hooks/use-theme-config.ts` and the inline theme preload script in `app/layout.tsx` synchronized whenever theme tokens change.
   - Never rely on client-side price math for `/api/orders` submissions; preserve `cartKey = id::sortedSelectedIngredients` and bilingual `name` / `name_en` fields for thermal kitchen tickets.
5. **Always Preview Before Merging to `main`**:
   - After implementing UI/UX or flow changes, push a dedicated GitHub preview branch (`preview/*`, leaving `main` untouched) so Vercel generates a live HTTPS preview URL with real Supabase menu data and photos testable on iPhone Safari, and wait for user approval before merging to `main`.

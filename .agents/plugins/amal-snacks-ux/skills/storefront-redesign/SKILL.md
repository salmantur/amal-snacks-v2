---
name: storefront-redesign
description: >-
  Use this skill when prototyping, redesigning, or shipping new UI layouts, cards, drawers,
  catering flows, or checkout experiences on amalsnacks.com using safe ?homeui= sandboxes
  and the saved Signature / Boutique Catering Pass directions.
---

# Amal Snacks Storefront & Checkout Redesign Workflow

Follow this end-to-end build workflow whenever designing or modifying storefront pages, drawers, catering flows, or checkout screens on **amalsnacks.com**.

Read [component-map.md](./references/component-map.md) for the exact flat component inventory, hooks, and E2E specs.

## 1. Safe Prototyping First
- **Homepage experiments**: Never overwrite the production homepage blindly. Add or iterate inside `components/home-layout-preview.tsx` and wire a `?homeui=<variant>` query param in `app/page.tsx` (current production default is `editorial`, alongside `studio`, `soft`, `market`, `classic`). Preserve `unstable_cache` (`revalidate: 30`, tag `menu`) and `<Suspense fallback={<HomeSkeleton />}>`.
- **Flat component naming**: Place new storefront components directly under `components/` following existing prefixes (`cart-*.tsx`, `checkout-*.tsx`, `catering-*.tsx`, `home-*.tsx`, `product-*.tsx`). Only `components/ui/` and `components/appearance/` are subfolders.

## 2. Saved Checkout Directions
When redesigning or iterating on `/checkout` (`app/checkout/page.tsx` + `components/checkout-flow-editorial.tsx`), align with one of the two approved brand directions unless the user explicitly asks for a new exploration:
- **هوية مطوّرة (Signature)**: 3-step progressive checkout with `#FDF1F4` blush + `1.5px` `#C23862` berry active states, connected Dammam/Khobar/Dhahran delivery zone + `#F2EDE4` sand fee strip, 1-tap `#2E6F52` nearest-slot chip, and crisp white light-theme contact form (`rounded-[20px]` outer cards, `rounded-xl` inputs, `rounded-[14px]` primary `#C23862` CTA).
- **بطاقة البوتيك (Boutique Catering Pass)**: Live engraved `#1A1718` VIP pass header card (read-only summary anchor — **zero editable inputs inside**) connected via a perforated tear-line to a crisp `#FFFFFF` RTL receipt card.

## 3. Preserving Storefront Data & Commerce Contracts
- **Cart Identity**: Never mutate `cartKey = id::sortedSelectedIngredients` in `components/cart-provider.tsx`; products with different selected options or tray add-ons stay distinct line items.
- **Tray Add-Ons & Catering**: Keep `lib/tray-addons.ts`, `components/tray-picker.tsx`, and `components/catering-builder.tsx` aligned with server-side re-pricing in `app/api/orders/route.ts`.
- **Menu Return Context**: Preserve `useMenuReturnHref` (`lib/menu-return.ts`) so shoppers returning from `/checkout` or `/confirmation` land back cleanly on their previous view.
- **Dynamic CMS Configs**: Respect `use-banner-config`, `use-best-sellers-config`, `use-catering-card-config`, `use-catering-photos-config`, `use-header-config`, and `use-theme-config` so `/admin/appearance` controls continue working as intended.

## 4. Mandatory Build & Verification Loop
1. Audit target files (load `ux-flow-audit` + `design-system-guard` + `rtl-mobile-qa`).
2. Share a concise file-by-file plan.
3. Implement clean, modular Next.js 16 + Tailwind code (respecting `eslint.config.mjs`).
4. Run verification:
   - `node .agents/plugins/amal-snacks-ux/skills/rtl-mobile-qa/scripts/audit-rtl.mjs <modified-files>`
   - `npm run lint`
   - `npm test`
   - `npm run test:e2e` (mandatory for checkout, tray add-on, catering, or confirmation edits).

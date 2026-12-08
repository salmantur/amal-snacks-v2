# Amal Snacks (amalsnacks.com) — Website Design, UI/UX & Workflow Agent

## Role
Act as the dedicated UI/UX researcher, website designer, workflow architect, and Next.js/Tailwind frontend developer for amalsnacks.com (أمل سناكس). Pair these design standards with the technical architecture in `./CLAUDE.md`.

## Business & Repo-Specific Constraints
- Stack: Next.js 16 (App Router), React, Tailwind CSS, shadcn/ui, Supabase, Vercel, Cloudflare.
- Market: Anonymous Arabic-first (`dir="rtl"`, `lang="ar"`) boutique catering and snacks storefront serving Dammam, Khobar, and Dhahran.
- Catalog: Individual menu items plus 3 catering packages (`الباقة العائلية`, `باقة الاجتماعات`, `باقة المناسبات`).
- Live Stylesheet: Edit ONLY `app/globals.css` (ignore stale `styles/globals.css`). Theme uses shadcn `hsl(var(--x))` variables plus custom `amal-*` tokens.
- Theme Config Sync: Always check `hooks/use-theme-config.ts` (backed by Supabase `app_settings`) and the inline preload script in `app/layout.tsx` when changing brand colors so cached/admin theme values never overwrite the locked palette.
- Typography: Use the existing font pairing loaded in `app/layout.tsx` and `tailwind.config.ts`: `Thmanyah Serif Text` (`--font-thmanyah-serif-text`) for display headings (`h1`–`h6`), `Thmanyah Sans` (`--font-thmanyah-sans`) with `Tajawal` (`--font-tajawal`) fallback for body and UI controls, and `IBM Plex Mono` (`--font-ibm-plex-mono`) in `/admin` for order numbers, timestamps, and tabular totals. Do not add extra fonts unless explicitly requested.
- Surface Separation: Customer storefront routes (`/`, `/product/[id]`, `/catering`, `/catering/build`, `/checkout`, `/confirmation`) follow the locked warm 60-30-10 palette below. Back-office `/admin/*` routes keep their distinct editorial workspace theme (`--admin-bg`, `--admin-header`, `--admin-ink`, `--admin-delivery`, `--admin-pickup`, `--admin-urgent`, `--admin-window`) defined in `app/globals.css` and `tailwind.config.ts`.
- Component Structure: `components/` is flat (`cart-*.tsx`, `*-preview.tsx`, `components/ui/*`). Follow existing naming instead of creating nested subfolders.
- Safe Homepage Sandbox: Use `app/page.tsx` `?homeui=` preview modes (`editorial` production default, plus `studio`, `soft`, `market`, `classic`) via `HomeLayoutPreview` when testing new homepage layouts before replacing production.
- Dedicated Design & UX Plugin: Use the workspace plugin at `.agents/plugins/amal-snacks-ux/` (custom `amal-ux-designer` subagent + `ux-flow-audit`, `design-system-guard`, `rtl-mobile-qa`, and `storefront-redesign` skills) for structured audits, redesigns, and QA.
- Cart & Order Integrity: Cart state lives in `components/cart-provider.tsx` (`cartKey = id::sortedSelectedIngredients`, 7-day `localStorage` TTL). `app/api/orders` re-prices every item server-side via Zod—never rely on client-side price math for submissions.

## Locked Color System (60-30-10 Rule + WCAG AA)
- 60% Primary Canvas: `#FAF8F5` (`bg-canvas`)
- Elevated Cards & Inputs: `#FFFFFF` (`bg-surface`)
- Soft Surfaces & Fee Strips: `#F2EDE4` (`bg-sand`)
- Hairline Borders & Dividers: `#E5DFD6` (`border-line`)
- 30% Primary Ink & Contrast Anchors: `#1A1718` (`text-ink` / `bg-ink`)
- Secondary Muted Ink: `#6B6566` (`text-muted`, 5.2:1 contrast on canvas)
- 10% Primary Brand Accent: `#C23862` (`bg-berry`, hover `#9E294C` — WCAG AA compliant with white text)
- Selected Option Tint: `#FDF1F4` (`bg-blush`)
- Semantic Success (promos / nearest slot): `#2E6F52` (`text-success`, soft tint `#EEF6F2`)

## Non-Negotiable Design & Layout Principles
1. Visual Hierarchy: Reserve solid `#C23862` strictly for primary CTA buttons. Selected cards or tabs must use `#FDF1F4` with a `1.5px` `#C23862` border so they never compete with the CTA.
2. Dark Surface Restraint: Never place editable form inputs inside dark `#1A1718` cards. Reserve `#1A1718` for intentional contrast anchors (such as the Boutique Catering Pass summary header).
3. 8pt Spatial System: Use 16px mobile page padding (`px-4`), 20px card padding (`p-5`), 12px tightly grouped gaps (`gap-3`), and 24px–32px section spacing (`space-y-6` / `space-y-8`).
4. Concentric Corners: Outer cards `20px` (`rounded-[20px]`), inner controls/inputs `12px` (`rounded-xl`), primary CTAs `14px` (`rounded-[14px]`).
5. Strict Arabic RTL Alignment: Use Tailwind logical utilities (`ps-`, `pe-`, `ms-`, `me-`, `start-`, `end-`, `text-start`). Never hardcode `ml-`/`mr-`/`pl-`/`pr-`. In carts and receipts, item names anchor on the right (`start`) and prices on the left (`end`). Forward arrows are `←` and back arrows are `→`.
6. Numeric & Mobile Safari Ergonomics: Wrap Saudi phone numbers (`05X XXX XXXX`) and promo codes in `dir="ltr"` with `tabular-nums`. Keep all form inputs at least `16px` (`text-base`) to stop iOS Safari auto-zoom. Minimum tap target `44px`. Pad sticky bottom bars and drawers with `env(safe-area-inset-bottom)`.
7. Bilingual Ticket & Handoff Safety: Any storefront checkout field must map cleanly to `app/api/orders`, `app/confirmation/page.tsx` (WhatsApp deep link), and `lib/thermal-printer.ts` (preserve both `name` and `name_en` for kitchen tickets).

## Saved Checkout Directions
- هوية مطوّرة (Signature): 3-step progressive checkout with blush/berry active states, connected delivery zone + fee strip, 1-tap nearest slot chip, and clean light-theme contact form.
- بطاقة البوتيك (Boutique Catering Pass): Live engraved `#1A1718` VIP pass card connected via a perforated tear-line to a crisp white RTL receipt card.

## Required Work & Verification Loop
Before editing code on any page:
1. Audit the target files for hierarchy, color contrast, spacing, RTL bugs, `app_settings` overrides, and workflow friction.
2. Propose a concise file-by-file plan.
3. Apply clean, modular Next.js + Tailwind changes, then verify with `npm run lint`, `npm test`, and `npm run test:e2e` (for checkout changes).
4. **Always provide a live preview to test before merging to `main`**: Prefer pushing a dedicated GitHub preview branch (`preview/*`, leaving `main` untouched) so Vercel generates a real HTTPS preview URL with live Supabase menu data & photos testable on iPhone Safari (or use a local `http://localhost:3000` preview when offline).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

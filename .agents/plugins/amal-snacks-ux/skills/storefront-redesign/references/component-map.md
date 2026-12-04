# Amal Snacks Component, Hook & Test Map

## Storefront Components (`components/`)

- **Home & Discovery**: `home-layout-preview.tsx` (`editorial` default + `studio` / `soft` / `market`), `home-preview-legacy.tsx`, `home-content.tsx`, `home-skeleton.tsx`, `header.tsx`, `hero-banner.tsx`, `trust-signals.tsx`, `search-bar.tsx`, `category-filter.tsx`, `best-sellers.tsx`, `menu-grid.tsx`, `product-card.tsx`
- **Customization & Catering**: `product-drawer.tsx`, `tray-picker.tsx`, `package-card.tsx`, `catering-builder.tsx`, `catering-skeleton.tsx`
- **Cart & Checkout**: `cart-provider.tsx`, `cart-bar.tsx`, `cart-sheet.tsx`, `order-type-modal.tsx`, `checkout-flow-editorial.tsx`, `time-picker.tsx`
- **Theme & Telemetry**: `theme-loader.tsx`, `theme-provider.tsx`, `web-vitals-reporter.tsx`
- **Primitives**: `components/ui/*` (shadcn/ui + `price-with-riyal-logo.tsx`)

## Admin Components (`components/` & `app/admin/`)

- **Shell**: `app/admin/layout.tsx`, `app/admin/admin-shell.tsx`, `app/admin/nav-items.ts`, `app/admin/page-header.tsx`
- **Orders & Printing**: `order-card.tsx`, `order-detail-panel.tsx`, `invoice-modal.tsx`, `whatsapp-order-import.tsx`
- **Catalog & Operations**: `category-manager.tsx`, `stock-manager.tsx`, `delivery-areas-manager.tsx`, `discount-manager.tsx`, `order-schedule-manager.tsx`, `closed-dates-manager.tsx`, `sales-dashboard.tsx`, `telegram-settings-manager.tsx`
- **Appearance Editors**: `theme-editor.tsx`, `header-editor.tsx`, `hero-banner-editor.tsx`, `best-seller-card-editor.tsx`, `catering-card-color-editor.tsx`, `catering-photos-editor.tsx`, `components/appearance/*`

## `app_settings`-Backed Hooks (`hooks/`)

- `use-menu.ts` (SWR `/api/menu` + mojibake decode)
- `use-theme-config.ts` (`theme_colors` + `localStorage["amal_theme_colors"]`)
- `use-banner-config.ts`, `use-header-config.ts`, `use-best-sellers-config.ts`, `use-best-seller-card-config.ts`
- `use-catering-card-config.ts`, `use-catering-photos-config.ts`, `use-categories.ts`
- `use-delivery-areas.ts`, `use-discount-config.ts`, `use-order-schedule-config.ts`
- `use-printer-config.ts`, `use-telegram-config.ts`

## Playwright E2E Suites (`e2e/`)

- `e2e/checkout.spec.ts` — Full desktop + mobile checkout submission & validation
- `e2e/confirmation.spec.ts` — Post-order confirmation & WhatsApp handoff
- `e2e/catering.spec.ts` — Catering catalog & package flow
- `e2e/tray-addons.spec.ts` — Optional tray add-on display & server-side checkout pricing
- `e2e/tray-picker.spec.ts` — Tray variant selection UI
- `e2e/menu-return.spec.ts` — Return-to-menu navigation preservation

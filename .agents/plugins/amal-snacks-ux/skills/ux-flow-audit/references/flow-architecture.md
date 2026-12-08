# Amal Snacks Flow Architecture & State Map

## 1. Customer Storefront Routes

| Route | Entry File | Primary Components | Key Flow Responsibilities |
| :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | `HomeLayoutPreview` (`editorial` default; `?homeui=studio\|soft\|market\|classic`), `HomeSkeleton`, `Header`, `HeroBanner`, `TrustSignals`, `HomeContent`, `CartBar` | ISR cached menu (`revalidate = 30`, tag `menu`), SWR hydration, category browsing, smart Arabic/EN-keyboard search (`lib/smart-search.ts`), quick add, product drawer, sticky cart bar. |
| `/product/[id]` | `app/product/[id]/page.tsx` | `ProductDrawer`, `TrayPicker` | Deep-linked single item view, option/ingredient selection, optional tray add-on pricing (`lib/tray-addons.ts`). |
| `/catering` | `app/catering/page.tsx` | `PackageCard`, `CateringSkeleton` | Showcases catering packages (`الباقة العائلية`, `باقة الاجتماعات`, `باقة المناسبات`) with photo/card color configs from `app_settings`. |
| `/catering/build` | `app/catering/build/page.tsx` | `CateringBuilder`, `TrayPicker` | Interactive custom tray/catering box builder (`lib/catering.ts`, `lib/tray-configurator.ts`). |
| `/checkout` | `app/checkout/page.tsx` | `DeliveryFlowEditorial` (`components/checkout-flow-editorial.tsx`), `TimePicker` | Delivery vs. pickup mode, area + fee selection (`use-delivery-areas`), schedule + 120-min buffer + closed dates (`lib/checkout-schedule.ts`), Saudi phone formatting (`05X XXX XXXX`), coupon resolution (`lib/discounts.ts`), `POST /api/orders` server re-pricing, WhatsApp popup priming on desktop. |
| `/confirmation` | `app/confirmation/page.tsx` | `PriceWithRiyalLogo` | Reads stored confirmation (`lib/checkout-confirmation.ts`), handles WhatsApp deep link (`waOpened=1` dedupe guard; iOS redirect vs. desktop tab), allows message edit & summary copy, return-to-menu link (`useMenuReturnHref`). |

## 2. Admin Back-Office Routes (`/admin/*`)

Gated by root `proxy.ts` (Next.js 16 middleware) via Supabase SSR `auth.getUser()`, redirecting unauthenticated requests to `/admin/login`.

- `/admin` (`app/admin/page.tsx`): Realtime Kanban order board (`subscribeToOrders` + 60s fallback), `OrderCard`, `OrderDetailPanel`, `InvoiceModal`, browser-direct HTTPS ePOS printing (`lib/thermal-printer.ts`, `lib/print-order-client.ts`), `WhatsappOrderImport`.
- `/admin/items` (+ `/categories`, `/stock`): Menu CRUD including optional tray fees, category ordering, stock toggles.
- `/admin/appearance`: Live storefront visual editors (`ThemeEditor`, `HeroBannerEditor`, `HeaderEditor`, `BestSellerCardEditor`, `CateringCardColorEditor`, `CateringPhotosEditor`).
- `/admin/delivery`, `/admin/hours`, `/admin/discounts`, `/admin/alerts`, `/admin/customers`, `/admin/sales`, `/admin/printer`: Operational CMS managers backed by Supabase `app_settings`.

## 3. Client State & Persistence Keys

- `amal_cart_items` / `amal_delivery_info` (`components/cart-provider.tsx`): 7-day TTL with runtime JSON validation. Line identity is `cartKey = id::sortedSelectedIngredients`.
- `amal_preferred_order_type` (`app/checkout/page.tsx`): Remembers `delivery` vs `pickup`.
- `amal_checkout_events` (`app/checkout/page.tsx` + `lib/checkout-metrics.ts` + `/api/checkout-events/[event]`): Best-effort checkout funnel telemetry.
- `amal_theme_colors` (`hooks/use-theme-config.ts` + `app/layout.tsx` preload script): Cached `app_settings.theme_colors` applied before first paint.

## 4. Non-Negotiable Flow Invariants

1. **Server-Side Pricing Authority**: `app/api/orders/route.ts` re-prices every menu item, ingredient option (`label::price`), and optional tray add-on directly from Supabase `menu`. Client totals are display-only.
2. **Bilingual Ticket Integrity**: Kitchen thermal printers (`lib/thermal-printer.ts`, `scripts/print-daemon/`) rely on both `name` (Arabic) and `name_en` (English) surviving from catalog -> cart -> order payload -> ticket XML.
3. **iOS Safari WhatsApp Handoff**: Never call `window.open` asynchronously after `await fetch('/api/orders')` without priming the popup synchronously on desktop or falling back to `window.location.href` / explicit button on `/confirmation` for iOS Safari.

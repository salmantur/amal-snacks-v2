---
name: ux-flow-audit
description: >-
  Use this skill when auditing user journeys, conversion drop-offs, information architecture,
  catering/tray selection friction, checkout-to-WhatsApp handoff, or /admin operational workflows
  on amalsnacks.com (أمل سناكس).
---

# Amal Snacks UX & Conversion Flow Audit

Use this procedure whenever evaluating or improving a user journey on **amalsnacks.com**, covering both anonymous Saudi mobile shoppers (storefront) and kitchen/operations staff (`/admin`).

Read [flow-architecture.md](./references/flow-architecture.md) for the exact route map, `localStorage` keys, and handoff contracts before auditing.

## Audit Procedure

1. **Identify the Target Journey & Persona**
   - **Quick Snack Shopper (Mobile iOS Safari)**: Home (`/`) -> Search/Category -> Product Card or `ProductDrawer` -> Tray Add-on (`TrayPicker`) -> `CartBar` / `CartSheet` -> `/checkout` -> `/confirmation` -> WhatsApp.
   - **High-Ticket Catering Buyer**: Home or `/catering` -> Package Card (`الباقة العائلية` / `باقة الاجتماعات` / `باقة المناسبات`) or `/catering/build` (`CateringBuilder`) -> Cart -> Scheduled Delivery Checkout -> WhatsApp confirmation.
   - **Kitchen / Operations Staff (`/admin`)**: `/admin/login` -> `/admin` Kanban realtime order board -> Order detail & ePOS thermal print -> Catalog/Tray Fee (`/admin/items`), Stock, Categories, Delivery Areas, Hours/Closed Dates, Discounts, or Appearance.

2. **Read the Live Implementation First**
   - Always inspect the actual route and its child components, hooks, and tests — never audit from assumptions.
   - Check funnel telemetry hooks (`recordCheckoutEvent` in `lib/checkout-metrics.ts`, `storefront-events.ts`) and state persistence (`components/cart-provider.tsx`, `lib/checkout-confirmation.ts`).

3. **Evaluate Against 6 Flow Heuristics**
   - **Thumb-Zone & Decision Load**: Are primary CTAs reachable in the bottom thumb zone on 390px mobile viewports? Does any screen show competing primary buttons?
   - **Anonymous Zero-Friction Entry**: No forced sign-up, clear delivery vs. pickup toggle early, Dammam/Khobar/Dhahran area fee visible before final submit, 1-tap nearest available slot (`DELIVERY_BUFFER_MINUTES = 120`, respecting closed dates).
   - **Price & Add-On Transparency**: Base item price, optional tray add-on fees (`lib/tray-addons.ts`), coupon discounts (`lib/discounts.ts`), and delivery fee must reconcile visibly — while keeping `/api/orders` server-side re-pricing as the sole source of truth.
   - **Error Recovery & Validation**: Inline Arabic error messages next to the failing field, smooth scroll to first error, Saudi phone normalization (`05X XXX XXXX` + Arabic-Indic digits via `normalizeArabicDigits`).
   - **WhatsApp & Kitchen Ticket Handoff**: Desktop popup priming (`waOpened=1` guard) vs. iOS `window.location.href`, editable fallback summary on `/confirmation`, and preserved `name` + `name_en` for thermal tickets.
   - **Admin Speed Under Rush**: Order urgency signals (`--admin-urgent`), delivery vs. pickup badge differentiation (`--admin-delivery` vs `--admin-pickup`), 1-click status transitions, and clear print status feedback.

4. **Deliver a Prioritized Audit Report**
   - Classify every issue as:
     - `P0` — Conversion blocker, broken handoff, or pricing/state bug
     - `P1` — Mobile Safari friction, RTL alignment defect, or high-friction form step
     - `P2` — Visual hierarchy, copy clarity, or micro-interaction polish
   - For each issue, cite exact file paths + line ranges, user impact, and a concrete fix.
   - Follow with a concise file-by-file remediation plan before editing code.

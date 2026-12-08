# Arabic RTL, Mobile Safari & Handoff QA Checklist

## 1. Tailwind Logical Class Replacements

Always prefer logical utilities under `<html lang="ar" dir="rtl">`:

| Avoid (Physical) | Use (Logical) | Notes |
| :--- | :--- | :--- |
| `ml-*` / `mr-*` | `ms-*` / `me-*` | Margin inline-start / inline-end |
| `pl-*` / `pr-*` | `ps-*` / `pe-*` | Padding inline-start / inline-end |
| `left-*` / `right-*` | `start-*` / `end-*` | Inset inline-start / inline-end |
| `text-left` / `text-right` | `text-end` / `text-start` | Only use `text-left` inside explicit `dir="ltr"` inputs if desired |
| `border-l-*` / `border-r-*` | `border-s-*` / `border-e-*` | Inline border sides |
| `rounded-l-*` / `rounded-r-*` | `rounded-s-*` / `rounded-e-*` | Inline corner radii |

## 2. Arabic RTL Visual Direction Rules

- **Forward / Next / Continue**: `←` (`ChevronLeft` / `ArrowLeft`).
- **Back / Return**: `→` (`ChevronRight` / `ArrowRight`).
- **Cart & Receipt Lines**:
  - Right side (`start`): Quantity badge + Arabic item title + selected ingredients / tray add-on badge.
  - Left side (`end`): Price with `PriceWithRiyalLogo` and `tabular-nums`.
- **Numbers & Codes**:
  - Saudi phone (`05X XXX XXXX`): `<input dir="ltr" inputMode="tel" className="text-base tabular-nums ..." />`.
  - Promo/Coupon code: `dir="ltr"` with `uppercase tracking-wider tabular-nums`.
  - Keep `normalizeArabicDigits()` wired on phone/numeric inputs so `٠٥...` converts cleanly to `05...`.

## 3. iOS Safari Ergonomics

- **No Auto-Zoom**: All `<input>`, `<select>`, `<textarea>` must render at `>= 16px` (`text-base`). Note `app/globals.css` has a mobile `@media (max-width: 768px)` fallback, but explicit Tailwind `text-sm` / `text-xs` utility classes override element selectors — always set `text-base` on inputs.
- **Tap Targets**: Buttons, chips, quantity `+/-`, close `×`, and option cards must have at least `44px × 44px` hit area (`min-h-[44px] min-w-[44px]`).
- **Safe Area Insets**: Fixed bottom bars (`CartBar`, mobile checkout CTA, `ProductDrawer` footer, `CartSheet` footer) must pad with `pb-[calc(1rem+env(safe-area-inset-bottom))]` or `.fixed-bottom`.
- **Viewport Height**: Prefer `min-h-dvh` / `max-h-[90dvh]` over `100vh` to avoid Safari URL-bar jumps.

## 4. Bilingual Kitchen Ticket & WhatsApp Safety

Whenever adding or renaming checkout/item fields, verify all 4 downstream touchpoints:
1. `app/api/orders/route.ts` — Zod validation schema + server-side price recalculation.
2. `lib/data.ts` — `generateWhatsAppMessage()` and `generatePickupWhatsAppMessage()`.
3. `app/confirmation/page.tsx` + `lib/checkout-confirmation.ts` — summary display, editable message, iOS redirect vs. desktop popup dedupe (`waOpened=1`).
4. `lib/thermal-printer.ts` + `lib/print-ticket.ts` + `lib/print-ticket-server.ts` — preserves both `name` and `name_en` so Epson ePOS thermal tickets stay legible.

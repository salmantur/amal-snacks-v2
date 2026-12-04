---
name: rtl-mobile-qa
description: >-
  Use this skill to audit or verify Arabic RTL logical CSS alignment, iOS Safari mobile ergonomics
  (16px inputs, 44px tap targets, safe-area insets), LTR phone/promo formatting, bilingual kitchen
  ticket/WhatsApp handoff safety, and Playwright E2E checks for amalsnacks.com.
---

# Arabic RTL, Mobile Safari & Handoff QA

Run this QA workflow before and after any frontend change on **amalsnacks.com**. Read [rtl-safari-checklist.md](./references/rtl-safari-checklist.md) for the complete rule matrix.

## Step 1: Run the Automated Static Audit

Execute the bundled static scanner against your target files (or omit arguments to scan `app/` and `components/`):

```bash
node .agents/plugins/amal-snacks-ux/skills/rtl-mobile-qa/scripts/audit-rtl.mjs <path1> <path2>
```

Pass `--strict` to exit non-zero on findings when validating newly written or refactored files.

The script flags:
- Physical directional Tailwind classes (`ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`, `border-l-`, `border-r-`, `rounded-l-`, `rounded-r-`) with logical RTL replacements (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `border-s-`, `border-e-`, `rounded-s-`, `rounded-e-`).
- Form controls (`input`, `select`, `textarea`) styled smaller than `16px` (`text-xs`, `text-sm`, `text-[12px]`–`text-[15px]`) that can trigger iOS Safari auto-zoom.
- Accidental references to stale `styles/globals.css`.
- Legacy non-locked bright pink hex literals (`#f0526a`, `#FB7185`) when auditing redesigned storefront components.

## Step 2: Manual RTL & Mobile Safari Review

Inspect modified JSX against these non-negotiables:
1. **Directional Semantics**: Forward navigation arrows point left (`←` / `ArrowLeft` / `ChevronLeft`); back navigation arrows point right (`→` / `ArrowRight` / `ChevronRight`).
2. **Receipt & Cart Reading Order**: Item titles anchor on the right (`start`); prices anchor on the left (`end`) with `tabular-nums`.
3. **LTR Islands**: Saudi phone inputs (`05X XXX XXXX`), promo codes, and numeric order IDs use `dir="ltr"` and `tabular-nums`, accepting Arabic-Indic digits via `normalizeArabicDigits`.
4. **Touch & Safe Areas**: Interactive controls meet `min-h-[44px]` / `min-w-[44px]`; sticky bottom bars and drawers include `env(safe-area-inset-bottom)` padding.
5. **Bilingual Kitchen & WhatsApp Handoff**: Any new checkout or item field cleanly propagates to `app/api/orders/route.ts`, `app/confirmation/page.tsx`, `lib/data.ts` WhatsApp builders, and `lib/thermal-printer.ts` (`name` + `name_en`).

## Step 3: Run Verification Suite

```bash
npm run lint
npm test
```

For checkout, catering, tray picker, confirmation, or menu-return changes, run Playwright E2E (desktop + simulated mobile):

```bash
npm run test:e2e
```

Or run targeted specs: `e2e/checkout.spec.ts`, `e2e/confirmation.spec.ts`, `e2e/catering.spec.ts`, `e2e/tray-addons.spec.ts`, `e2e/tray-picker.spec.ts`, `e2e/menu-return.spec.ts`.

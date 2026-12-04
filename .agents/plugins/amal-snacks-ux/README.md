# Amal Snacks UI/UX, Flow & Design Agent (`amal-snacks-ux`)

A workspace-scoped Antigravity plugin dedicated to researching, auditing, designing, and building Arabic-first RTL experiences for **amalsnacks.com (أمل سناكس)** across both the customer storefront and the `/admin` staff back-office.

## What's Inside

- **Custom Subagent** (`agents/amal-ux-designer.md`)
  - `amal-ux-designer`: End-to-end UI/UX Researcher, Flow Architect, and Next.js/Tailwind Design Engineer specialized in Dammam/Khobar/Dhahran boutique catering & snacks commerce.
- **On-Demand Skills** (`skills/`)
  - `ux-flow-audit`: Audits user journeys and conversion friction across Home, Product Drawer, Catering Builder, Cart, Checkout, WhatsApp Confirmation, and Admin Kanban/Editors.
  - `design-system-guard`: Enforces the locked 60-30-10 storefront color system (`#FAF8F5`, `#1A1718`, `#C23862`, `#FDF1F4`, `#2E6F52`), `/admin` editorial workspace tokens, Thmanyah + Tajawal typography, 8pt spacing, concentric corners, and `app_settings` theme sync.
  - `rtl-mobile-qa`: Audits Arabic RTL logical CSS (`ps-`/`pe-`/`ms-`/`me-`), iOS Safari ergonomics (16px inputs, 44px tap targets, safe-area insets), LTR phone/promo formatting, bilingual thermal ticket safety, and includes an automated static scanner (`skills/rtl-mobile-qa/scripts/audit-rtl.mjs`).
  - `storefront-redesign`: Safe preview-first workflow using `?homeui=` sandboxes, saved Checkout directions (`هوية مطوّرة` Signature & `بطاقة البوتيك` Boutique Catering Pass), and mandatory verification (`npm run lint`, `npm test`, `npm run test:e2e`).
- **Plugin Routing Rule** (`rules/AGENTS.md`)
  - Connects the root `AGENTS.md` & `CLAUDE.md` standards to this plugin's skills and subagent.

## Quick Verification Script

Run the built-in static RTL & design-guard scanner at any time from the repo root:

```bash
node .agents/plugins/amal-snacks-ux/skills/rtl-mobile-qa/scripts/audit-rtl.mjs
```

Pass specific files or folders to scope the audit:

```bash
node .agents/plugins/amal-snacks-ux/skills/rtl-mobile-qa/scripts/audit-rtl.mjs app/checkout components/checkout-flow-editorial.tsx
```

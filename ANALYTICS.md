# V2 storefront analytics

## Why the implementation changed

[Google describes Measurement Protocol](https://developers.google.com/analytics/devguides/collection/protocol/ga4) as a supplement to browser collection. The earlier random per-tab client ID, local session timestamp and lack of campaign, referrer and engagement data left acquisition reporting incomplete. The browser now establishes the online session. The server forwards only saved-order WhatsApp handoffs.

## Activation after review

1. Confirm the GA4 web stream is `G-TRCQS4Q2KP`. Disable duplicate CDN, GTM and storefront tags, enhanced measurement history tracking, form interactions, outbound clicks and automatic user-provided data collection. Review any connected destinations. [Google's pageview guidance](https://developers.google.com/analytics/devguides/collection/ga4/views) explains how automatic history events bypass the normal page view switch.
2. Create a Measurement Protocol API secret in that stream. Store it as `GA4_API_SECRET` in V2 production only. Keep it out of client variables, Git and logs. Set `NEXT_PUBLIC_GA4_ENABLED=true` for V2 production and rebuild. Leave it off elsewhere.
3. Check a fresh browser profile. Decline and verify no tag, analytics cookies or analytics requests. Reopen the footer privacy settings, accept and inspect the first page view, commerce events and handoff. Verify GA4 Realtime and then Traffic acquisition and Landing page after processing. A successful HTTP response does not establish GA processing.
4. Verify withdrawal removes the frame and its cookies. Earlier consented events can flush when the document unloads. To stop server forwarding revoke the secret. To stop the browser tag disable the switch and rebuild.

## Privacy and reporting

- A fresh opt-in is required for this version. The browser contacts Google only after consent. Google receives browser network and device information. Ads permissions, signals and ad personalization are disabled. Host-only analytics cookies expire after 30 minutes with renewal on use. Cross-host and longer-term returning-user reporting are limited.
- A separate same-origin document with no referrer, forms, links or history navigation hosts the tag. This reduces automatic collection and is not a security boundary against third-party JavaScript. Keep the document empty. Set collection defaults before tag initialization to prevent an automatic helper page view.
- The [landing page](https://support.google.com/analytics/answer/12931766) is the first consented page view of a session. Product paths collapse to `/product`. Query strings, hashes, raw referrers, click IDs, titles, search terms, form fields and order details are excluded. A visit before consent cannot be reconstructed.
- [Traffic source fields](https://support.google.com/analytics/answer/11242841) are set from the fixed list in `lib/analytics-source.ts`. Use a recognized source and medium together, for example `?utm_source=instagram&utm_medium=social&utm_campaign=eid`. Add approved public codes before publishing new links. Only known external referrer domains are retained. Unknown sources may appear as direct. Automatic ad click attribution and free-form campaign details are intentionally unavailable.
- The tag sends `page_view`, `view_item`, `add_to_cart` and `begin_checkout`. Numeric IDs up to eight digits, UUIDs and catering tier IDs are accepted. Cart quantity edits do not count as new additions. Catering starts checkout on entry into the final step.
- The foreground timer measures the visible, focused parent document. Each interval is consumed once, by the next event or by `storefront_engagement` on route exit or visibility loss. This custom event affects event counts. Never mark it as a key event. See [Google's engagement definition](https://support.google.com/analytics/answer/11109416).
- The [tag get API](https://developers.google.com/tag-platform/gtagjs/reference) supplies the client and session IDs. The server accepts only a canonical checkout, confirmation or catering builder path, the two IDs and optional engagement duration. It sends `whatsapp_handoff` within [Google's session attribution window](https://developers.google.com/analytics/devguides/collection/protocol/ga4/use-cases). Blocked tags, unavailable IDs or immediate page exits can lose events. No synthetic IDs or duplicate browser fallback are used.
- A handoff means the browser initiated WhatsApp navigation after a successful save. It cannot prove app launch, message delivery, payment or fulfillment. No purchase event is emitted.

## Offline browser verification

Download the public script from `https://www.googletagmanager.com/gtag/js?id=G-TRCQS4Q2KP` outside the repository. Run `node scripts/check-analytics.mjs /path/to/gtag.js` with Playwright Chromium installed or set `PLAYWRIGHT_CHROMIUM_PATH`. The test serves synthetic pages and intercepts every request. It checks the actual tag's outgoing payloads without sending test events to Google. Repeat when stream settings change.

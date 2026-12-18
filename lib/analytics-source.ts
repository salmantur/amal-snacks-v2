// Values are public campaign codes, never arbitrary sanitized free text.
// Add new codes here before publishing campaign links.
const codes = {
  source: ["google", "bing", "instagram", "facebook", "snapchat", "tiktok", "whatsapp", "newsletter", "qr"],
  medium: ["organic", "social", "paid_social", "cpc", "email", "referral", "messaging", "qr"],
  name: ["ramadan", "eid", "catering", "menu", "launch", "always_on"],
} as const

const referrals = [
  "google.com", "google.com.sa", "bing.com", "instagram.com", "facebook.com",
  "snapchat.com", "tiktok.com", "whatsapp.com", "t.co",
]

export function acquisition(search: string, referrer: string) {
  const params = new URLSearchParams(search)
  function code(field: keyof typeof codes, key: string) {
    const values = params.getAll(key)
    if (values.length === 1) return codes[field].find(value => value === values[0].toLowerCase())
  }
  const source = code("source", "utm_source")
  const medium = code("medium", "utm_medium")
  const name = code("name", "utm_campaign")
  let page_referrer = ""
  try {
    const url = new URL(referrer)
    const domain = referrals.find(site => url.hostname === site || url.hostname.endsWith("." + site))
    if (domain && /^https?:$/.test(url.protocol)) page_referrer = "https://" + domain + "/"
  } catch {
    // No known external referrer.
  }
  return {
    page_referrer,
    ...(source && medium ? {
      campaign_source: source, campaign_medium: medium, ...(name ? { campaign_name: name } : {}),
    } : {}),
  }
}

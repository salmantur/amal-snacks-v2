import { z } from "zod"

const handoff = z.strictObject({
  page: z.enum(["/checkout", "/confirmation", "/catering/build"]),
  client: z.string().regex(/^\d{1,10}\.\d{10}$/),
  duration: z.int().positive().max(86400000).optional(),
  session: z.int().positive().max(9999999999),
})

export function payload(input: unknown) {
  const result = handoff.safeParse(input)
  if (!result.success) return
  const { page, client, session, duration } = result.data
  const age = Math.floor(Date.now() / 1000) - session
  if (age < -300 || age >= 86400) return
  return {
    client_id: client,
    consent: { ad_user_data: "DENIED", ad_personalization: "DENIED" },
    events: [{ name: "whatsapp_handoff", params: {
      ...(duration ? { engagement_time_msec: duration } : {}),
      session_id: session, page_location: "https://amalsnacks.com" + page,
    } }],
  }
}

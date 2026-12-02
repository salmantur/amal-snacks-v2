import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { normalizeTelegramConfig, sendTelegramMessage } from "@/lib/telegram"

interface AppSettingsRow {
  value: unknown
}

export async function POST() {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ ok: false, error: "Sign in to test Telegram alerts." }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "telegram_alerts")
    .maybeSingle<AppSettingsRow>()

  if (error) {
    return NextResponse.json({ ok: false, error: "Unable to load Telegram settings." }, { status: 500 })
  }

  const config = normalizeTelegramConfig(data?.value)
  if (!config.enabled || !config.botToken || !config.chatId) {
    return NextResponse.json({ ok: false, error: "Telegram settings are incomplete." }, { status: 400 })
  }

  const ok = await sendTelegramMessage(
    config,
    ["✅ Telegram test message", "إذا وصلك هذا التنبيه فالإعدادات تعمل بشكل صحيح."].join("\n")
  )

  if (!ok) {
    return NextResponse.json({ ok: false, error: "Telegram API failed. Check token/chat ID." }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}

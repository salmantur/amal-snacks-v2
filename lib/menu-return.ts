"use client"

import { useEffect, useState } from "react"

const key = "amal_menu_return"

export function rememberMenuPosition() {
  if (location.pathname !== "/") return
  try {
    sessionStorage.setItem(key, JSON.stringify({ href: location.pathname + location.search, y: window.scrollY }))
  } catch { /* Storage is optional. */ }
}

function readMenuPosition(): { href: string; y: number } | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null")
    if (!saved || typeof saved.href !== "string" || !Number.isFinite(saved.y)) return null
    const url = new URL(saved.href, location.origin)
    return url.origin === location.origin && url.pathname === "/" ? saved : null
  } catch {
    return null
  }
}

export function restoreMenuPosition() {
  const saved = readMenuPosition()
  if (saved?.href === location.pathname + location.search) {
    window.scrollTo({ top: saved.y, behavior: "instant" })
    try { sessionStorage.removeItem(key) } catch { /* Storage is optional. */ }
  }
}

export function useMenuReturnHref() {
  const [href, setHref] = useState("/")
  useEffect(() => { setHref(readMenuPosition()?.href ?? "/") }, [])
  return href
}

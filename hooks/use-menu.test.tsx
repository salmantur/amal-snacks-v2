import type { PropsWithChildren } from "react"
import { renderHook, waitFor } from "@testing-library/react"
import { SWRConfig } from "swr"
import { afterEach, describe, expect, it, vi } from "vitest"
import { useMenu } from "./use-menu"

const item = { id: "tea", name: "شاي" }

function mountMenu(fallback?: { data: typeof item[]; error: string | null }) {
  const cache = new Map()
  const config = {
    provider: () => cache,
    fallback: fallback ? { "/api/menu": fallback } : {},
    errorRetryInterval: 20,
  }
  const wrapper = ({ children }: PropsWithChildren) => <SWRConfig value={config}>{children}</SWRConfig>
  return renderHook(useMenu, { wrapper })
}

function failedMenu() {
  return Response.json({ data: null, error: "Unable to load menu" }, { status: 500 })
}

afterEach(() => vi.unstubAllGlobals())

describe("public menu revalidation", () => {
  it("keeps the server-rendered menu through a 500 and retries to a genuinely empty menu", async () => {
    let finishRetry!: (value: Response) => void
    const retry = new Promise<Response>((resolve) => { finishRetry = resolve })
    const fetchMenu = vi.fn().mockResolvedValueOnce(failedMenu()).mockReturnValueOnce(retry)
    vi.stubGlobal("fetch", fetchMenu)
    const { result } = mountMenu({ data: [item], error: null })
    await waitFor(() => expect(fetchMenu).toHaveBeenCalledTimes(2))
    expect(result.current).toMatchObject({ menuItems: [item], error: null, isLoading: false })
    finishRetry(Response.json({ data: [], error: null }))
    await waitFor(() => expect(result.current).toEqual({ menuItems: [], error: null, isLoading: false }))
  })

  it("exposes a renderable error when the server fallback also failed, then recovers", async () => {
    let finishRetry!: (value: Response) => void
    const retry = new Promise<Response>((resolve) => { finishRetry = resolve })
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(failedMenu()).mockReturnValueOnce(retry))
    const { result } = mountMenu({ data: [], error: "Unable to load menu" })
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
    expect(result.current.error).toMatch(/تعذر تحميل القائمة/)
    finishRetry(Response.json({ data: [item], error: null }))
    await waitFor(() => expect(result.current).toMatchObject({ menuItems: [item], error: null, isLoading: false }))
  })
})

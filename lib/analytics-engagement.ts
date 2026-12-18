// The tag document never takes focus. Measure the actual storefront, consume
// each foreground interval once and never send a synthetic minimum duration.
export function observeEngagement(flush: () => void) {
  let started: number | undefined
  let elapsed = 0
  function pause() {
    if (started !== undefined) elapsed += performance.now() - started
    started = undefined
  }
  function resume() {
    if (started === undefined && document.visibilityState === "visible" && document.hasFocus()) {
      started = performance.now()
    }
  }
  function visibility() {
    if (document.visibilityState === "visible") resume()
    else {
      pause()
      flush()
    }
  }
  resume()
  window.addEventListener("focus", resume)
  window.addEventListener("blur", pause)
  document.addEventListener("visibilitychange", visibility)
  return {
    take() {
      pause()
      const duration = Math.floor(elapsed)
      elapsed -= duration
      resume()
      return duration
    },
    stop() {
      window.removeEventListener("focus", resume)
      window.removeEventListener("blur", pause)
      document.removeEventListener("visibilitychange", visibility)
    },
  }
}

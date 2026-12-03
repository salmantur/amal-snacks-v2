import { describe, expect, it } from "vitest"
import { getSelectedTrayAddonTotal, getTrayAddonPrice, parseTrayAddonAmount, replaceTrayAddon, resolveTrayAddonSelections } from "./tray-addons"

describe("admin tray fee", () => {
  const legacy = "مع الصينية ( ٥٠ ريال )"

  it("accepts Arabic and Western amounts through two decimal places", () => {
    expect(parseTrayAddonAmount("٧٠٫٥٠")).toBe(70.5)
    expect(parseTrayAddonAmount("70.50")).toBe(70.5)
    expect(parseTrayAddonAmount(" ")).toBe(0)
    expect(parseTrayAddonAmount("-50")).toBeNull()
    expect(parseTrayAddonAmount("1.234")).toBeNull()
  })

  it("preserves other choices and stores the fee in the format checkout reads", () => {
    const options = ["بدون سكر", legacy]
    expect(replaceTrayAddon(options, 50)).toEqual(options)
    const updated = replaceTrayAddon(options, 75.5)
    expect(updated).toEqual(["بدون سكر", "مع الصينية (75.5 ريال)"])
    expect(getTrayAddonPrice(updated[1])).toBe(75.5)
    const resolved = resolveTrayAddonSelections(updated, [legacy])
    expect(resolved).toEqual(["مع الصينية (75.5 ريال)"])
    expect(getSelectedTrayAddonTotal(updated, resolved)).toBe(75.5)
    expect(replaceTrayAddon(updated, 0)).toEqual(["بدون سكر"])
    expect(resolveTrayAddonSelections(["بدون سكر"], ["بدون سكر", legacy])).toEqual(["بدون سكر"])
  })
})

function parseHex(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!match) return null
  const n = Number.parseInt(match[1]!, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

// WCAG relative luminance
function luminance(rgb: readonly number[]): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

// Light team colors (e.g. Steelers gold) fail contrast against white.
export function contrastTextColor(hex: string): string {
  const rgb = parseHex(hex)
  return rgb && luminance(rgb) > 0.45 ? "#1a1a1a" : "#fff"
}

type Rgb = readonly number[]

const FALLBACK_FILL = [90, 74, 148]

// 0.183 is the brightest luminance that keeps white text at WCAG AA (4.5:1).
function darkenForWhiteText(rgb: Rgb): Rgb {
  let fill = rgb
  while (luminance(fill) > 0.183) fill = fill.map((c) => c * 0.96)
  return fill
}

function oklab(rgb: Rgb): Rgb {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

function looksAlike(a: Rgb, b: Rgb): boolean {
  const [labA, labB] = [oklab(a), oklab(b)]
  return Math.hypot(...labA.map((v, i) => v - labB[i]!)) < 0.1
}

function toCss(rgb: Rgb): string {
  return `rgb(${rgb.map(Math.round).join(" ")})`
}

export function matchupFills(left: string | null, right: string | null): [string, string] {
  const a = darkenForWhiteText(parseHex(left ?? "") ?? FALLBACK_FILL)
  const b = darkenForWhiteText(parseHex(right ?? "") ?? FALLBACK_FILL)
  if (!looksAlike(a, b)) return [toCss(a), toCss(b)]

  const darker = b.map((c) => c * 0.5)
  const lighter = darkenForWhiteText(b.map((c) => c + (255 - c) * 0.3))
  return [toCss(a), toCss(looksAlike(a, darker) ? lighter : darker)]
}

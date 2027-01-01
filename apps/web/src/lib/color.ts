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

// 0.183 is the brightest luminance that keeps white text at WCAG AA (4.5:1).
export function whiteTextFill(hex: string): string {
  let rgb: number[] = parseHex(hex) ?? [90, 74, 148]
  while (luminance(rgb) > 0.183) rgb = rgb.map((c) => c * 0.96)
  return `rgb(${rgb.map(Math.round).join(" ")})`
}

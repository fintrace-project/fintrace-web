import type { CSSProperties } from 'react'

// [accent, soft tint]; white text on the accent and the accent on its tint must each reach 4.5:1.
// 16 OKLCH hues 22.5° apart, the medium tones first, then the deep ones. Each half runs in bit-reversed hue order,
// so the first 2, 4, 8 and 16 entries are spread evenly round the wheel and a short prefix holds no near pair.
const palette: [string, string][] = [
  ['#3966cf', '#e6f1ff'],
  ['#8a6605', '#f9efdc'],
  ['#b73b78', '#ffe8f1'],
  ['#067b65', '#e0f6ef'],
  ['#8e4ebb', '#f6ebff'],
  ['#4f7700', '#eaf4df'],
  ['#bd4009', '#ffeae2'],
  ['#03768f', '#e0f4fb'],
  ['#6c5acc', '#eeeeff'],
  ['#746f04', '#f2f2dd'],
  ['#bf394d', '#ffe9e9'],
  ['#06797b', '#e0f5f5'],
  ['#a7439d', '#fde9f9'],
  ['#067d3d', '#e2f6e6'],
  ['#a05a01', '#ffecdc'],
  ['#0671aa', '#dff3ff'],
  ['#1b43a9', '#e6f1ff'],
  ['#624804', '#f7efe1'],
  ['#900e57', '#ffe8f1'],
  ['#045747', '#e4f5ef'],
  ['#6c2a96', '#f6ebff'],
  ['#385502', '#eaf4e1'],
  ['#892b01', '#ffeae2'],
  ['#005365', '#e3f3f9'],
  ['#4e37a7', '#eeeeff'],
  ['#524e01', '#f2f1e1'],
  ['#98062e', '#ffe9e9'],
  ['#065557', '#e4f4f4'],
  ['#821d7a', '#fde9f9'],
  ['#005929', '#e4f6e7'],
  ['#733f00', '#fdede0'],
  ['#04517b', '#e3f3ff'],
]

// Core stores no colour: the id picks one, so a workspace or a user keeps its colour on every device.
function paletteOf(id: string): [string, string] {
  let hash = 0
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0
  }
  return palette[Math.abs(hash) % palette.length]!
}

export function accentOf(id: string): CSSProperties {
  const [accent, soft] = paletteOf(id)
  return { '--ws': accent, '--ws-soft': soft } as CSSProperties
}

// The accent itself, for a canvas, which reads no CSS variable
export const accentColour = (id: string) => paletteOf(id)[0]

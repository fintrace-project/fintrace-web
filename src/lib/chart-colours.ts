import type { ChartColours } from '@/core/charts/time-chart'

// The design tokens as the element resolves them: the workspace's accent, muted text, hairlines, the money
// colours. Painted on a 1×1 canvas and read back as rgba, since ECharts parses no oklch() and the dark theme's
// tokens are oklch.
export function coloursOf(element: HTMLElement): ChartColours {
  const style = getComputedStyle(element)
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const token = (name: string) => {
    const value = style.getPropertyValue(name).trim()
    if (!context) return value
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = value
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    return `rgba(${r}, ${g}, ${b}, ${(a! / 255).toFixed(3)})`
  }
  return {
    line: token('--ws'),
    ink: token('--foreground'),
    text: token('--muted-foreground'),
    grid: token('--border'),
    positive: token('--positive'),
    negative: token('--negative'),
    surface: token('--card'),
  }
}

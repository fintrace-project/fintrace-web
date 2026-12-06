// A sparkline's geometry: no figure here is shown, only drawn

// Each value's height from 0 to 1 on a scale that always takes in zero, so a positive balance never sits on the
// bottom edge and a debt never floats above it
export function zeroBasedHeights(values: number[]): number[] {
  const low = Math.min(0, ...values)
  const high = Math.max(0, ...values)
  if (high === low) return values.map(() => 0)
  return values.map((value) => (value - low) / (high - low))
}

// A monotone cubic through the points (Fritsch–Carlson): no overshoot past a peak or below a trough. The points'
// x must increase.
export function monotonePath(points: [x: number, y: number][]): string {
  const n = points.length
  if (n === 0) return ''
  const [x0, y0] = points[0]!
  if (n === 1) return `M${x0},${y0}`

  const slopes = points.slice(1).map(([x, y], i) => (y - points[i]![1]) / (x - points[i]![0]))
  const tangents = points.map((_, i) =>
    i === 0
      ? slopes[0]!
      : i === n - 1
        ? slopes[n - 2]!
        : slopes[i - 1]! * slopes[i]! <= 0
          ? 0
          : (slopes[i - 1]! + slopes[i]!) / 2,
  )
  slopes.forEach((slope, i) => {
    if (slope === 0) {
      tangents[i] = 0
      tangents[i + 1] = 0
      return
    }
    const a = tangents[i]! / slope
    const b = tangents[i + 1]! / slope
    const h = a * a + b * b
    if (h > 9) {
      const t = 3 / Math.sqrt(h)
      tangents[i] = t * a * slope
      tangents[i + 1] = t * b * slope
    }
  })

  let path = `M${x0},${y0}`
  for (let i = 0; i < n - 1; i++) {
    const [xa, ya] = points[i]!
    const [xb, yb] = points[i + 1]!
    const third = (xb - xa) / 3
    path += ` C${xa + third},${ya + tangents[i]! * third} ${xb - third},${yb - tangents[i + 1]! * third} ${xb},${yb}`
  }
  return path
}

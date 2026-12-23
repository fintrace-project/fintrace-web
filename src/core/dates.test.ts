import { describe, expect, test } from 'vitest'
import { justBeforeAnchor, outsideGap } from './dates'

describe('booking an anchor difference', () => {
  test('is dated a microsecond before the anchor, at its offset', () => {
    expect(justBeforeAnchor('2026-03-15T10:00:00+09:00', '2026-03-01T10:00:00-05:00')).toBe(
      '2026-03-15T09:59:59.999999+09:00',
    )
  })

  test('finds no room between anchors a microsecond apart, written at different offsets', () => {
    expect(justBeforeAnchor('2026-03-15T01:00:00.000001+09:00', '2026-03-14T11:00:00-05:00')).toBeNull()
  })

  test('judges the side of the gap by instant, not by the wall clock', () => {
    const anchorAt = '2026-03-15T10:00:00+09:00'
    const previousAt = '2026-03-14T10:00:00+09:00'

    // 21:30 in New York on the 14th is 10:30 in Tokyo on the 15th, after the anchor though earlier as text
    expect(outsideGap('2026-03-14T21:30:00-04:00', anchorAt, previousAt)).toBe('AFTER')
    expect(outsideGap('2026-03-14T08:00:00-04:00', anchorAt, previousAt)).toBeNull()
    // the previous anchor's own instant, written in New York, is on its side of the gap
    expect(outsideGap('2026-03-13T21:00:00-04:00', anchorAt, previousAt)).toBe('BEFORE')
  })
})

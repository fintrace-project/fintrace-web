import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { feedDays } from './feed-rows'

const row = (id: string, occurredAt: string) => ({ id, occurredAt })

describe('the feed by day, read in New York', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/New_York')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test("a row written in Tokyo groups on its own date, not the reader's", () => {
    // 01:00 in Tokyo on 15 March is still the 14th in New York
    const days = feedDays([row('a', '2026-03-15T01:00:00+09:00')])

    expect(days).toEqual([{ day: '2026-03-15', items: [row('a', '2026-03-15T01:00:00+09:00')] }])
  })

  test('a date brought back by a row at another offset rejoins its panel', () => {
    // Newest instant first: New York's 23:00 on the 14th falls between two Tokyo rows of the 15th
    const days = feedDays([
      row('tokyo-late', '2026-03-15T14:00:00+09:00'),
      row('new-york', '2026-03-14T23:00:00-04:00'),
      row('tokyo-early', '2026-03-15T11:00:00+09:00'),
    ])

    expect(days.map(({ day, items }) => [day, items.map((each) => each.id)])).toEqual([
      ['2026-03-15', ['tokyo-late', 'tokyo-early']],
      ['2026-03-14', ['new-york']],
    ])
  })
})

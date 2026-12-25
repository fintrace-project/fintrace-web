import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { formatDateTime, formatMinutesAgo, initials } from './format'

test('time ago is in minutes up to an hour, then in whole hours', () => {
  expect(formatMinutesAgo(59)).toMatch(/59 min/)
  expect(formatMinutesAgo(60)).toMatch(/1 hr/)
  expect(formatMinutesAgo(179)).toMatch(/2 hr/)
})

describe('a time shown in New York', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/New_York')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('reads as written, at whatever offset it was written', () => {
    expect(formatDateTime('2026-03-15T01:00:00+09:00')).toBe(formatDateTime('2026-03-15T01:00:00-04:00'))
    expect(formatDateTime('2026-03-15T01:00:00+09:00')).toMatch(/1:00/)
  })

  test("is not moved by a gap in the reader's own zone", () => {
    expect(formatDateTime('2026-03-08T02:30:00+09:00')).toMatch(/2:30/)
  })
})

describe('initials', () => {
  test('are taken from letters and digits, else the first symbol whole', () => {
    expect(initials('Dr. Smith')).toBe('DS')
    expect(initials('\u{1D518}nion')).toBe('\u{1D518}N')
    expect(initials('\u{1F3D6}\uFE0F')).toBe('\u{1F3D6}\uFE0F')
  })
})

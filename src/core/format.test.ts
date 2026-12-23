import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { formatDateTime } from './format'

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

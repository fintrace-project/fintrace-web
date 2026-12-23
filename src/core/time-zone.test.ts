import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import {
  browserZone,
  compareInstants,
  instantOf,
  localDateOf,
  microsecondBefore,
  sentAt,
  wallClockOf,
  withOffset,
} from './time-zone'

// Node re-reads TZ when it is assigned, so each block runs in a zone of its own, never the machine's
function inZone(zone: string) {
  beforeEach(() => {
    vi.stubEnv('TZ', zone)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })
}

describe('in New York', () => {
  inZone('America/New_York')

  test('the browser zone is the one the system runs in', () => {
    expect(browserZone()).toBe('America/New_York')
  })

  test('a July date keeps the summer offset when typed in December', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-15T12:00:00Z'))

    expect(withOffset('2026-07-15T23:30')).toBe('2026-07-15T23:30:00-04:00')
  })

  test('a January date takes the winter offset when typed in July', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-07-15T12:00:00Z'))

    expect(withOffset('2026-01-15T23:30')).toBe('2026-01-15T23:30:00-05:00')
  })

  test('a time in the spring gap moves forward by the gap', () => {
    expect(withOffset('2026-03-08T02:30')).toBe('2026-03-08T03:30:00-04:00')
  })

  test('a time in the autumn overlap takes the earlier offset', () => {
    expect(withOffset('2026-11-01T01:30')).toBe('2026-11-01T01:30:00-04:00')
  })

  test("a row written in Tokyo keeps its own date and time, not the reader's", () => {
    expect(localDateOf('2026-03-15T01:00:00+09:00')).toBe('2026-03-15')
    expect(wallClockOf('2026-03-15T01:00:00+09:00')).toBe('2026-03-15T01:00')
  })
})

describe('what a form sends, in New York', () => {
  inZone('America/New_York')

  test("an edit that leaves a Tokyo row's time alone sends it back unchanged", () => {
    expect(sentAt('2026-03-15T01:00', '2026-03-15T01:00:00.123456+09:00')).toBe(
      '2026-03-15T01:00:00.123456+09:00',
    )
  })

  test("a time typed anew takes the browser's offset for its date", () => {
    expect(sentAt('2026-03-15T02:00', '2026-03-15T01:00:00+09:00')).toBe('2026-03-15T02:00:00-04:00')
    expect(sentAt('2026-07-15T23:30')).toBe('2026-07-15T23:30:00-04:00')
  })
})

describe('in Tokyo', () => {
  inZone('Asia/Tokyo')

  test('every date takes the one offset the zone has', () => {
    expect(withOffset('2026-07-15T23:30')).toBe('2026-07-15T23:30:00+09:00')
    expect(withOffset('2026-01-15T00:00')).toBe('2026-01-15T00:00:00+09:00')
  })
})

describe('instants', () => {
  test('the same moment written at two offsets is equal', () => {
    expect(compareInstants('2026-03-15T01:00:00+09:00', '2026-03-14T11:00:00-05:00')).toBe(0)
    expect(compareInstants('2026-03-14T16:00:00Z', '2026-03-15T01:00+09:00')).toBe(0)
  })

  test('the order is by instant, not by the text', () => {
    expect(compareInstants('2026-03-15T01:00:00+09:00', '2026-03-14T12:00:00-05:00')).toBe(-1)
  })

  test('one microsecond apart is apart', () => {
    expect(compareInstants('2026-03-15T01:00:00.000001+09:00', '2026-03-15T01:00:00+09:00')).toBe(1)
    expect(
      instantOf('2026-03-15T01:00:00.000002+09:00') - instantOf('2026-03-15T01:00:00.000001+09:00'),
    ).toBe(1n)
  })

  test('a microsecond before keeps the offset, across midnight and from UTC', () => {
    expect(microsecondBefore('2026-03-15T00:00:00+09:00')).toBe('2026-03-14T23:59:59.999999+09:00')
    expect(microsecondBefore('2026-03-15T10:00:00.000001-05:00')).toBe('2026-03-15T10:00:00.000000-05:00')
    expect(microsecondBefore('2026-01-01T00:00:00Z')).toBe('2025-12-31T23:59:59.999999Z')
  })

  test('a time without an offset is refused', () => {
    expect(() => instantOf('2026-03-15T01:00:00')).toThrow()
  })
})

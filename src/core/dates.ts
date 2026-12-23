import { compareInstants, microsecondBefore } from './time-zone'

// Calendar dates and the browser's wall clock; times with their offset are in time-zone.ts (§6.4)
const pad = (n: number) => String(n).padStart(2, '0')

export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// A `YYYY-MM-DD` as local midnight, for widgets that take a Date; `isoDate` turns it back
export function localDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year!, month! - 1, day!)
}

// Calendar arithmetic on the date's own fields, so no time zone and no daylight-saving shift enters it
export function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  return isoDate(new Date(year!, month! - 1, day! + days))
}

// When an operation booking an anchor's difference happened: just before the anchor, at its offset, since one
// at its instant counts in neither the difference nor the balance after it, and after the previous anchor, or
// it would fill that one's gap (§4.6). Null when nothing lies between the two, as among import's anchors 1 µs
// apart.
export function justBeforeAnchor(anchorAt: string, previousAt: string | undefined): string | null {
  const at = microsecondBefore(anchorAt)
  return previousAt === undefined || compareInstants(at, previousAt) > 0 ? at : null
}

// Which side of the gap an operation dated `at` lands on, or null inside it: at either anchor's own instant it
// explains neither difference (§4.6). All three carry their offsets and compare as instants.
export function outsideGap(
  at: string,
  anchorAt: string,
  previousAt: string | undefined,
): 'AFTER' | 'BEFORE' | null {
  if (compareInstants(at, anchorAt) >= 0) {
    return 'AFTER'
  }
  return previousAt !== undefined && compareInstants(at, previousAt) <= 0 ? 'BEFORE' : null
}

export function nowLocal(): string {
  const d = new Date()
  return `${isoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

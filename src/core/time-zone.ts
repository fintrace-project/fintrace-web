// Times travel with the offset of their own date (§6.4, §6.5): typed in the browser's zone, shown and grouped
// as written, compared by instant.
const pad = (n: number) => String(n).padStart(2, '0')

const OFFSET_DATE_TIME = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/

export const browserZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone

// A form's `YYYY-MM-DDTHH:mm` in the browser's zone, at the offset that date has there rather than today's.
// The Date resolves a spring-forward gap time forward and an autumn overlap to its earlier offset, as Java does.
export function withOffset(local: string): string {
  const [year, month, day] = local.slice(0, 10).split('-').map(Number)
  const [hours, minutes, seconds = 0] = local.slice(11).split(':').map(Number)
  const d = new Date(year!, month! - 1, day!, hours!, minutes!, seconds)
  const east = -d.getTimezoneOffset()
  const sign = east < 0 ? '-' : '+'
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `${sign}${pad(Math.floor(Math.abs(east) / 60))}:${pad(Math.abs(east) % 60)}`
  )
}

// What a form sends: while the field still shows the row's own time, that time unchanged, so an edit made in
// another zone moves nothing; a time typed anew takes the browser's offset for its date
export const sentAt = (value: string, original?: string): string =>
  original !== undefined && wallClockOf(original) === value ? original : withOffset(value)

// The date as written, whatever zone the reader is in
export const localDateOf = (at: string): string => at.slice(0, 10)

// The date and minute as written, the shape a form edits
export const wallClockOf = (at: string): string => at.slice(0, 16)

// Microseconds since the epoch, exact: a Date stops at milliseconds and import's anchors sit 1 µs apart
export function instantOf(at: string): bigint {
  const match = OFFSET_DATE_TIME.exec(at)
  if (!match) {
    throw new Error(`Not a date-time with an offset: ${at}`)
  }
  const [, date, minute, seconds = '00', fraction = '', offset] = match
  const millis = Date.parse(`${date}T${minute}:${seconds}${offset}`)
  return BigInt(millis) * 1000n + BigInt(fraction.padEnd(6, '0').slice(0, 6))
}

export const compareInstants = (a: string, b: string): number => {
  const difference = instantOf(a) - instantOf(b)
  return difference < 0n ? -1 : difference > 0n ? 1 : 0
}

// The instant one microsecond earlier, written at the same offset. UTC fields serve only as a calculator.
export function microsecondBefore(at: string): string {
  const offset = OFFSET_DATE_TIME.exec(at)?.[5] ?? 'Z'
  const east =
    offset === 'Z'
      ? 0
      : (offset.startsWith('-') ? -1 : 1) * (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4)))
  const local = instantOf(at) - 1n + BigInt(east) * 60_000_000n
  const d = new Date(Number(local / 1_000_000n) * 1000)
  return (
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}` +
    `.${String(local % 1_000_000n).padStart(6, '0')}${offset}`
  )
}

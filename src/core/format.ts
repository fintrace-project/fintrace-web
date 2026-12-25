import type { AccountBalance, OperationFeedItem, UserProfile } from '@/core/api'

// Display only: every figure comes from Core, the client never computes money.
const money = new Map<string, Intl.NumberFormat>()

function moneyFormat(currency: string): Intl.NumberFormat {
  let format = money.get(currency)
  if (!format) {
    // At least two decimals: Intl's customary digits would round Core's 69,807.05 RSD to 69,807
    format = new Intl.NumberFormat(undefined, { style: 'currency', currency, minimumFractionDigits: 2 })
    money.set(currency, format)
  }
  return format
}

export function formatMoney(amount: number, currency: string): string {
  return moneyFormat(currency).format(amount)
}

// The figure cut at its decimal separator, so the cents can be set smaller; a true minus, as in the feeds
export function splitMoney(amount: number, currency: string): { whole: string; fraction: string } {
  const parts = moneyFormat(currency).formatToParts(amount)
  const cut = parts.findIndex((part) => part.type === 'decimal')
  const text = (from: number, to?: number) =>
    parts
      .slice(from, to)
      .map((part) => (part.type === 'minusSign' ? '−' : part.value))
      .join('')
  return cut < 0 ? { whole: text(0), fraction: '' } : { whole: text(0, cut), fraction: text(cut) }
}

// "€" for EUR, "$" for USD: the currency's narrow sign, as Intl writes it beside a figure
export const currencySymbol = (currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((part) => part.type === 'currency')?.value ?? currency

export const formatBalance = (balance: AccountBalance | undefined) =>
  // Intl writes a hyphen; the feeds' figures carry a true minus
  balance ? formatMoney(balance.balance, balance.currency).replace('-', '−') : '—'

// The wire's amount is a magnitude: the sign is written from what the caller knows, the figure left as Core sent it
export const formatSignedMagnitude = (amount: number, currency: string, positive: boolean) =>
  `${positive ? '+' : '−'}${formatMoney(amount, currency)}`

export const formatOperationAmount = ({ amount, currency, kind }: OperationFeedItem) =>
  formatSignedMagnitude(amount, currency, kind === 'INCOME')

const rate = new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 })

export const formatRate = (value: number) => rate.format(value)

const chipRate = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Core's rate into the target turned round, for the balance widget's chip: what one unit of the target is worth in
// the row's currency (1 € = 117.78), the one rate the client computes, for showing only
export const formatInverseRate = (rate: number) => chipRate.format(1 / rate)

const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 0 })

// "42%", for one of Core's ratios (0.4200); Intl scales it, the client computes nothing
export const formatPercent = (ratio: number) => percent.format(ratio)

const signedPercent = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 0,
  signDisplay: 'exceptZero',
})

// "+150%" or "−49%", a change; a difference that rounds to no percent has no sign
export const formatSignedPercent = (ratio: number) => signedPercent.format(ratio).replace('-', '−')

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export const formatShortDate = (iso: string) => shortDate.format(new Date(`${iso.slice(0, 10)}T00:00`))

const month = new Intl.DateTimeFormat(undefined, { month: 'short' })

// "Nov", for a month's first day
export const formatMonth = (iso: string) => month.format(new Date(`${iso.slice(0, 10)}T00:00`))

const monthYear = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

// "November 2026", for a month's first day
export const formatMonthYear = (iso: string) => monthYear.format(new Date(`${iso.slice(0, 10)}T00:00`))

const dateTime = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

// A time as written, whatever the reader's zone: its fields placed in UTC and read back from UTC, so neither the
// offset nor a daylight-saving gap of the reader's own zone moves it
export function formatDateTime(at: string) {
  const [year, month, day] = at.slice(0, 10).split('-').map(Number)
  const [hours, minutes] = at.slice(11, 16).split(':').map(Number)
  return dateTime.format(new Date(Date.UTC(year!, month! - 1, day!, hours!, minutes!)))
}

const feedDay = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export const formatFeedDay = (iso: string) => feedDay.format(new Date(`${iso.slice(0, 10)}T00:00`))

const shortDay = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

// "Sat, 14 Jun 2025", where a day heads a strip of figures
export const formatShortDay = (iso: string) => shortDay.format(new Date(`${iso.slice(0, 10)}T00:00`))

const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' })

// "Sat", for a date's weekday
export const formatWeekday = (iso: string) => weekday.format(new Date(`${iso.slice(0, 10)}T00:00`))

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']

const dateOf = (day: string) => new Date(2024, 0, 1 + DAYS.indexOf(day))

// "Sat", for Core's day of the week: 1 January 2024 was a Monday
export const formatDayOfWeek = (day: string) => weekday.format(dateOf(day))

const longWeekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' })

// "Saturday", for Core's day of the week
export const formatLongDayOfWeek = (day: string) => longWeekday.format(dateOf(day))

const pickerDay = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
const pickerDayOfYear = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

// The locale's first day of the week, 1 Monday … 7 Sunday; Monday where the browser cannot tell (Firefox)
export function firstDayOfWeek(): number {
  const locale = new Intl.Locale(new Intl.DateTimeFormat().resolvedOptions().locale) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }
    weekInfo?: { firstDay: number }
  }
  return locale.getWeekInfo?.().firstDay ?? locale.weekInfo?.firstDay ?? 1
}

// "Thu 5 Nov", the year added only when it is not today's
export const formatPickerDay = (iso: string, today: string) =>
  (iso.slice(0, 4) === today.slice(0, 4) ? pickerDay : pickerDayOfYear).format(
    new Date(`${iso.slice(0, 10)}T00:00`),
  )

// Up to two letters: the first of each of the first two words, or the first two of a single word.
// A name with neither letters nor digits shows its first symbol.
export function initials(name: string): string {
  const [first, second] = name.match(/[\p{L}\p{N}]+/gu) ?? []
  if (first === undefined) {
    const [symbol] = new Intl.Segmenter().segment(name)
    return symbol?.segment ?? ''
  }
  // By code points, so a letter outside the Basic Multilingual Plane is not cut in half
  const letters = second ? [[...first][0], [...second][0]] : [...first].slice(0, 2)
  return letters.join('').toUpperCase()
}

// "Andrey Sosnov" from the token's names, or the username when the realm holds none
export function displayName(user: UserProfile): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ')
  return name || user.username
}

const count = new Intl.NumberFormat()

export const formatCount = (n: number) => count.format(n)

const compact = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 })

// "80K", "−40K", "1.2M": an axis's figure where the currency is named elsewhere; a true minus, as in the feeds
export const formatCompact = (n: number) => compact.format(n).replace('-', '−')

const compactMoney = new Map<string, Intl.NumberFormat>()

// "€1.2K" for 1,264: a glance at a figure shown in full elsewhere. Cut rather than rounded, so it never claims more
// than the figure.
export function formatCompactMoney(amount: number, currency: string): string {
  let format = compactMoney.get(currency)
  if (!format) {
    format = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      notation: 'compact',
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
      roundingMode: 'trunc',
    })
    compactMoney.set(currency, format)
  }
  return format.format(amount).replace('-', '−')
}

const wholeMoney = new Map<string, Intl.NumberFormat>()

// "€356" for 355.80: a figure on a chart, rounded to the whole unit, the full one a tap or a screen reader away
export function formatWholeMoney(amount: number, currency: string): string {
  let format = wholeMoney.get(currency)
  if (!format) {
    format = new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 })
    wholeMoney.set(currency, format)
  }
  return format.format(amount).replace('-', '−')
}

const signedWholeMoney = new Map<string, Intl.NumberFormat>()

// "+€8,650" or "−€1,700": a change on a chart, whole units as formatWholeMoney
export function formatSignedWholeMoney(amount: number, currency: string): string {
  let format = signedWholeMoney.get(currency)
  if (!format) {
    format = new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      signDisplay: 'exceptZero',
    })
    signedWholeMoney.set(currency, format)
  }
  return format.format(amount).replace('-', '−')
}

const ago = new Intl.RelativeTimeFormat(undefined, { style: 'short' })

// "2 min. ago", or in hours from an hour on
export const formatMinutesAgo = (minutes: number) =>
  minutes < 60 ? ago.format(-minutes, 'minute') : ago.format(-Math.floor(minutes / 60), 'hour')

// Bytes, kilobytes or megabytes, the unit's name written by Intl in the user's language
export function formatBytes(bytes: number): string {
  const [value, unit] =
    bytes < 1024
      ? [bytes, 'byte']
      : bytes < 1024 * 1024
        ? [bytes / 1024, 'kilobyte']
        : [bytes / (1024 * 1024), 'megabyte']
  return new Intl.NumberFormat(undefined, { style: 'unit', unit, maximumFractionDigits: 1 }).format(value)
}

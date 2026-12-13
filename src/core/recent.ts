// Core's `touchedAt`: the last write that named the item, null when none has (§4.13). One wall-clock format, so
// the strings compare as the times do.
interface Touched {
  touchedAt?: string | null
}

// The latest of a group's touches, undefined when none of them is touched
export const latestTouch = (items: Touched[]) =>
  items.reduce<string | undefined>(
    (latest, { touchedAt }) => (touchedAt && (!latest || touchedAt > latest) ? touchedAt : latest),
    undefined,
  )

// Newest first, the never-touched after them; a tie keeps the order given
export const byTouch = (a: string | null | undefined, b: string | null | undefined) =>
  a === b ? 0 : !a ? 1 : !b ? -1 : b.localeCompare(a)

export const byRecentUse = <T extends Touched>(items: T[]): T[] =>
  [...items].sort((a, b) => byTouch(a.touchedAt, b.touchedAt))

// The first `count`, keeping the chosen one in view: in the last place when it is not among them already
export function withChosen<T extends { id: string }>(items: T[], chosen: T | undefined, count: number): T[] {
  const first = items.slice(0, count)
  return chosen && !first.some((item) => item.id === chosen.id)
    ? [...first.slice(0, count - 1), chosen]
    : first
}

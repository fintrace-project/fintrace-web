export type Ticked = 'all' | 'some' | 'none'

// A group's checkbox from its members' ticks
export const tickedOf = (ids: string[], ticked: string[]): Ticked => {
  const on = ids.filter((id) => ticked.includes(id)).length
  return on === 0 ? 'none' : on === ids.length ? 'all' : 'some'
}

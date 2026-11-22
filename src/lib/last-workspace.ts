const KEY = 'fintrace.lastWorkspace'

// A convenience only: storage can be missing or throw (a private window, blocked site data)
export function rememberWorkspace(id: string): void {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // Entry falls back to the list
  }
}

export function lastWorkspace(): string | undefined {
  try {
    return localStorage.getItem(KEY) ?? undefined
  } catch {
    return undefined
  }
}

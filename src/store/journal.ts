import { emptyHistory, type Change, type History } from '../domain/history'

const KEY = 'time-grid-pending'

/**
 * IndexedDB saves later, so a reload right after a drop used to lose the drop.
 * Each change is first written here, which is immediate, and removed once the save is done.
 */
export function pending(): Change[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Change[]
  } catch {
    return []
  }
}

const write = (all: Change[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Storage is full or blocked. The save itself will report it.
  }
}

export const note = (c: Change) => write([...pending(), c])
export const settle = () => write(pending().slice(1))

const UNDO = 'time-grid-undo'

/** Undo has to survive a reload too. It is kept per tab, so one tab never undoes the work of another. */
export function recall(): History {
  try {
    return (JSON.parse(sessionStorage.getItem(UNDO) ?? 'null') as History | null) ?? emptyHistory
  } catch {
    return emptyHistory
  }
}

export function remember(h: History) {
  try {
    sessionStorage.setItem(UNDO, JSON.stringify(h))
  } catch {
    // Undo still works until the page closes.
  }
}

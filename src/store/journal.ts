import type { Change } from '../domain/history'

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

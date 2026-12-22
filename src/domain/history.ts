import type { CalEvent } from './event'

/** One change to one event. `before` is null when it is created, `after` is null when it is deleted. */
export type Change = { label: string; id: string; before: CalEvent | null; after: CalEvent | null }
export type History = { past: Change[]; future: Change[] }

export const LIMIT = 50
export const emptyHistory: History = { past: [], future: [] }

export const invert = (c: Change): Change => ({ ...c, before: c.after, after: c.before })

export function apply(events: CalEvent[], c: Change): CalEvent[] {
  const rest = events.filter((e) => e.id !== c.id)
  return c.after ? [...rest, c.after] : rest
}

export const record = (h: History, c: Change): History => ({ past: [...h.past, c].slice(-LIMIT), future: [] })

export function stepBack(h: History): [History, Change | undefined] {
  const c = h.past.at(-1)
  return c ? [{ past: h.past.slice(0, -1), future: [...h.future, c] }, c] : [h, undefined]
}

export function stepForward(h: History): [History, Change | undefined] {
  const c = h.future.at(-1)
  return c ? [{ past: [...h.past, c], future: h.future.slice(0, -1) }, c] : [h, undefined]
}

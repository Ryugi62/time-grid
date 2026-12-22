import type { CalEvent } from './event'

export type Placed = { event: CalEvent; column: number; columns: number }

/** Events share the width only while their real times overlap. Touching ends do not count. */
export function layoutDay(events: CalEvent[]): Placed[] {
  const sorted = [...events].sort((a, b) => a.start - b.start || b.end - a.end || a.id.localeCompare(b.id))
  const placed: Placed[] = []
  let group: Placed[] = []
  let groupEnd = -1

  const close = () => {
    const columns = Math.max(0, ...group.map((p) => p.column + 1))
    for (const p of group) p.columns = columns
    group = []
  }

  for (const event of sorted) {
    if (event.start >= groupEnd) close()
    const busy = new Set(group.filter((p) => p.event.end > event.start).map((p) => p.column))
    let column = 0
    while (busy.has(column)) column++
    const p = { event, column, columns: 1 }
    group.push(p)
    placed.push(p)
    groupEnd = Math.max(groupEnd, event.end)
  }
  close()
  return placed
}

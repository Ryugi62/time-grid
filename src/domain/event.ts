export type CalEvent = {
  id: string
  title: string
  /** 0 = Monday */
  day: number
  /** minutes from midnight */
  start: number
  end: number
}

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
export const STEP = 15
export const DAY_MINUTES = 24 * 60

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Whole steps moved. Less than half a step is no move, so a 10:07 event is never pulled to 10:00. */
export const snapDelta = (minutes: number) => Math.round(minutes / STEP) * STEP || 0

export function move(e: CalEvent, days: number, minutes: number): CalEvent {
  const length = e.end - e.start
  const start = clamp(e.start + minutes, 0, DAY_MINUTES - length)
  return { ...e, day: clamp(e.day + days, 0, 6), start, end: start + length }
}

/** Pull the bottom edge. An event keeps at least one step, or its own length if it was shorter. */
export function resize(e: CalEvent, minutes: number): CalEvent {
  const shortest = Math.min(STEP, e.end - e.start)
  return { ...e, end: clamp(e.end + minutes, e.start + shortest, DAY_MINUTES) }
}

export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export const sameTime = (a: CalEvent, b: CalEvent) => a.day === b.day && a.start === b.start && a.end === b.end

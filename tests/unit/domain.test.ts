import { describe, expect, it } from 'vitest'
import { drag, idle, type DragInput, type DragState } from '../../src/domain/drag'
import { move, resize, snapDelta, type CalEvent } from '../../src/domain/event'
import { apply, emptyHistory, invert, LIMIT, record, stepBack, stepForward, type Change } from '../../src/domain/history'
import { layoutDay } from '../../src/domain/layout'

const ev = (id: string, start: number, end: number, day = 0): CalEvent => ({ id, title: id, day, start, end })

describe('snapping', () => {
  it('moves in whole steps and ignores less than half a step', () => {
    expect([0, 7, -7, 8, -8, 22, 23].map(snapDelta)).toEqual([0, 0, 0, 15, -15, 15, 30])
  })
  it('keeps the odd minutes of a 10:07 event', () => {
    expect(move(ev('a', 607, 657), 0, snapDelta(16))).toMatchObject({ start: 622, end: 672 })
  })
  it('keeps the length at both ends of the day and the week', () => {
    expect(move(ev('a', 30, 90), -3, -60)).toMatchObject({ day: 0, start: 0, end: 60 })
    expect(move(ev('a', 1380, 1430, 6), 3, 60)).toMatchObject({ day: 6, start: 1390, end: 1440 })
  })
  it('never resizes to nothing or past midnight', () => {
    expect(resize(ev('a', 600, 630), -300).end).toBe(615)
    expect(resize(ev('a', 720, 725), -15).end).toBe(725)
    expect(resize(ev('a', 1400, 1430), 60).end).toBe(1440)
  })
})

describe('overlap', () => {
  const place = (list: CalEvent[]) => Object.fromEntries(layoutDay(list).map((p) => [p.event.id, [p.column, p.columns]]))
  it('keeps full width when one event ends as the next starts', () => {
    expect(place([ev('a', 600, 660), ev('b', 660, 720)])).toEqual({ a: [0, 1], b: [0, 1] })
  })
  it('reuses a free column inside a chain', () => {
    expect(place([ev('a', 600, 720), ev('b', 610, 640), ev('c', 650, 700)])).toEqual({ a: [0, 2], b: [1, 2], c: [1, 2] })
  })
  it('gives ten events at once ten columns', () => {
    const all = layoutDay(Array.from({ length: 10 }, (_, i) => ev(`e${i}`, 600, 660)))
    expect(new Set(all.map((p) => p.column)).size).toBe(10)
    expect(all.every((p) => p.columns === 10)).toBe(true)
  })
})

describe('drag states', () => {
  const go = (...inputs: DragInput[]) => inputs.reduce<DragState>(drag, idle)
  const press = (touch: boolean): DragInput => ({ type: 'press', id: 'a', edge: false, touch, x: 0, y: 0 })
  it('stays a click under 4px', () => {
    expect(go(press(false), { type: 'move', x: 2, y: 2 }).phase).toBe('pressed')
    expect(go(press(false), { type: 'move', x: 0, y: 4 }).phase).toBe('dragging')
  })
  it('treats an early finger move as a scroll', () => {
    expect(go(press(true), { type: 'move', x: 0, y: 20 })).toEqual(idle)
    expect(go(press(true), { type: 'hold' }, { type: 'move', x: 0, y: 20 })).toMatchObject({ phase: 'dragging', dy: 20 })
  })
  it('cancels from every step', () => {
    expect(go(press(false), { type: 'cancel' })).toEqual(idle)
    expect(go(press(false), { type: 'move', x: 9, y: 9 }, { type: 'cancel' })).toEqual(idle)
  })
})

describe('history', () => {
  const a = ev('a', 600, 660)
  const c: Change = { label: 'move', id: 'a', before: a, after: move(a, 1, 0) }
  it('undoes a move, a create and a delete', () => {
    for (const x of [c, { ...c, before: null }, { ...c, after: null }] as Change[]) {
      const start = x.before ? [x.before] : []
      expect(apply(apply(start, x), invert(x))).toEqual(start)
    }
  })
  it('goes back and forward, and a new change clears the future', () => {
    const [undone, first] = stepBack(record(emptyHistory, c))
    expect(first).toBe(c)
    expect(stepForward(undone)[1]).toBe(c)
    expect(record(undone, c).future).toEqual([])
    expect(stepBack(emptyHistory)[1]).toBeUndefined()
  })
  it('keeps the last 50 changes', () => {
    let h = emptyHistory
    for (let i = 0; i < LIMIT + 5; i++) h = record(h, c)
    expect(h.past).toHaveLength(LIMIT)
  })
})

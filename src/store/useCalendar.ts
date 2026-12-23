import { useCallback, useEffect, useRef, useState } from 'react'
import type { CalEvent } from '../domain/event'
import { apply, emptyHistory, invert, record, stepBack, stepForward, type Change, type History } from '../domain/history'
import { loadAll, save, seed } from './db'
import { note, pending, recall, remember, settle } from './journal'
import { sample } from './sample'

export type Notice = { text: string; undo: boolean; error: boolean } | null

/** The screen changes first. If the save fails, the change is taken back and the notice says so. `landed` hears the day undo and redo put an event on. */
export function useCalendar(landed: (day: number) => void) {
  const [events, setEvents] = useState<CalEvent[] | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const history = useRef(emptyHistory)
  const queue = useRef(Promise.resolve())
  const keep = useCallback((h: History) => remember((history.current = h)), [])

  useEffect(() => {
    loadAll()
      .then(async (saved) => {
        if (saved.length || localStorage.getItem('time-grid-seeded')) {
          const left = pending()
          setEvents(left.reduce(apply, saved))
          history.current = recall()
          const last = history.current.past.at(-1)
          if (last) setNotice({ text: `Last change: ${last.label}`, undo: true, error: false })
          for (const c of left) await save(c).then(settle)
          return
        }
        keep(emptyHistory)
        await seed(sample)
        localStorage.setItem('time-grid-seeded', '1')
        setEvents(sample)
      })
      .catch(() => {
        setEvents(sample)
        setNotice({ text: 'This browser blocks storage. Changes will not be kept.', undo: false, error: true })
      })
  }, [keep])

  const commit = useCallback((c: Change, onFail: () => void) => {
    setEvents((all) => apply(all ?? [], c))
    note(c)
    queue.current = queue.current
      .then(() => save(c))
      .then(
        settle,
        () => {
          settle()
          setEvents((all) => apply(all ?? [], invert(c)))
          onFail()
          setNotice({ text: `Not saved: ${c.label}. It is back as it was.`, undo: false, error: true })
        },
      )
  }, [])

  const run = useCallback(
    (c: Change) => {
      const before = history.current
      keep(record(before, c))
      setNotice({ text: c.label, undo: true, error: false })
      commit(c, () => keep(before))
    },
    [commit, keep],
  )

  const travel = useCallback(
    (step: typeof stepBack, forward: boolean) => {
      const before = history.current
      const [next, last] = step(before)
      if (!last) return
      const c = forward ? last : invert(last)
      keep(next)
      setNotice({ text: `${forward ? 'Redone' : 'Undone'}: ${c.label}`, undo: false, error: false })
      commit(c, () => keep(before))
      if (c.after) landed(c.after.day)
    },
    [commit, keep, landed],
  )

  const undo = useCallback(() => travel(stepBack, false), [travel])
  const redo = useCallback(() => travel(stepForward, true), [travel])
  const dismiss = useCallback(() => setNotice(null), [])
  return { events, notice, run, undo, redo, dismiss }
}

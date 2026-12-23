import { useCallback, useEffect, useState } from 'react'
import { clock, DAY_MINUTES, DAYS, sameTime, type CalEvent } from '../domain/event'
import { useCalendar } from '../store/useCalendar'
import { EventSheet } from './EventSheet'
import { TimeGrid } from './TimeGrid'
import { useView } from './useView'

const focusEvent = (id: string) =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus())

const Chevron = ({ path }: { path: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={path} /></svg>
)

export function App() {
  const { first, count, go } = useView()
  // With one day on screen, an event that goes back to another day would seem to be gone.
  const follow = useCallback((e: CalEvent) => { if (count === 1) go(e.day) }, [count, go])
  const { events, notice, run, undo, redo, dismiss } = useCalendar(follow)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = events?.find((e) => e.id === openId)

  const change = useCallback(
    (before: CalEvent, after: CalEvent) => {
      if (sameTime(before, after)) return
      const label = `${after.title}: ${DAYS[after.day]} ${clock(after.start)} - ${clock(after.end)}`
      run({ label, id: after.id, before, after })
      if (after.day < first || after.day >= first + count) go(after.day)
      if (!openId) focusEvent(after.id)
    },
    [run, first, count, go, openId],
  )

  const create = (day: number, start: number) => {
    const after = { id: crypto.randomUUID(), title: 'New event', day, start, end: Math.min(start + 60, DAY_MINUTES) }
    run({ label: 'New event added', id: after.id, before: null, after })
    setOpenId(after.id)
  }

  const close = () => {
    if (openId) focusEvent(openId)
    setOpenId(null)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (!openId && !e.altKey && e.key === 'ArrowLeft') go(first - 1)
      else if (!openId && !e.altKey && e.key === 'ArrowRight') go(first + 1)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [undo, redo, go, first, openId])

  return (
    <main>
      <header>
        <h1>Time Grid</h1>
        <p className="hint">Drag, tap, or focus an event and press Alt + arrows.</p>
        {count < 7 && (
          <nav aria-label="Days">
            <button type="button" onClick={() => go(first - 1)} disabled={first === 0} aria-label="Previous"><Chevron path="M10 3 5 8l5 5" /></button>
            <button type="button" onClick={() => go(first + 1)} disabled={first + count > 6} aria-label="Next"><Chevron path="m6 3 5 5-5 5" /></button>
          </nav>
        )}
      </header>
      {events ? (
        <TimeGrid events={events} first={first} count={count} onChange={change} onOpen={setOpenId} onCreate={create} onDay={go} />
      ) : (
        <div className="scroller skeleton" role="status" aria-label="Loading" />
      )}
      {open && (
        <EventSheet
          key={open.id}
          event={open}
          onChange={change}
          onRename={(title) => {
            if (title && title !== open.title) run({ label: `Renamed to ${title}`, id: open.id, before: open, after: { ...open, title } })
          }}
          onDelete={() => {
            run({ label: `${open.title} deleted`, id: open.id, before: open, after: null })
            setOpenId(null)
          }}
          onClose={close}
        />
      )}
      {notice && !open && (
        <div className={`toast${notice.error ? ' error' : ''}`} role={notice.error ? 'alert' : 'status'}>
          <span>{notice.text}</span>
          {notice.undo && <button type="button" onClick={undo}>Undo</button>}
          <button type="button" aria-label="Close message" onClick={dismiss}>×</button>
        </div>
      )}
    </main>
  )
}

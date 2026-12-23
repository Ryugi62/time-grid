import { useCallback, useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import { clock, DAY_MINUTES, move, resize, snapDelta, STEP, type CalEvent } from '../domain/event'
import { layoutDay } from '../domain/layout'
import { DragLayer } from './DragLayer'
import { EventBlock } from './EventBlock'
import { DayName, NowLine } from './Now'
import { useDrag } from './useDrag'

type Props = {
  events: CalEvent[]
  first: number
  count: number
  onChange: (before: CalEvent, after: CalEvent) => void
  onOpen: (id: string) => void
  onCreate: (day: number, start: number) => void
  onDay: (day: number) => void
}

export function TimeGrid({ events, first, count, onChange, onOpen, onCreate, onDay }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const days = Array.from({ length: count }, (_, i) => first + i)
  const columns = `repeat(${count}, minmax(0, 1fr))`

  useLayoutEffect(() => {
    if (scroller.current && canvas.current) scroller.current.scrollTop = (canvas.current.offsetHeight / 24) * 8.5
  }, [])

  const target = useCallback(
    (e: CalEvent, edge: boolean, dx: number, dy: number) => {
      const box = canvas.current!.getBoundingClientRect()
      const minutes = snapDelta((dy / box.height) * DAY_MINUTES)
      if (edge) return resize(e, minutes)
      const day = Math.min(first + count - 1, Math.max(first, e.day + Math.round(dx / (box.width / count))))
      return move(e, day - e.day, minutes)
    },
    [first, count],
  )
  const drop = useCallback(
    (id: string, edge: boolean, dx: number, dy: number) => {
      const e = events.find((x) => x.id === id)
      if (e) onChange(e, target(e, edge, dx, dy))
    },
    [events, onChange, target],
  )
  const scrollTop = useCallback(() => scroller.current?.scrollTop ?? 0, [])
  const { dragging, current, watch, press, swallowClick } = useDrag(drop, scrollTop)

  const landing = useCallback(() => {
    const s = current()
    const e = s.phase === 'dragging' ? events.find((x) => x.id === s.id) : undefined
    return e && s.phase === 'dragging' ? target(e, s.edge, s.dx, s.dy) : undefined
  }, [current, events, target])

  const keys = (e: CalEvent) => (k: KeyboardEvent) => {
    if (!k.altKey || !k.key.startsWith('Arrow')) return
    k.preventDefault()
    const minutes = k.key === 'ArrowUp' ? -STEP : k.key === 'ArrowDown' ? STEP : 0
    const by = k.key === 'ArrowLeft' ? -1 : k.key === 'ArrowRight' ? 1 : 0
    onChange(e, k.shiftKey && minutes ? resize(e, minutes) : move(e, by, minutes))
  }

  return (
    <div className="scroller" ref={scroller}>
      {count > 1 ? (
        <div className="head" style={{ gridTemplateColumns: `var(--gutter) ${columns}` }}>
          <span />
          {days.map((d) => <h2 key={d}><DayName day={d} /></h2>)}
        </div>
      ) : (
        <nav className="head week" aria-label="Week">
          {Array.from({ length: 7 }, (_, d) => (
            <button type="button" key={d} aria-current={d === first ? 'true' : undefined} onClick={() => onDay(d)}>
              <DayName day={d} />
            </button>
          ))}
        </nav>
      )}
      <div className="body">
        <ol className="hours" aria-hidden="true">
          {Array.from({ length: 24 }, (_, h) => <li key={h}>{h > 0 && clock(h * 60)}</li>)}
        </ol>
        <div className={`canvas${dragging ? ' moving' : ''}`} ref={canvas} style={{ gridTemplateColumns: columns }}>
          {days.map((day) => (
            <div
              key={day}
              className="day"
              data-day={day}
              onClick={(e) => {
                if (e.target !== e.currentTarget || swallowClick()) return
                const box = e.currentTarget.getBoundingClientRect()
                onCreate(day, Math.floor((((e.clientY - box.top) / box.height) * DAY_MINUTES) / 30) * 30)
              }}
            >
              {layoutDay(events.filter((e) => e.day === day)).map((p) => (
                <EventBlock
                  key={p.event.id}
                  {...p}
                  onPress={(e, edge) => press(e, p.event.id, edge)}
                  onOpen={() => swallowClick() || onOpen(p.event.id)}
                  onKeyDown={keys(p.event)}
                />
              ))}
              <NowLine day={day} />
            </div>
          ))}
          {dragging && <DragLayer first={first} columns={columns} read={landing} watch={watch} />}
        </div>
      </div>
    </div>
  )
}

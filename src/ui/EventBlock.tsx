import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { clock, DAYS } from '../domain/event'
import type { Placed } from '../domain/layout'

/** Only a look, so it goes by the id and is not saved. New events are blue. */
const TONES: Record<string, string> = { gym: ' green', call: ' orange', train: ' orange', trip: ' orange' }

type Props = Placed & {
  lifted?: boolean
  onPress?: (e: PointerEvent, edge: boolean) => void
  onOpen?: () => void
  onKeyDown?: (e: KeyboardEvent) => void
}

/** The text adapts to the height: color only, then the title, then the title and the time. */
export function EventBlock({ event, column, columns, lifted, onPress, onOpen, onKeyDown }: Props) {
  const minutes = event.end - event.start
  const size = minutes < 20 ? 'line' : minutes < 45 ? 'short' : 'full'
  const style = { '--start': event.start, '--length': minutes, '--column': column, '--columns': columns } as CSSProperties
  return (
    <button
      type="button"
      className={`event ${size}${TONES[event.id] ?? ''}${lifted ? ' lifted' : ''}`}
      style={style}
      data-id={lifted ? undefined : event.id}
      aria-hidden={lifted}
      tabIndex={lifted ? -1 : 0}
      aria-label={`${event.title}, ${DAYS[event.day]} ${clock(event.start)} to ${clock(event.end)}`}
      onPointerDown={(e) => onPress?.(e, false)}
      onClick={onOpen}
      onKeyDown={onKeyDown}
    >
      {size !== 'line' && <span className="title">{event.title}</span>}
      {size === 'full' && <span className="time">{clock(event.start)}<span className="until"> - {clock(event.end)}</span></span>}
      <span
        className="edge"
        onPointerDown={(e) => {
          e.stopPropagation()
          onPress?.(e, true)
        }}
      />
    </button>
  )
}

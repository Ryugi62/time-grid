import { useEffect, useRef, useState } from 'react'
import { clock, DAYS, move, resize, STEP, type CalEvent } from '../domain/event'

type Props = {
  event: CalEvent
  /** Just made: its name is selected, so typing replaces it. */
  fresh: boolean
  onChange: (before: CalEvent, after: CalEvent) => void
  onRename: (title: string) => void
  onDelete: () => void
  onClose: () => void
}

/** Every drag has a tap version here: pick a day, step the time, change the length. */
export function EventSheet({ event, fresh, onChange, onRename, onDelete, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLInputElement>(null)
  // On a wide screen the sheet opens on the side away from the event, and stays there.
  const [side] = useState(event.day >= 4 ? 'left' : 'right')
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    if (fresh) title.current?.select()
  }, [fresh])

  const step = (label: string, after: CalEvent) => (
    <button type="button" onClick={() => onChange(event, after)}>{label}</button>
  )

  return (
    <dialog
      ref={dialog}
      className={side}
      aria-label={`Edit ${event.title}`}
      onClose={() => {
        title.current?.blur() // Safari closes without leaving the field, and leaving it is what saves the name.
        onClose()
      }}
      onClick={(e) => e.target === dialog.current && dialog.current.close()}
    >
      <form method="dialog">
        <label>
          Title
          <input ref={title} defaultValue={event.title} maxLength={60} onBlur={(e) => onRename(e.target.value.trim())} />
        </label>
        <p className="when" aria-live="polite">{DAYS[event.day]} {clock(event.start)} - {clock(event.end)}</p>
        <fieldset>
          <legend>Move to</legend>
          <div className="days">
            {DAYS.map((name, d) => (
              <button type="button" key={name} aria-pressed={d === event.day} onClick={() => onChange(event, move(event, d - event.day, 0))}>
                {name}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="steps">
          {step('15 min earlier', move(event, 0, -STEP))}
          {step('15 min later', move(event, 0, STEP))}
          {step('Shorter', resize(event, -STEP))}
          {step('Longer', resize(event, STEP))}
        </div>
        <div className="actions">
          <button type="button" className="danger" onClick={onDelete}>Delete</button>
          <button className="primary">Done</button>
        </div>
      </form>
    </dialog>
  )
}

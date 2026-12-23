import { useLayoutEffect, useState } from 'react'
import { sameTime, type CalEvent } from '../domain/event'
import { EventBlock } from './EventBlock'

type Props = {
  first: number
  columns: string
  /** Where the dragged event would land right now. */
  read: () => CalEvent | undefined
  watch: (listener: () => void) => () => void
}

/** The one preview above all columns. While the pointer moves, only this renders, and only when the snapped time changes. */
export function DragLayer({ first, columns, read, watch }: Props) {
  const [preview, setPreview] = useState(read)

  useLayoutEffect(
    () =>
      watch(() => {
        const next = read()
        setPreview((shown) => (shown && next && sameTime(shown, next) ? shown : next))
      }),
    [read, watch],
  )

  if (!preview) return null
  return (
    <div className="layer" style={{ gridTemplateColumns: columns }}>
      <div className="slot" style={{ gridColumn: preview.day - first + 1 }}>
        <EventBlock event={preview} column={0} columns={1} lifted />
      </div>
    </div>
  )
}

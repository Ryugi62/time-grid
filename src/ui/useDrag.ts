import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { drag, HOLD_MS, idle, type DragInput, type DragState } from '../domain/drag'

type Drop = (id: string, edge: boolean, dx: number, dy: number) => void

/** Connects pointer events to the drag state machine. Knows nothing about days or minutes. */
export function useDrag(onDrop: Drop, scrollTop: () => number) {
  const [state, setState] = useState<DragState>(idle)
  const now = useRef<DragState>(idle)
  const timer = useRef(0)
  const dropped = useRef(false)

  const send = useCallback((input: DragInput) => {
    now.current = drag(now.current, input)
    if (now.current.phase !== 'pressed') clearTimeout(timer.current)
    setState(now.current)
  }, [])

  const press = useCallback(
    (e: ReactPointerEvent, id: string, edge: boolean) => {
      if (e.button !== 0) return
      const touch = e.pointerType === 'touch'
      dropped.current = false
      send({ type: 'press', id, edge, touch, x: e.clientX, y: e.clientY + scrollTop() })
      if (touch) timer.current = window.setTimeout(() => send({ type: 'hold' }), HOLD_MS)
    },
    [send, scrollTop],
  )

  useEffect(() => {
    if (state.phase === 'idle') return
    const move = (e: PointerEvent) => send({ type: 'move', x: e.clientX, y: e.clientY + scrollTop() })
    const up = () => {
      const s = now.current
      send({ type: 'release' })
      if (s.phase !== 'dragging') return
      dropped.current = true
      onDrop(s.id, s.edge, s.dx, s.dy)
    }
    const cancel = () => send({ type: 'cancel' })
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || now.current.phase !== 'dragging') return
      e.stopPropagation()
      dropped.current = true
      cancel()
    }
    const hold = (e: TouchEvent) => {
      if (now.current.phase === 'dragging') e.preventDefault()
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', cancel)
    addEventListener('keydown', key, true)
    addEventListener('touchmove', hold, { passive: false })
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', cancel)
      removeEventListener('keydown', key, true)
      removeEventListener('touchmove', hold)
    }
  }, [state.phase, send, onDrop, scrollTop])

  /** True once after a drop or a cancel, so the click that follows does not open the sheet. */
  const swallowClick = useCallback(() => {
    const was = dropped.current
    dropped.current = false
    return was
  }, [])
  return { state, press, swallowClick }
}

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { drag, HOLD_MS, idle, type DragInput, type DragState } from '../domain/drag'

type Drop = (id: string, edge: boolean, dx: number, dy: number) => void

/**
 * Connects pointer events to the drag state machine. Knows nothing about days or minutes.
 * The pointer position stays in a ref. React state changes only when the phase does, so moving renders nothing here.
 */
export function useDrag(onDrop: Drop, scrollTop: () => number) {
  const [phase, setPhase] = useState<DragState['phase']>('idle')
  const now = useRef<DragState>(idle)
  const timer = useRef(0)
  const dropped = useRef(false)
  const listeners = useRef(new Set<() => void>())

  const send = useCallback((input: DragInput) => {
    now.current = drag(now.current, input)
    if (now.current.phase !== 'pressed') clearTimeout(timer.current)
    setPhase(now.current.phase)
    listeners.current.forEach((listener) => listener())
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
    if (phase === 'idle') return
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
  }, [phase, send, onDrop, scrollTop])

  // A drop on another day is followed by no click at all, so the next press starts clean.
  // Escape is what cancels a drag, and it repeats while held.
  useEffect(() => {
    const clear = (e: Event) => {
      if (!(e instanceof KeyboardEvent && e.key === 'Escape')) dropped.current = false
    }
    addEventListener('pointerdown', clear, true)
    addEventListener('keydown', clear, true)
    return () => {
      removeEventListener('pointerdown', clear, true)
      removeEventListener('keydown', clear, true)
    }
  }, [])

  /** True once after a drop or a cancel, so the click that follows does not open the sheet. */
  const swallowClick = useCallback(() => {
    const was = dropped.current
    dropped.current = false
    return was
  }, [])
  const current = useCallback(() => now.current, [])
  const watch = useCallback((listener: () => void) => {
    listeners.current.add(listener)
    return () => void listeners.current.delete(listener)
  }, [])
  return { dragging: phase === 'dragging', current, watch, press, swallowClick }
}

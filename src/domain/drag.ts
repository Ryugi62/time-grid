/** idle > pressed > dragging > idle. Cancel goes back to idle from any step and changes nothing. */
export type DragState =
  | { phase: 'idle' }
  | { phase: 'pressed'; id: string; edge: boolean; touch: boolean; x: number; y: number }
  | { phase: 'dragging'; id: string; edge: boolean; x: number; y: number; dx: number; dy: number }

export type DragInput =
  | { type: 'press'; id: string; edge: boolean; touch: boolean; x: number; y: number }
  | { type: 'hold' }
  | { type: 'move'; x: number; y: number }
  | { type: 'release' }
  | { type: 'cancel' }

export const THRESHOLD = 4
export const HOLD_MS = 350
export const idle: DragState = { phase: 'idle' }

export function drag(state: DragState, input: DragInput): DragState {
  switch (input.type) {
    case 'press':
      return { phase: 'pressed', id: input.id, edge: input.edge, touch: input.touch, x: input.x, y: input.y }
    case 'hold':
      if (state.phase !== 'pressed' || !state.touch) return state
      return { phase: 'dragging', id: state.id, edge: state.edge, x: state.x, y: state.y, dx: 0, dy: 0 }
    case 'move': {
      if (state.phase === 'idle') return state
      const dx = input.x - state.x
      const dy = input.y - state.y
      if (state.phase === 'dragging') return { ...state, dx, dy }
      if (Math.hypot(dx, dy) < THRESHOLD) return state
      // A finger that moves before the hold is scrolling, not dragging.
      if (state.touch) return idle
      return { phase: 'dragging', id: state.id, edge: state.edge, x: state.x, y: state.y, dx, dy }
    }
    case 'release':
    case 'cancel':
      return idle
  }
}

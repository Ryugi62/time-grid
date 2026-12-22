import type { CalEvent } from '../domain/event'

const at = (id: string, title: string, day: number, start: number, end: number): CalEvent => ({ id, title, day, start, end })

export const sample: CalEvent[] = [
  at('class', 'Class', 0, 600, 690),
  at('study', 'Study', 0, 780, 870),
  at('gym', 'Gym', 1, 570, 630),
  at('lab', 'Lab', 2, 600, 720),
  at('call', 'Call', 2, 660, 750),
  at('train', 'Train', 3, 607, 657),
  at('reminder', 'Reminder', 3, 720, 725),
  at('write', 'Write', 4, 720, 840),
  at('trip', 'Trip', 5, 600, 720),
]

import { useSyncExternalStore, type CSSProperties } from 'react'
import { DAYS } from '../domain/event'

const minute = () => Math.floor(Date.now() / 60_000)
const everySecond = (changed: () => void) => {
  const timer = setInterval(changed, 1000)
  return () => clearInterval(timer)
}

/** Renders its caller once a minute, so only the small parts below use it, never the grid. */
function useNow() {
  const at = new Date(useSyncExternalStore(everySecond, minute) * 60_000)
  return { today: (at.getDay() + 6) % 7, minutes: at.getHours() * 60 + at.getMinutes() }
}

export function DayName({ day }: { day: number }) {
  return <span className={useNow().today === day ? 'today' : undefined}>{DAYS[day]}</span>
}

export function NowLine({ day }: { day: number }) {
  const { today, minutes } = useNow()
  return today === day && <span className="now" style={{ '--start': minutes } as CSSProperties} aria-hidden="true" />
}

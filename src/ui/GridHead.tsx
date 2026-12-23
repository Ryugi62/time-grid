import { DayName } from './Now'

type Props = { first: number; count: number; columns: string; onDay: (day: number) => void }

/** The names of the visible days. Where only one fits, the whole week as buttons. */
export function GridHead({ first, count, columns, onDay }: Props) {
  if (count > 1) {
    return (
      <div className="head" style={{ gridTemplateColumns: `var(--gutter) ${columns}` }}>
        <span />
        {Array.from({ length: count }, (_, i) => <h2 key={i}><DayName day={first + i} /></h2>)}
      </div>
    )
  }
  return (
    <nav className="head week" aria-label="Week">
      {Array.from({ length: 7 }, (_, day) => (
        <button type="button" key={day} aria-current={day === first ? 'true' : undefined} onClick={() => onDay(day)}>
          <DayName day={day} />
        </button>
      ))}
    </nav>
  )
}

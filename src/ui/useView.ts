import { useCallback, useEffect, useState } from 'react'

const fit = () => (innerWidth >= 1024 ? 7 : innerWidth >= 600 ? 3 : 1)
const fromUrl = () => {
  const n = Number(new URLSearchParams(location.search).get('day') ?? 0)
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : 0
}

/** The first visible day lives in the URL, so reload, back and shared links keep the place. */
export function useView() {
  const [count, setCount] = useState(fit)
  const [day, setDay] = useState(fromUrl)

  useEffect(() => {
    const onResize = () => setCount(fit())
    const onPop = () => setDay(fromUrl())
    addEventListener('resize', onResize)
    addEventListener('popstate', onPop)
    return () => {
      removeEventListener('resize', onResize)
      removeEventListener('popstate', onPop)
    }
  }, [])

  const last = 7 - count
  const first = Math.min(day, last)
  const go = useCallback(
    (next: number) => {
      const d = Math.min(last, Math.max(0, next))
      if (d === first) return
      history.pushState(null, '', `?day=${d}`)
      setDay(d)
    },
    [first, last],
  )
  /** Moves only if the day is off screen. */
  const show = useCallback((d: number) => { if (d < first || d >= first + count) go(d) }, [first, count, go])
  return { first, count, go, show }
}

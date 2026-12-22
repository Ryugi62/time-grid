import { existsSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (path: string) => readFileSync(path, 'utf8')
const rows = read('PARITY.md')
  .split('\n')
  .filter((line) => /^\| \d+ \|/.test(line))
  .map((line) => line.split('|').map((cell) => cell.trim()))
const journeys = [...read('tests/journeys/parity.spec.ts').matchAll(/^test\('(\d+) /gm)].map((m) => m[1])

it('every row of the parity ledger has a journey, and every journey has a row', () => {
  expect(rows.length).toBeGreaterThan(0)
  expect(journeys).toEqual(rows.map((row) => row[1]))
})

it('every file named in the ledger exists', () => {
  const files = rows.flatMap((row) => [...row[3]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!))
  expect(files.filter((file) => !existsSync(`src/${file}`))).toEqual([])
})

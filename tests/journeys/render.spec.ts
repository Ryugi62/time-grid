import { expect, test, type Page } from '@playwright/test'

/** React gives an element a new props object each time its component renders, so a kept object means no render. */
const mark = (page: Page) =>
  page.evaluate(() => {
    const props = (el: Element) => Reflect.get(el, Object.keys(el).find((k) => k.startsWith('__reactProps'))!)
    const parts = [...document.querySelectorAll('.canvas, .day, .event:not(.lifted)')]
    const before = parts.map(props)
    Object.assign(window, { rendered: () => parts.filter((el, i) => props(el) !== before[i]).length })
    return parts.length
  })
const rendered = (page: Page) => page.evaluate(() => (window as unknown as { rendered: () => number }).rendered())

test('moving a dragged event does not re-render the grid', async ({ page }) => {
  await page.goto('/')
  const event = page.locator('[data-id="class"]')
  await event.hover({ position: { x: 20, y: 12 } })
  const box = (await event.boundingBox())!
  const x = box.x + 20
  const y = box.y + 12
  await page.mouse.down()
  await page.mouse.move(x, y + 10)
  const preview = page.locator('.lifted')
  await expect(preview).toBeVisible()
  const from = (await preview.boundingBox())!.y

  expect(await mark(page)).toBeGreaterThan(2)
  await page.mouse.move(x, y + 112, { steps: 30 })
  await expect.poll(async () => Math.round((await preview.boundingBox())!.y - from)).toBeGreaterThan(80)
  expect(await rendered(page)).toBe(0)

  await page.mouse.up()
  await expect(event).toHaveAccessibleName(/Mon 12:00 to 13:30/)
  expect(await rendered(page)).toBeGreaterThan(0) // the drop does render, so the check can see a render
})

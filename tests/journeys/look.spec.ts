import { expect, test } from '@playwright/test'

test.use({ timezoneId: 'Asia/Seoul' })
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T11:05:00+09:00') }) // a Wednesday
})

test('today is marked, and the line moves with the clock without blocking a press', async ({ page }) => {
  await page.goto('/?day=2')
  const line = page.locator('.now')
  await expect(line).toHaveCount(1)
  await expect(page.locator('[data-day="2"] .now')).toHaveCount(1)
  await expect(page.locator('.head .today')).toHaveText('Wed')
  const top = () => line.evaluate((el) => (el as HTMLElement).offsetTop)
  const before = await top()
  await page.clock.runFor(30 * 60_000)
  await expect.poll(async () => Math.round((await top()) - before)).toBe(28)
  const box = (await line.boundingBox())!
  await page.mouse.click(box.x + box.width * 0.25, box.y + 1)
  await expect(page.getByRole('dialog', { name: 'Edit Lab' })).toBeVisible()
})

test('the sheet leaves the event in view and stays put when the day changes', async ({ page, viewport }) => {
  test.skip(viewport!.width < 1024, 'below 1024px the sheet is centered or at the bottom')
  await page.goto('/')
  const sheet = page.getByRole('dialog')
  const opensBeside = async (id: string) => {
    await page.locator(`[data-id="${id}"]`).click()
    const a = (await sheet.boundingBox())!
    const b = (await page.locator(`[data-id="${id}"]`).boundingBox())!
    expect(a.x >= b.x + b.width || a.x + a.width <= b.x).toBe(true)
    return a.x
  }
  const x = await opensBeside('class')
  await sheet.getByRole('button', { name: 'Sat' }).click()
  expect((await sheet.boundingBox())!.x).toBe(x)
  await sheet.getByRole('button', { name: 'Done' }).click()
  await opensBeside('write')
  await sheet.getByRole('button', { name: 'Done' }).click()
  await opensBeside('trip')
})

test('on a phone the week strip goes straight to a day', async ({ page, viewport }) => {
  test.skip(viewport!.width >= 600, 'more than one day is visible')
  await page.goto('/')
  const strip = page.getByRole('navigation', { name: 'Week' })
  await expect(strip.getByRole('button')).toHaveCount(7)
  await strip.getByRole('button', { name: 'Fri' }).click()
  await expect(page).toHaveURL(/day=4/)
  await expect(page.locator('[data-id="write"]')).toBeVisible()
  await expect(strip.locator('[aria-current]')).toHaveText('Fri')
  expect(await strip.getByRole('button').evaluateAll((all) => all.every((b) => b.clientHeight >= 42))).toBe(true)
})

test('undo and redo show the day the event lands on, and move only if it is off screen', async ({ page, viewport }) => {
  const wide = viewport!.width >= 1024
  await page.goto('/')
  const shows = async (day: string, first: string) => {
    await expect(page.locator('[data-id="class"]')).toHaveAccessibleName(new RegExp(day))
    await expect(page.locator('[data-id="class"]')).toBeInViewport()
    await expect(page.locator('[data-day]').first()).toHaveAttribute('data-day', wide ? '0' : first)
  }
  const moveToFriday = async () => {
    await page.locator('[data-id="class"]').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Fri' }).click()
    await page.getByRole('button', { name: 'Done' }).click()
    await shows('Fri', '4')
  }
  await moveToFriday()
  await page.getByRole('button', { name: 'Undo' }).click()
  await shows('Mon', '0')
  await page.keyboard.press('Control+Shift+z')
  await shows('Fri', '4')
  await page.keyboard.press('Control+z')
  await shows('Mon', '0')
  // The same after a reload.
  await moveToFriday()
  await page.reload()
  await shows('Fri', '4')
  await page.getByRole('button', { name: 'Undo' }).click()
  await shows('Mon', '0')
  if (wide) return expect(page).not.toHaveURL(/day=/)
  if (viewport!.width < 600) return
  // Tuesday is already on screen, so the view stays at Tuesday to Thursday.
  await page.getByRole('button', { name: 'Next' }).click()
  await page.locator('[data-id="gym"]').focus()
  await page.keyboard.press('Alt+ArrowRight')
  await page.keyboard.press('Control+z')
  await expect(page.locator('[data-id="gym"]')).toHaveAccessibleName(/Tue/)
  await expect(page.locator('[data-day]').first()).toHaveAttribute('data-day', '1')
})

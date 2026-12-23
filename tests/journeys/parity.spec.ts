import { expect, test, type Page } from '@playwright/test'

const event = (page: Page, id: string) => page.locator(`[data-id="${id}"]`)
const at = (page: Page, id: string, when: string) => expect(event(page, id)).toHaveAccessibleName(new RegExp(when))
const STEP = 14 // 15 minutes at 56px an hour

async function dragBy(page: Page, id: string, dx: number, dy: number, drop = true) {
  await event(page, id).hover({ position: { x: 20, y: 12 } }) // waits until the event has stopped moving
  const box = (await event(page, id).boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + 12
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx / 2, y + dy / 2)
  await page.mouse.move(x + dx, y + dy)
  if (drop) await page.mouse.up()
}

let problems: string[] = []
test.beforeEach(async ({ page }) => {
  problems = []
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto('/')
  await expect(event(page, 'class')).toBeVisible()
})
test.afterEach(async ({ page }) => {
  expect(problems).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
})

test('1 drag to a new time, reload, undo, reload', async ({ page }) => {
  await dragBy(page, 'class', 0, STEP * 2)
  await at(page, 'class', 'Mon 10:30 to 12:00')
  await page.reload()
  await at(page, 'class', 'Mon 10:30 to 12:00')
  await page.getByRole('button', { name: 'Undo' }).click()
  await at(page, 'class', 'Mon 10:00 to 11:30')
  await page.reload()
  await at(page, 'class', 'Mon 10:00 to 11:30')
  // The same with the keyboard, two changes deep.
  await dragBy(page, 'class', 0, STEP * 2)
  await at(page, 'class', 'Mon 10:30 to 12:00')
  await dragBy(page, 'class', 0, STEP)
  await at(page, 'class', 'Mon 10:45 to 12:15')
  await page.reload()
  await at(page, 'class', 'Mon 10:45 to 12:15')
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+z')
  await at(page, 'class', 'Mon 10:00 to 11:30')
})

test('2 drag to another day', async ({ page, viewport }) => {
  test.skip(viewport!.width < 600, 'one day is visible, see journey 5')
  const width = (await page.locator('[data-day="0"]').boundingBox())!.width
  await dragBy(page, 'class', width, 0)
  await at(page, 'class', 'Tue 10:00 to 11:30')
  // The next press counts at once, with the keyboard and on an empty place.
  await expect(event(page, 'class')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Edit Class' })).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()
  await dragBy(page, 'class', -width, 0)
  await at(page, 'class', 'Mon 10:00 to 11:30')
  await page.locator('[data-day="0"]').click({ position: { x: 20, y: 56 * 12 + 5 } })
  await expect(page.getByRole('dialog', { name: 'Edit New event' })).toBeVisible()
})

test('3 Escape during a drag changes nothing', async ({ page }) => {
  await dragBy(page, 'class', 0, STEP * 4, false)
  await expect(page.locator('.lifted')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect(page.locator('.lifted')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await at(page, 'class', 'Mon 10:00 to 11:30')
})

test('4 keyboard only: move, resize, undo, redo', async ({ page }) => {
  await event(page, 'class').focus()
  await page.keyboard.press('Alt+ArrowDown')
  await page.keyboard.press('Alt+Shift+ArrowDown')
  await at(page, 'class', 'Mon 10:15 to 12:00')
  await page.keyboard.press('Alt+ArrowRight')
  await at(page, 'class', 'Tue 10:15 to 12:00')
  await expect(event(page, 'class')).toBeFocused()
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+z')
  await page.keyboard.press('Control+Shift+z')
  await page.goto('/')
  await at(page, 'class', 'Mon 10:15 to 12:00')
})

test('5 taps only: move to another day and time', async ({ page }) => {
  await event(page, 'class').click()
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Wed' }).click()
  await sheet.getByRole('button', { name: '15 min later' }).click()
  await sheet.getByRole('button', { name: 'Done' }).click()
  await at(page, 'class', 'Wed 10:15 to 11:45')
  await expect(event(page, 'class')).toBeFocused()
})

test('6 create, rename, delete, undo, reload', async ({ page }) => {
  await page.locator('[data-day="0"]').click({ position: { x: 20, y: 56 * 12 + 5 } })
  await page.keyboard.type('Dentist') // the name of a new event is selected, so typing replaces it
  await page.getByRole('button', { name: 'Done' }).click()
  const made = page.getByRole('button', { name: /^Dentist, Mon 12:00 to 13:00/ })
  await made.click()
  // A name that was already there is not selected.
  expect(await page.getByLabel('Title').evaluate((el: HTMLInputElement) => el.selectionEnd! - el.selectionStart!)).toBe(0)
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(made).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(made).toBeVisible()
  await page.reload()
  await expect(made).toBeVisible()
  // Enter and Escape close the sheet too, and keep the name that was just typed.
  for (const [key, hour] of [['Enter', 15], ['Escape', 17]] as const) {
    await page.locator('[data-day="0"]').click({ position: { x: 20, y: 56 * hour + 5 } })
    await expect(page.getByLabel('Title')).toBeFocused()
    await page.keyboard.type(`Gym ${key}`)
    await page.keyboard.press(key)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const gym = page.getByRole('button', { name: new RegExp(`^Gym ${key}, Mon ${hour}:00`) })
    await expect(gym).toBeFocused()
    await page.reload()
    await expect(gym).toBeVisible()
  }
})

test('7 a failed save puts the event back and says so', async ({ page }) => {
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('full', 'QuotaExceededError')
    }
  })
  await dragBy(page, 'class', 0, STEP * 2)
  await expect(page.getByRole('alert')).toContainText('Not saved')
  await at(page, 'class', 'Mon 10:00 to 11:30')
})

test('8 the day in the URL survives reload and back', async ({ page, viewport }) => {
  test.skip(viewport!.width >= 1024, 'the whole week is visible')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page).toHaveURL(/day=1/)
  await page.reload()
  await expect(event(page, 'gym')).toBeVisible()
  await expect(event(page, 'class')).toHaveCount(0)
  await page.goBack()
  await expect(event(page, 'class')).toBeVisible()
})

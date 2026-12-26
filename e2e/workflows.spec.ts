import { expect, test } from './test'

test.describe('Momentum core workflows', () => {
  test('creates a task, persists it offline, and restores it after reload', async ({
    page,
    context,
  }) => {
    await page.goto('/tasks/new')
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Offline task')
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(
      page.getByRole('textbox', { name: 'Title', exact: true }),
    ).toHaveValue('Offline task')

    await page.getByRole('link', { name: 'Tasks' }).click()
    await expect(page.getByText('Offline task')).toBeVisible()

    await page.reload()
    await expect(page.getByText('Offline task')).toBeVisible()

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) {
      await page.reload()
      await expect(page.getByText('Offline task')).toBeVisible()
    }

    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'My Tasks', exact: true })).toBeVisible()
    await expect(page.getByText('Offline task')).toBeVisible()
    await context.setOffline(false)
  })

  test('creates a recurring task and persists a running timer', async ({ page }) => {
    await page.goto('/tasks/new')
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Study DSA')
    await page.getByRole('button', { name: 'Advanced options' }).click()
    await page.getByLabel('Repeat').selectOption('daily')
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(page.getByRole('heading', { name: 'Edit task' })).toBeVisible()
    await expect(page.getByText('Recurring series')).toHaveCount(0)
    await page.getByRole('button', { name: 'Advanced options' }).click()
    await expect(page.getByLabel('Repeat')).toHaveCount(0)

    await page.getByRole('button', { name: 'Start timer' }).click()
    await expect(page.getByLabel('Active timer')).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Active timer')).toBeVisible()
    await expect(page.getByLabel('Active timer')).toContainText('Study DSA')
  })

  test('creates a habit and marks it complete', async ({ page }) => {
    await page.goto('/habits')
    await page.getByLabel('Habit name').fill('Stretch')
    await page.getByRole('button', { name: 'Add habit' }).click()
    await expect(page.getByRole('link', { name: 'Stretch' })).toBeVisible()
    await page.getByRole('button', { name: 'Mark complete' }).click()
    await expect(page.getByRole('button', { name: 'Completed today' })).toBeVisible()
  })

  test('creates a note and shows it after search', async ({ page }) => {
    await page.goto('/notes/new')
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Offline note')
    await page.getByLabel('Content').fill('Stored in IndexedDB')
    await page.getByRole('button', { name: 'Create note' }).click()
    await expect(
      page.getByRole('textbox', { name: 'Title', exact: true }),
    ).toHaveValue('Offline note')

    await page.goto('/notes')
    await page.getByPlaceholder('Search notes').fill('IndexedDB')
    await expect(page.getByText('Offline note')).toBeVisible()
  })

  test('exports a JSON backup from settings', async ({ page }) => {
    await page.goto('/tasks/new')
    await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Backup task')
    await page.getByRole('button', { name: 'Save task' }).click()
    await expect(
      page.getByRole('textbox', { name: 'Title', exact: true }),
    ).toHaveValue('Backup task')

    await page.goto('/settings')
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export JSON' }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/^momentum-backup-.*\.json$/)
    const stream = await download.createReadStream()
    expect(stream).toBeTruthy()
  })

  test('exposes installability signals for the PWA', async ({ page }) => {
    await page.goto('/')
    const manifest = await page.request.get('/manifest.webmanifest')
    expect(manifest.ok()).toBeTruthy()
    const body = (await manifest.json()) as { display: string; name: string }
    expect(body.name).toBe('Momentum')
    expect(body.display).toBe('standalone')

    const swReady = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      return Boolean(registration.active)
    })
    expect(swReady).toBe(true)
  })
})

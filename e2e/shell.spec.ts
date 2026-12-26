import { expect, test } from './test'

test.describe('Momentum application shell', () => {
  test('loads the dashboard and navigates through primary routes', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Good')
    await expect(
      page.getByRole('heading', { name: 'Your day is waiting' }),
    ).toBeVisible()

    const viewport = page.viewportSize()
    const isMobile = Boolean(viewport && viewport.width < 1024)

    if (isMobile) {
      await page.getByRole('link', { name: 'Tasks' }).click()
      await expect(
        page.getByRole('heading', { name: 'My Tasks', exact: true }),
      ).toBeVisible()

      await page.getByRole('link', { name: 'More' }).click()
      await expect(
        page.getByRole('heading', { name: 'More', exact: true }),
      ).toBeVisible()
      await page.getByRole('link', { name: 'Settings' }).click()
    } else {
      await page.getByRole('link', { name: 'Tasks' }).click()
      await expect(
        page.getByRole('heading', { name: 'My Tasks', exact: true }),
      ).toBeVisible()
      await page.getByRole('link', { name: 'Calendar' }).click()
      await expect(
        page.getByRole('heading', { name: 'Calendar', exact: true }),
      ).toBeVisible()
      await page.getByRole('link', { name: 'Habits' }).click()
      await expect(
        page.getByRole('heading', { name: 'Habits', exact: true }),
      ).toBeVisible()
      await page.getByRole('link', { name: 'Settings' }).click()
    }

    await expect(
      page.getByRole('heading', { name: 'Settings', exact: true }),
    ).toBeVisible()
    await page.getByText('Dark', { exact: true }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
  })

  test('exposes an installable web app manifest', async ({ page }) => {
    await page.goto('/')
    const manifestHref = await page
      .locator('link[rel="manifest"]')
      .getAttribute('href')
    expect(manifestHref).toBeTruthy()

    const response = await page.request.get(manifestHref ?? '')
    expect(response.ok()).toBeTruthy()
    const manifest = (await response.json()) as {
      name: string
      display: string
      icons: Array<{ sizes: string }>
    }

    expect(manifest.name).toBe('Momentum')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.some((icon) => icon.sizes.includes('192'))).toBe(true)
    expect(manifest.icons.some((icon) => icon.sizes.includes('512'))).toBe(true)
  })

  test('refreshes nested routes without a 404', async ({ page }) => {
    await page.goto('/tasks')
    await expect(
      page.getByRole('heading', { name: 'My Tasks', exact: true }),
    ).toBeVisible()

    await page.reload()
    await expect(
      page.getByRole('heading', { name: 'My Tasks', exact: true }),
    ).toBeVisible()
    await expect(page.getByText('No tasks yet')).toBeVisible()
  })

  test('registers an updating service worker for the production shell', async ({
    page,
  }) => {
    await page.goto('/')
    const registration = await page.evaluate(async () => {
      const ready = await navigator.serviceWorker.ready
      return {
        scope: ready.scope,
        scriptURL: ready.active?.scriptURL ?? null,
      }
    })

    expect(registration.scriptURL).toContain('/sw.js')
    expect(registration.scope).toContain('127.0.0.1')

    const swResponse = await page.request.get('/sw.js')
    expect(swResponse.ok()).toBeTruthy()
    const swSource = await swResponse.text()
    expect(swSource).toContain('skipWaiting')
    expect(swSource).toContain('clients.claim')
  })
})

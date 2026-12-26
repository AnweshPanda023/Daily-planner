import { chromium } from '@playwright/test'

const baseURL = process.env.GUIDE_BASE_URL ?? 'http://127.0.0.1:5173'
const widths = [360, 390, 430, 768, 1280]
const routes = ['/', '/tasks', '/tasks/new', '/calendar', '/habits', '/analytics', '/settings', '/help', '/notes']

const browser = await chromium.launch()
const failures = []

for (const width of widths) {
  const page = await browser.newPage({
    viewport: { width, height: width < 768 ? 844 : 900 },
  })
  for (const route of routes) {
    await page.goto(`${baseURL}${route}`)
    await page.locator('#main-content').waitFor()
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }))
    if (metrics.scrollWidth > metrics.clientWidth + 1) {
      failures.push(
        `${width}px ${route} overflow ${metrics.scrollWidth}>${metrics.clientWidth}`,
      )
    }
  }
  await page.close()
}

await browser.close()

if (failures.length > 0) {
  console.error(failures.join('\n'))
  process.exit(1)
}

console.log(`No horizontal overflow at ${widths.join(', ')}px`)

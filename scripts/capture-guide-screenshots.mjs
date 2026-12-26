import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(rootDir, '../docs/screenshots')
const baseURL = process.env.GUIDE_BASE_URL ?? 'http://127.0.0.1:5173'

async function shot(page, name) {
  await page.waitForTimeout(4200)
  await page.screenshot({
    path: path.join(outDir, `${name}.png`),
    fullPage: true,
  })
}

async function createTask(page, { title, estimate, repeat }) {
  await page.goto(`${baseURL}/tasks/new`)
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill(title)
  if (estimate || repeat) {
    await page.getByRole('button', { name: 'Advanced options' }).click()
  }
  if (estimate) {
    await page.getByLabel('Estimated duration (minutes)').fill(String(estimate))
  }
  if (repeat) {
    await page.getByLabel('Repeat').selectOption(repeat)
  }
  await page.getByRole('button', { name: 'Save task' }).click()
  await page.getByRole('heading', { name: 'Edit task' }).waitFor()
}

async function completeTask(page, title) {
  await page.getByRole('checkbox', { name: `Mark ${title} complete` }).click()
  await page.getByRole('button', { name: 'Completed' }).waitFor()
}

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await context.newPage()
await mkdir(outDir, { recursive: true })

await page.goto(baseURL)
await page.getByRole('heading', { level: 1 }).waitFor()
await shot(page, 'dashboard')

await createTask(page, { title: 'DSA practice', estimate: 45 })
await page.getByRole('link', { name: 'Tasks' }).click()
await completeTask(page, 'DSA practice')

await createTask(page, { title: 'Backend development', estimate: 60 })
await createTask(page, { title: 'System design', estimate: 45 })
await createTask(page, { title: 'Exercise', estimate: 30, repeat: 'daily' })
await page.getByRole('link', { name: 'Tasks' }).click()
await completeTask(page, 'Exercise')
await page.getByRole('button', { name: 'Completed' }).click()
await shot(page, 'tasks-today')

await page.getByRole('tab', { name: 'week' }).click()
await shot(page, 'tasks-week')
await page.getByRole('tab', { name: 'month' }).click()
await shot(page, 'tasks-month')

await page.goto(`${baseURL}/tasks/new`)
await shot(page, 'task-create')
await page.getByRole('button', { name: 'Advanced options' }).click()
await page.getByLabel('Repeat').selectOption('everyNDays')
await shot(page, 'task-advanced')

await page.goto(`${baseURL}/tasks`)
await page.getByRole('tab', { name: 'today' }).click()
await page.getByRole('button', { name: 'Start timer for Backend development' }).click()
await page.getByLabel('Active timer').waitFor()
await page.waitForTimeout(1200)
await shot(page, 'timer-compact')
await page.getByLabel('Active timer').getByRole('button').first().click()
await page.getByRole('button', { name: 'Full screen', exact: true }).waitFor()
await shot(page, 'timer-expanded')

await page.goto(`${baseURL}/calendar`)
await shot(page, 'calendar')
await page.goto(`${baseURL}/habits`)
await page.getByLabel('Habit name').fill('Stretch')
await page.getByRole('button', { name: 'Add habit' }).click()
await page.getByRole('link', { name: 'Stretch' }).waitFor()
await shot(page, 'habits')
await page.goto(`${baseURL}/notes/new`)
await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Focus notes')
await page.getByLabel('Content').fill('Keep the morning for DSA practice.')
await page.getByRole('button', { name: 'Create note' }).click()
await page.goto(`${baseURL}/notes`)
await shot(page, 'notes')
await page.goto(`${baseURL}/analytics`)
await page.getByRole('heading', { name: 'Analytics' }).waitFor()
await shot(page, 'analytics')
await page.goto(`${baseURL}/settings`)
await shot(page, 'settings')
await page.goto(`${baseURL}/help`)
await shot(page, 'help')

await page.setViewportSize({ width: 390, height: 844 })
await page.goto(`${baseURL}/tasks`)
await page.getByRole('tab', { name: 'today' }).click()
await page.screenshot({
  path: path.join(outDir, 'tasks-today-mobile.png'),
  fullPage: true,
})
await page.goto(`${baseURL}/tasks/new`)
await page.screenshot({
  path: path.join(outDir, 'task-create-mobile.png'),
  fullPage: true,
})

await browser.close()
console.log(`Screenshots saved to ${outDir}`)

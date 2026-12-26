import { expect, test as base } from '@playwright/test'

async function resetLocalData(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/')
  await page.evaluate(async () => {
    const databases = await indexedDB.databases()
    await Promise.all(
      databases
        .map((database) => database.name)
        .filter((name): name is string => Boolean(name))
        .map(
          (name) =>
            new Promise<void>((resolve, reject) => {
              const request = indexedDB.deleteDatabase(name)
              request.onsuccess = () => resolve()
              request.onerror = () => reject(request.error ?? new Error(name))
              request.onblocked = () => resolve()
            }),
        ),
    )
    localStorage.clear()
  })
  await page.reload()
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await resetLocalData(page)
    await provide(page)
  },
})

export { expect }

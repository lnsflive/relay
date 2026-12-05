import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'

test('Projects sign-in feedback does not move or resize the login', async ({ page }) => {
  await page.route('https://projects.test/Projects/**', async (route) => {
    const icon = new URL(route.request().url()).pathname.endsWith('hydra.svg')
    const file = new URL(
      `../../deployment/projects/${icon ? 'hydra.svg' : 'index.html'}`,
      import.meta.url,
    )
    await route.fulfill({
      body: await readFile(file),
      contentType: icon ? 'image/svg+xml' : 'text/html',
    })
  })
  await page.goto('https://projects.test/Projects/')
  const button = page.getByRole('button', { name: /Preview sign-in/ })
  await button.scrollIntoViewIfNeeded()
  const positions = () =>
    page.evaluate(() => {
      const bounds = (selector: string) => {
        const element = document.querySelector(selector)
        if (!element) throw new Error(`Missing ${selector}`)
        const rect = element.getBoundingClientRect()
        return { top: rect.top + window.scrollY, height: rect.height }
      }
      return {
        card: bounds('.workspace'),
        button: bounds('button[type="submit"]'),
        footer: bounds('footer'),
      }
    })
  const before = await positions()
  await button.click()
  await expect(page.getByRole('status')).toContainText(/preview/i)
  expect(await positions()).toEqual(before)
  await button.click()
  expect(await positions()).toEqual(before)
})

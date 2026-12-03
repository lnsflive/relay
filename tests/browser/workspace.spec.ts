import { test, expect } from '@playwright/test'

test('visitors can create, discuss, revise, reload, delete, and reset tickets', async ({
  page,
  context,
  browser,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'New ticket', exact: true })).toBeEnabled()
  await expect(page.getByRole('button', { name: /VPN disconnects/ })).toBeVisible()
  await page.getByRole('button', { name: 'People', exact: false }).click()
  await expect(page.getByRole('heading', { name: 'Alex Morgan' })).toBeVisible()
  await page.getByRole('button', { name: 'All tickets', exact: false }).click()
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  const editor = page.getByRole('dialog', { name: 'Create a ticket' })
  await editor.getByLabel('Summary', { exact: true }).fill('Browser test ticket')
  await editor
    .getByLabel('Description', { exact: true })
    .fill('A fictional request used to exercise the complete workflow.')
  await editor.getByLabel('Requester', { exact: true }).fill('Casey Chen')
  await editor.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await page.getByRole('button', { name: /Browser test ticket/ }).click()
  const workspace = page.getByRole('dialog', { name: 'Ticket workspace' })
  await workspace.getByRole('combobox', { name: 'Status', exact: true }).selectOption('In progress')
  await workspace
    .getByRole('combobox', { name: 'Assigned to', exact: true })
    .selectOption('Sam Rivera')
  await workspace
    .getByLabel('Reply as Alex Morgan', { exact: true })
    .fill('I have reproduced this and am checking the configuration.')
  await workspace.getByRole('button', { name: 'Save changes' }).click()
  await expect(workspace).not.toBeVisible()
  await page.reload()
  await page.getByLabel('Search tickets', { exact: true }).fill('Browser test ticket')
  await page.getByRole('button', { name: /Browser test ticket/ }).click()
  await expect(
    workspace.getByText('I have reproduced this and am checking the configuration.'),
  ).toBeVisible()
  await expect(workspace.getByRole('combobox', { name: 'Status', exact: true })).toHaveValue(
    'In progress',
  )
  await workspace.getByRole('button', { name: 'Close ticket' }).click()
  await page.getByLabel('Demo persona', { exact: true }).selectOption('Sam Rivera')
  await page.getByRole('button', { name: /Browser test ticket/ }).click()
  await workspace
    .getByLabel('Reply as Sam Rivera', { exact: true })
    .fill('A second agent confirms the fix.')
  await workspace.getByRole('button', { name: 'Save changes' }).click()
  await expect(workspace).not.toBeVisible()
  const isolated = await browser.newContext()
  const visitor = await isolated.newPage()
  await visitor.goto('/')
  await expect(visitor.getByRole('button', { name: 'New ticket', exact: true })).toBeEnabled()
  await visitor.getByLabel('Search tickets', { exact: true }).fill('Browser test ticket')
  await expect(visitor.getByText('No tickets match this view.')).toBeVisible()
  await isolated.close()
  await page.getByRole('button', { name: /Browser test ticket/ }).click()
  await expect(workspace.getByText('A second agent confirms the fix.')).toBeVisible()
  await workspace.getByRole('button', { name: 'Delete', exact: true }).click()
  await workspace.getByRole('button', { name: 'Delete ticket', exact: true }).click()
  await expect(page.getByText('No tickets match this view.')).toBeVisible()
  await page.getByLabel('Search tickets', { exact: true }).fill('')
  await expect(page.getByRole('button', { name: /VPN disconnects/ })).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(overflow).toBe(false)
  await page.getByRole('button', { name: 'Reset demo', exact: true }).last().click()
  const reset = page.getByRole('dialog', { name: 'Start fresh?' })
  await reset.getByRole('button', { name: 'Reset demo', exact: true }).click()
  await expect(reset).not.toBeVisible()
  await expect(page.getByRole('button', { name: /VPN disconnects/ })).toBeVisible()
  await context.clearCookies()
  expect(errors).toEqual([])
})

test('seed conversations are visible and storage failure remains usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('Storage blocked')
      },
    })
  })
  await page.goto('/')
  await expect(page.getByText('Browser storage is unavailable.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: /VPN disconnects/ }).click()
  await expect(
    page.getByText(
      'It seems to happen only when I switch between my home network and the hotspot.',
    ),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Close ticket' }).click()
})

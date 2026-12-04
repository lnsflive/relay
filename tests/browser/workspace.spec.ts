import { test, expect } from '@playwright/test'
import { chooseOption } from './select'

test('ticket form shows field validation through Nuxt UI', async ({ page }) => {
  await page.goto('/tickets?scope=team&ticket=new')
  const editor = page.getByRole('dialog', { name: 'Create a ticket' })
  await editor.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(
    editor.getByText('Use at least 3 characters for the title.', { exact: true }),
  ).toBeVisible()
  await expect(
    editor.getByText('Add a description of at least 10 characters.', { exact: true }),
  ).toBeVisible()
  await expect(editor.getByText('Add a requester name.', { exact: true })).toBeVisible()
  await expect(editor).toBeVisible()
})

test('team chat persists, switches personas, syncs between tabs, and isolates visitors', async ({
  page,
  context,
  browser,
}) => {
  await page.goto('/tickets?scope=team')
  await page.getByRole('link', { name: 'Team chat', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'team-support' })).toBeVisible()
  await expect(page.locator('.chat-message')).toHaveCount(8)
  const composer = page.locator('.chat-composer')
  await expect(composer).toBeInViewport()
  const composerBefore = await composer.boundingBox()
  const historyBounds = await page.locator('.chat-messages').evaluate((element) => {
    element.scrollTop = 0
    return {
      height: element.clientHeight,
      scrollHeight: element.scrollHeight,
      right: element.getBoundingClientRect().right,
      viewport: document.documentElement.clientWidth,
    }
  })
  expect(historyBounds.height).toBeGreaterThan(80)
  expect(historyBounds.scrollHeight).toBeGreaterThan(historyBounds.height)
  expect(historyBounds.right).toBe(historyBounds.viewport)
  expect((await composer.boundingBox())?.y).toBe(composerBefore?.y)
  expect(await page.locator('#main').evaluate((element) => element.scrollTop)).toBe(0)
  await page.getByLabel('Team message', { exact: true }).fill('Browser-only team handoff')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByLabel('Team message', { exact: true })).toHaveValue('')
  await page.reload()
  await page.getByRole('link', { name: 'Team chat', exact: true }).click()
  await expect(page.getByText('Browser-only team handoff', { exact: true })).toBeVisible()
  const second = await context.newPage()
  await second.goto('/tickets?scope=team')
  await second.getByRole('link', { name: 'Team chat', exact: true }).click()
  await expect(second.getByText('Browser-only team handoff', { exact: true })).toBeVisible()
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Jordan Lee')
  await page
    .getByLabel('Team message', { exact: true })
    .fill('Confirmed by the second demo persona.')
  await page.getByRole('button', { name: 'Send message' }).click()
  await expect(page.getByLabel('Team message', { exact: true })).toHaveValue('')
  await expect(
    second.getByText('Confirmed by the second demo persona.', { exact: true }),
  ).toBeVisible()
  await expect(second.locator('.chat-message').last()).toContainText('Jordan Lee')
  const isolated = await browser.newContext()
  const visitor = await isolated.newPage()
  await visitor.goto('/tickets?scope=team')
  await visitor.getByRole('link', { name: 'Team chat', exact: true }).click()
  await expect(visitor.locator('.chat-message')).toHaveCount(8)
  await expect(visitor.getByText('Browser-only team handoff', { exact: true })).toHaveCount(0)
  await isolated.close()
  await second.close()
  await page.getByRole('button', { name: 'Reset demo', exact: true }).last().click()
  await page
    .getByRole('dialog', { name: 'Start fresh?' })
    .getByRole('button', { name: 'Reset demo', exact: true })
    .click()
  await expect(page.getByRole('dialog', { name: 'Start fresh?' })).not.toBeVisible()
  await page.getByRole('link', { name: 'Team chat', exact: true }).click()
  await expect(page.locator('.chat-message')).toHaveCount(8)
})

test('visitors can create, discuss, revise, reload, delete, and reset tickets', async ({
  page,
  context,
  browser,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/tickets?scope=team')
  await expect(page.getByRole('button', { name: 'New ticket', exact: true })).toBeEnabled()
  await expect(page.getByRole('row', { name: /VPN disconnects/ })).toBeVisible()
  await page.getByRole('link', { name: 'People', exact: false }).click()
  await expect(page.getByRole('heading', { name: 'Alex Morgan' })).toBeVisible()
  await page.getByRole('link', { name: 'Tickets', exact: false }).click()
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  const editor = page.getByRole('dialog', { name: 'Create a ticket' })
  await editor.getByLabel('Summary', { exact: true }).fill('Browser test ticket')
  await editor
    .getByLabel('Description', { exact: true })
    .fill('A fictional request used to exercise the complete workflow.')
  await chooseOption(page, editor.getByLabel('Requester', { exact: true }), 'Casey Chen')
  await editor.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await page.getByRole('row', { name: /Browser test ticket/ }).click()
  const workspace = page.getByRole('dialog', { name: 'Ticket workspace' })
  await chooseOption(
    page,
    workspace.getByRole('combobox', { name: 'Status', exact: true }),
    'In progress',
  )
  await chooseOption(
    page,
    workspace.getByRole('combobox', { name: 'Assigned to', exact: true }),
    'Sam Rivera',
  )
  await workspace
    .getByLabel('Reply as Alex Morgan', { exact: true })
    .fill('I have reproduced this and am checking the configuration.')
  await workspace.getByRole('button', { name: 'Save changes' }).click()
  await expect(workspace).not.toBeVisible()
  await page.reload()
  await page.getByLabel('Search tickets', { exact: true }).fill('Browser test ticket')
  await page.getByRole('row', { name: /Browser test ticket/ }).click()
  await expect(
    workspace.getByText('I have reproduced this and am checking the configuration.'),
  ).toBeVisible()
  await expect(workspace.getByRole('combobox', { name: 'Status', exact: true })).toHaveText(
    'In progress',
  )
  await workspace.getByRole('button', { name: 'Close ticket' }).click()
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Sam Rivera')
  await page.getByRole('row', { name: /Browser test ticket/ }).click()
  await workspace
    .getByLabel('Reply as Sam Rivera', { exact: true })
    .fill('A second agent confirms the fix.')
  await workspace.getByRole('button', { name: 'Save changes' }).click()
  await expect(workspace).not.toBeVisible()
  const isolated = await browser.newContext()
  const visitor = await isolated.newPage()
  await visitor.goto('/tickets?scope=team')
  await expect(visitor.getByRole('button', { name: 'New ticket', exact: true })).toBeEnabled()
  await visitor.getByLabel('Search tickets', { exact: true }).fill('Browser test ticket')
  await expect(visitor.getByText('No tickets match this view.')).toBeVisible()
  await isolated.close()
  await page.getByRole('row', { name: /Browser test ticket/ }).click()
  await expect(workspace.getByText('A second agent confirms the fix.')).toBeVisible()
  await workspace.getByRole('button', { name: 'Delete', exact: true }).click()
  await page
    .getByRole('dialog', { name: /^Delete SD-/ })
    .getByRole('button', { name: 'Confirm delete', exact: true })
    .click()
  await expect(page.getByText('No tickets match this view.')).toBeVisible()
  await page.getByLabel('Search tickets', { exact: true }).fill('')
  await expect(page.getByRole('row', { name: /VPN disconnects/ })).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(overflow).toBe(false)
  await page.getByRole('button', { name: 'Reset demo', exact: true }).last().click()
  const reset = page.getByRole('dialog', { name: 'Start fresh?' })
  await reset.getByRole('button', { name: 'Reset demo', exact: true }).click()
  await expect(reset).not.toBeVisible()
  await expect(page.getByRole('row', { name: /VPN disconnects/ })).toBeVisible()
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
  await page.goto('/tickets?scope=team')
  await expect(page.getByText('Browser storage is unavailable.', { exact: false })).toBeVisible()
  await page.getByRole('row', { name: /VPN disconnects/ }).click()
  await expect(
    page.getByText(
      'It seems to happen only when I switch between my home network and the hotspot.',
    ),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Close ticket' }).click()
})

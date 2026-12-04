import { test, expect } from '@playwright/test'
import { chooseOption } from './select'

test('ticket quick filters operate on one table and combine with other filters', async ({
  page,
}) => {
  await page.goto('/tickets?scope=team')
  await expect(page.getByRole('link', { name: 'Open tickets', exact: true })).toHaveCount(0)
  await page.getByRole('tab', { name: /^Unassigned/ }).click()
  await expect(page).toHaveURL(/\/tickets\?scope=team&view=unassigned$/)
  await expect(page.locator('table tbody tr')).toHaveCount(2)
  await page.reload()
  await expect(page.getByRole('tab', { name: /^Unassigned/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await chooseOption(page, page.getByLabel('Filter by status', { exact: true }), 'Pending')
  await expect(page.getByText('No tickets match this view.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(page).toHaveURL(/\/tickets\?scope=team$/)
  await expect(page.getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('table tbody tr')).toHaveCount(8)
})

test('refresh and history preserve pages, filters, ticket selection, persona, and chat draft', async ({
  page,
}) => {
  await page.goto('/chat?scope=team')
  await expect(page.getByRole('heading', { name: 'team-support' })).toBeVisible()
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Sam Rivera')
  await page
    .getByLabel('Team message', { exact: true })
    .fill('Keep this unsent draft through refresh.')
  await page.reload()
  await expect(page).toHaveURL(/\/chat\?scope=team$/)
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Sam Rivera')
  await expect(page.getByLabel('Team message', { exact: true })).toHaveValue(
    'Keep this unsent draft through refresh.',
  )

  await page.getByRole('link', { name: 'People', exact: false }).click()
  await expect(page).toHaveURL(/\/people\?scope=team$/)
  await page.getByLabel('Search people', { exact: true }).fill('Casey')
  await expect(page).toHaveURL(/\/people\?scope=team&q=Casey$/)
  await page.reload()
  await expect(page.getByLabel('Search people', { exact: true })).toHaveValue('Casey')
  await expect(page.getByRole('heading', { name: 'Casey Chen' })).toBeVisible()

  await page.getByRole('link', { name: 'Tickets', exact: false }).click()
  await page.getByRole('tab', { name: /^Open/ }).click()
  await chooseOption(page, page.getByLabel('Filter by status', { exact: true }), 'Pending')
  await expect(page).toHaveURL(/status=Pending/)
  await chooseOption(page, page.getByLabel('Filter by priority', { exact: true }), 'Low')
  await expect(page).toHaveURL(/priority=Low/)
  await page.getByLabel('Search tickets', { exact: true }).fill('printer')
  await expect(page).toHaveURL(/q=printer/)
  await page.reload()
  await expect(page.getByLabel('Search tickets', { exact: true })).toHaveValue('printer')
  await expect(page.getByLabel('Filter by status', { exact: true })).toHaveText('Pending')
  await expect(page.getByLabel('Filter by priority', { exact: true })).toHaveText('Low')

  await page.goBack()
  await expect(page).toHaveURL(/\/tickets\?scope=team$/)
  await expect(page.getByRole('tab', { name: /^All/ })).toHaveAttribute('aria-selected', 'true')
  await page.goBack()
  await expect(page).toHaveURL(/\/people\?scope=team&q=Casey$/)
  await expect(page.getByRole('heading', { name: 'Casey Chen' })).toBeVisible()
  await page.goForward()
  await page.goForward()
  await expect(page.getByLabel('Search tickets', { exact: true })).toHaveValue('printer')
  await page.getByRole('row', { name: /Shared printer queue is stuck/ }).click()
  await expect(page).toHaveURL(/ticket=SD-1044/)
  await page.reload()
  const editor = page.getByRole('dialog', { name: 'Ticket workspace' })
  await expect(editor.getByLabel('Summary', { exact: true })).toHaveValue(
    'Shared printer queue is stuck',
  )
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Sam Rivera')
  await page.goBack()
  await expect(editor).not.toBeVisible()
  await page.goForward()
  await expect(editor).toBeVisible()
  await editor.getByRole('button', { name: 'Close ticket' }).click()
  await expect(page).not.toHaveURL(/ticket=/)
})

test('direct queue URLs and pagination survive refresh', async ({ page }) => {
  await page.goto('/tickets?scope=team&view=resolved')
  await expect(page.getByRole('tab', { name: /^Resolved/ })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(page).toHaveURL(/\/tickets\?scope=team&view=resolved$/)
  await expect(page.getByRole('row', { name: /Calendar sync restored/ })).toBeVisible()
  await page.getByRole('link', { name: 'Tickets', exact: false }).click()
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  const editor = page.getByRole('dialog', { name: 'Create a ticket' })
  await editor.getByLabel('Summary', { exact: true }).fill('A ninth ticket for pagination')
  await editor
    .getByLabel('Description', { exact: true })
    .fill('A fictional ticket used to verify the second page URL.')
  await chooseOption(page, editor.getByLabel('Requester', { exact: true }), 'Casey Chen')
  await editor.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('button', { name: 'Next page', exact: true }).click()
  await expect(page).toHaveURL(/page=2/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Previous page', exact: true })).toBeEnabled()
  await expect(page.getByText('9–9 of 9 tickets', { exact: false })).toBeVisible()
})

test('attention metric excludes resolved high and critical tickets', async ({ page }) => {
  await page.goto('/tickets?scope=team')
  for (const number of ['SD-1042', 'SD-1045']) {
    await page.getByRole('button', { name: `Actions for ${number}`, exact: true }).click()
    await page.getByRole('menuitem', { name: 'Resolve', exact: true }).click()
    await expect(page.getByRole('row').filter({ hasText: number })).toContainText('Resolved')
  }
  const metric = page.getByRole('button', { name: /Needs attention/ })
  await expect(metric.locator('strong')).toContainText('01')
  await metric.click()
  await expect(page.locator('table tbody tr')).toHaveCount(1)
  await expect(page.getByRole('row', { name: /SD-1048/ })).toBeVisible()
  await expect(page.getByRole('tab', { name: /^Open/ })).toHaveAttribute('aria-selected', 'true')
  expect(new URL(page.url()).searchParams.get('scope')).toBe('team')
  expect(new URL(page.url()).searchParams.get('priority')).toBe('attention')
  await page.reload()
  await expect(page.locator('table tbody tr')).toHaveCount(1)

  await page.getByRole('tab', { name: 'My work', exact: true }).click()
  await expect(metric.locator('strong')).toContainText('00')
  await metric.click()
  await expect(page.getByText('No tickets match this view.', { exact: true })).toBeVisible()
  expect(new URL(page.url()).searchParams.get('scope')).toBe('mine')
  expect(new URL(page.url()).searchParams.get('view')).toBe('open')
})

import { test, expect } from '@playwright/test'
import { chooseOption } from './select'

test('people, services, and assets can be created, edited, used by tickets, and deleted', async ({
  page,
}) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/people')
  await page.getByRole('button', { name: 'New person', exact: true }).click()
  let editor = page.getByRole('dialog', { name: 'Create person', exact: true })
  await editor.getByLabel('Name', { exact: true }).fill('Devon Lane')
  await editor.getByLabel('Role', { exact: true }).fill('Lab technician')
  await editor.getByLabel('Team', { exact: true }).fill('Lab operations')
  await chooseOption(page, editor.getByLabel('Person type', { exact: true }), 'Agent')
  await editor.getByRole('button', { name: 'Create person', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await page.reload()
  const personCard = page
    .locator('.person-card')
    .filter({ has: page.getByRole('heading', { name: 'Devon Lane', exact: true }) })
  await personCard.getByRole('button', { name: 'Edit', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Edit person', exact: true })
  await editor.getByLabel('Role', { exact: true }).fill('Equipment specialist')
  await editor.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(personCard).toContainText('Equipment specialist')
  await page.getByRole('link', { name: 'Infrastructure', exact: true }).click()
  await page.getByRole('tab', { name: /^Services/ }).click()
  await page.getByRole('button', { name: 'New service', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Create service', exact: true })
  await editor.getByLabel('Name', { exact: true }).fill('Lab equipment')
  await editor
    .getByLabel('Description', { exact: true })
    .fill('Fictional lab equipment support and maintenance.')
  await chooseOption(page, editor.getByLabel('Service owner', { exact: true }), 'Devon Lane')
  await editor.getByLabel('Owning team', { exact: true }).fill('Lab operations')
  await editor.getByRole('button', { name: 'Create service', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('tab', { name: /^Assets/ }).click()
  await page.getByRole('button', { name: 'New asset', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Create asset', exact: true })
  await editor.getByLabel('Name', { exact: true }).fill('Demo analyzer')
  await editor.getByLabel('Asset tag', { exact: true }).fill('LAB-101')
  await editor.getByLabel('Asset type', { exact: true }).fill('Instrument')
  await chooseOption(page, editor.getByLabel('Custodian', { exact: true }), 'Devon Lane')
  await editor.getByLabel('Location', { exact: true }).fill('Demo lab')
  await chooseOption(page, editor.getByLabel('Supported service', { exact: true }), 'Lab equipment')
  await editor.getByRole('button', { name: 'Create asset', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('link', { name: /Tickets/ }).click()
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Create a ticket', exact: true })
  await editor.getByLabel('Summary', { exact: true }).fill('Calibrate demo analyzer')
  await editor
    .getByLabel('Description', { exact: true })
    .fill('Check calibration on the fictional laboratory instrument.')
  await chooseOption(page, editor.getByLabel('Requester', { exact: true }), 'Devon Lane')
  await chooseOption(page, editor.getByLabel('Assigned to', { exact: true }), 'Devon Lane')
  await chooseOption(page, editor.getByLabel('Service', { exact: true }), 'Lab equipment')
  await chooseOption(page, editor.getByLabel('Asset', { exact: true }), 'LAB-101 · Demo analyzer')
  await editor.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('tab', { name: 'My work', exact: true }).click()
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Devon Lane')
  await expect(page.getByRole('row', { name: /Calibrate demo analyzer/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /VPN disconnects/ })).toHaveCount(0)
  await page.reload()
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Devon Lane')
  await page.getByRole('link', { name: 'Board', exact: true }).click()
  await expect(page.locator('.board-card')).toHaveCount(1)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false)
  await page.getByRole('link', { name: /Tickets/ }).click()
  const row = page.getByRole('row', { name: /Calibrate demo analyzer/ })
  await row.getByRole('button', { name: /^Actions for SD-/ }).click()
  await page.getByRole('menuitem', { name: 'Delete ticket', exact: true }).click()
  let confirm = page.getByRole('dialog', { name: /^Delete SD-/ })
  await confirm.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(row).toBeVisible()
  await row.click()
  editor = page.getByRole('dialog', { name: 'Ticket workspace', exact: true })
  await editor.getByRole('button', { name: 'Delete', exact: true }).click()
  confirm = page.getByRole('dialog', { name: /^Delete SD-/ })
  await confirm.getByRole('button', { name: 'Confirm delete', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await expect(row).toHaveCount(0)
  await page.getByRole('link', { name: 'Infrastructure', exact: true }).click()
  await page.getByRole('button', { name: /Demo analyzer/ }).click()
  await page.locator('.record-detail').getByRole('button', { name: 'Edit', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Edit asset', exact: true })
  await editor.getByLabel('Location', { exact: true }).fill('Demo lab two')
  await editor.getByRole('button', { name: 'Save changes', exact: true }).click()
  await page.locator('.record-detail').getByRole('button', { name: 'Edit', exact: true }).click()
  await editor.getByRole('button', { name: 'Delete', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Delete Demo analyzer?', exact: true })
    .getByRole('button', { name: 'Confirm delete', exact: true })
    .click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('tab', { name: /^Services/ }).click()
  await page.getByRole('button', { name: 'Lab equipment', exact: true }).first().click()
  await page.locator('.record-detail').getByRole('button', { name: 'Edit', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Edit service', exact: true })
  await editor
    .getByLabel('Description', { exact: true })
    .fill('Updated fictional service description.')
  await editor.getByRole('button', { name: 'Save changes', exact: true }).click()
  await page.locator('.record-detail').getByRole('button', { name: 'Edit', exact: true }).click()
  await editor.getByRole('button', { name: 'Delete', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Delete Lab equipment?', exact: true })
    .getByRole('button', { name: 'Confirm delete', exact: true })
    .click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('link', { name: /People/ }).click()
  await personCard.getByRole('button', { name: 'Edit', exact: true }).click()
  editor = page.getByRole('dialog', { name: 'Edit person', exact: true })
  await editor.getByRole('button', { name: 'Delete', exact: true }).click()
  await page
    .getByRole('dialog', { name: 'Delete Devon Lane?', exact: true })
    .getByRole('button', { name: 'Confirm delete', exact: true })
    .click()
  await expect(editor).not.toBeVisible()
  await expect(personCard).toHaveCount(0)
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Alex Morgan')
  expect(errors).toEqual([])
})

test('table headers sort all records and row actions update tickets without opening the editor', async ({
  page,
}) => {
  await page.goto('/tickets?scope=team')
  await page.getByRole('button', { name: 'Sort by Priority', exact: true }).click()
  await expect(page.locator('table tbody tr').first()).toContainText('Critical')
  await expect(page.getByRole('columnheader', { name: 'Sort by Priority' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  )
  await page.getByRole('button', { name: 'Sort by Priority', exact: true }).click()
  await expect(page.locator('table tbody tr').first()).toContainText('Low')
  await page.reload()
  await expect(page.locator('table tbody tr').first()).toContainText('Low')
  await page.getByRole('button', { name: 'Sort by Ticket / summary', exact: true }).click()
  await expect(page.locator('table tbody tr').first()).toContainText('Calendar sync restored')
  const row = page.getByRole('row', { name: /Shared printer queue is stuck/ })
  await row.getByRole('button', { name: 'Actions for SD-1044', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Assign to me', exact: true }).click()
  await expect(row).toContainText('Alex Morgan')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await row.getByRole('button', { name: 'Actions for SD-1044', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Resolve', exact: true }).click()
  await expect(row).toContainText('Resolved')
  await row.click()
  await expect(page.getByRole('dialog', { name: 'Ticket workspace' })).toBeVisible()
})

test('reset stays on every workspace and returns original catalog data', async ({ page }) => {
  for (const path of [
    '/board?scope=team',
    '/people',
    '/infrastructure?inventory=services&record=svc-reporting',
    '/dashboard',
    '/chat',
  ]) {
    await page.goto(path)
    await page.getByRole('button', { name: 'Reset demo', exact: true }).last().click()
    await page
      .getByRole('dialog', { name: 'Start fresh?' })
      .getByRole('button', { name: 'Reset demo', exact: true })
      .click()
    await expect(page.getByRole('dialog', { name: 'Start fresh?' })).not.toBeVisible()
    expect(new URL(page.url()).pathname).toBe(path.split('?')[0])
    if (path.startsWith('/board')) await expect(page.locator('.board-card')).toHaveCount(8)
    if (path === '/people') await expect(page.locator('.person-card')).toHaveCount(11)
  }
})

test('creating a ticket in My work defaults to the selected person and remains visible', async ({
  page,
}) => {
  await page.goto('/tickets?scope=mine')
  await expect(page.locator('table tbody tr')).toHaveCount(2)
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Sam Rivera')
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  const editor = page.getByRole('dialog', { name: 'Create a ticket', exact: true })
  await expect(editor.getByLabel('Assigned to', { exact: true })).toHaveText('Sam Rivera')
  await editor.getByLabel('Summary', { exact: true }).fill('A request for my own queue')
  await editor
    .getByLabel('Description', { exact: true })
    .fill('A fictional request assigned to the current demo person.')
  await chooseOption(page, editor.getByLabel('Requester', { exact: true }), 'Casey Chen')
  await editor.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await expect(page.getByRole('row', { name: /A request for my own queue/ })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Sam Rivera')
  await expect(page.getByRole('row', { name: /A request for my own queue/ })).toBeVisible()
})

test('demoting the selected agent keeps a valid persona for ticket actions', async ({ page }) => {
  await page.goto('/people')
  await page.getByRole('button', { name: 'New person', exact: true }).click()
  const createPerson = page.getByRole('dialog', { name: 'Create person', exact: true })
  await createPerson.getByLabel('Name', { exact: true }).fill('Devon Lane')
  await createPerson.getByLabel('Role', { exact: true }).fill('Lab technician')
  await createPerson.getByLabel('Team', { exact: true }).fill('Lab operations')
  await chooseOption(page, createPerson.getByLabel('Person type', { exact: true }), 'Agent')
  await createPerson.getByRole('button', { name: 'Create person', exact: true }).click()
  await expect(createPerson).not.toBeVisible()
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Devon Lane')

  const card = (name: string) =>
    page.locator('.person-card').filter({ has: page.getByRole('heading', { name, exact: true }) })
  await card('Devon Lane').getByRole('button', { name: 'Edit', exact: true }).click()
  const editPerson = page.getByRole('dialog', { name: 'Edit person', exact: true })
  await editPerson.getByLabel('Name', { exact: true }).fill('Devon Park')
  await editPerson.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(editPerson).not.toBeVisible()
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Devon Park')

  await card('Devon Park').getByRole('button', { name: 'Edit', exact: true }).click()
  await chooseOption(page, editPerson.getByLabel('Person type', { exact: true }), 'Requester')
  await editPerson.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(editPerson).not.toBeVisible()
  await expect(card('Devon Park').locator('.person-type')).toHaveText('Requester')
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Alex Morgan')
  await page.reload()
  await expect(page.getByLabel('Demo persona', { exact: true })).toHaveText('Alex Morgan')

  await page.getByRole('link', { name: /Tickets/ }).click()
  const printer = page.getByRole('row', { name: /Shared printer queue is stuck/ })
  await printer.getByRole('button', { name: 'Actions for SD-1044', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Assign to me', exact: true }).click()
  await expect(printer).toContainText('Alex Morgan')
  await page.getByRole('tab', { name: 'My work', exact: true }).click()
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  const ticket = page.getByRole('dialog', { name: 'Create a ticket', exact: true })
  await expect(ticket.getByLabel('Assigned to', { exact: true })).toHaveText('Alex Morgan')
  await ticket.getByLabel('Summary', { exact: true }).fill('Ticket after persona demotion')
  await ticket
    .getByLabel('Description', { exact: true })
    .fill('A fictional request created after the selected agent became a requester.')
  await chooseOption(page, ticket.getByLabel('Requester', { exact: true }), 'Devon Park')
  await ticket.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(ticket).not.toBeVisible()
  await expect(page.getByRole('row', { name: /Ticket after persona demotion/ })).toContainText(
    'Alex Morgan',
  )
})

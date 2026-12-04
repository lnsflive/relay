import { test, expect } from '@playwright/test'
import { chooseOption } from './select'

test('dashboard charts and service/asset/person relationships use live workspace records', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await expect(page).toHaveURL(/\/dashboard$/)
  await page.getByRole('tab', { name: 'Team · All', exact: true }).click()
  await expect(page.getByTestId('dashboard-open')).toHaveText('6')
  await expect(page.getByTestId('dashboard-risk')).toHaveText('4')
  for (const name of [
    'Requests by category chart',
    'Ticket status chart',
    'Agent workload chart',
  ]) {
    await expect(page.getByRole('img', { name, exact: true })).toBeVisible()
  }
  await page.getByRole('link', { name: 'Infrastructure', exact: true }).click()
  await page.getByRole('tab', { name: /^Services/ }).click()
  await page.getByRole('button', { name: 'Reporting platform', exact: true }).first().click()
  const detail = page.locator('.record-detail')
  await expect(
    detail.getByRole('heading', { name: 'Reporting platform', exact: true }),
  ).toBeVisible()
  await expect(detail.getByRole('button', { name: 'Digital workspace', exact: true })).toBeVisible()
  await detail.getByRole('button', { name: 'APP-202 · Reporting application', exact: true }).click()
  await expect(
    detail.getByRole('heading', { name: 'Reporting application', exact: true }),
  ).toBeVisible()
  await detail.getByRole('link', { name: 'Drew Patel', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Drew Patel', exact: true })).toBeVisible()
  await page.goto('/infrastructure?inventory=assets&record=ast-reporting')
  await page.getByRole('link', { name: 'Open related queue', exact: true }).click()
  await expect(page).toHaveURL(/asset=ast-reporting/)
  await page.getByRole('row', { name: /Reporting dashboard fails to load/ }).click()
  const editor = page.getByRole('dialog', { name: 'Ticket workspace' })
  await expect(editor.getByLabel('Service', { exact: true })).toHaveText('Reporting platform')
  await chooseOption(page, editor.getByLabel('Status', { exact: true }), 'Resolved')
  await editor.getByRole('button', { name: 'Save changes', exact: true }).click()
  await expect(editor).not.toBeVisible()
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(page.getByTestId('dashboard-open')).toHaveText('5')
  await page.getByRole('link', { name: 'Tickets', exact: false }).click()
  await page.getByRole('button', { name: 'New ticket', exact: true }).click()
  const create = page.getByRole('dialog', { name: 'Create a ticket' })
  await create.getByLabel('Summary', { exact: true }).fill('A linked network request')
  await create
    .getByLabel('Description', { exact: true })
    .fill('A fictional request attached to the demo gateway.')
  await chooseOption(page, create.getByLabel('Requester', { exact: true }), 'Casey Chen')
  await chooseOption(page, create.getByLabel('Service', { exact: true }), 'Connectivity')
  await chooseOption(
    page,
    create.getByLabel('Asset', { exact: true }),
    'NET-101 · Remote access gateway',
  )
  await create.getByRole('button', { name: 'Create ticket', exact: true }).click()
  await expect(create).not.toBeVisible()
  await page.goto('/infrastructure?inventory=assets&record=ast-vpn')
  await expect(
    page.locator('.record-detail').getByRole('button', { name: /A linked network request/ }),
  ).toBeVisible()
  expect(errors).toEqual([])
})

test('personal and team boards persist drag and keyboard moves without table filters', async ({
  page,
}, testInfo) => {
  await page.goto('/board')
  const board = page.getByRole('region', { name: 'Ticket Kanban board', exact: true })
  await expect(board.locator('.board-card')).toHaveCount(8)
  await expect(page.getByRole('tab').first()).toHaveText('Team · All')
  await expect(page.getByRole('tab', { name: 'Team · All', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await page.getByRole('tab', { name: 'My work', exact: true }).click()
  await expect(board.locator('.board-card')).toHaveCount(2)
  await expect(page.getByLabel('Search tickets', { exact: true })).toHaveCount(0)
  await expect(board.getByRole('combobox')).toHaveCount(0)
  await chooseOption(page, page.getByLabel('Demo persona', { exact: true }), 'Sam Rivera')
  await expect(board.locator('[data-ticket-number="SD-1044"]')).toBeVisible()
  await expect(board.locator('[data-ticket-number="SD-1042"]')).toHaveCount(0)
  await page.getByRole('tab', { name: 'Team · All', exact: true }).click()
  await expect(board.locator('.board-card')).toHaveCount(8)
  await expect(page.getByLabel('Move SD-1042', { exact: true })).toBeEnabled()
  await page.getByLabel('Move SD-1042', { exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(
    page
      .getByRole('region', { name: 'Pending column', exact: true })
      .locator('[data-ticket-number="SD-1042"]'),
  ).toBeVisible()
  await expect(page.getByLabel('Move SD-1042', { exact: true })).toBeEnabled()
  await page.getByLabel('Move SD-1042', { exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(
    page
      .getByRole('region', { name: 'Resolved column', exact: true })
      .locator('[data-ticket-number="SD-1042"]'),
  ).toBeVisible()
  await expect(page.getByLabel('Move SD-1042', { exact: true })).toBeEnabled()
  if (testInfo.project.name === 'desktop') {
    await board
      .locator('[data-ticket-number="SD-1043"]')
      .dragTo(page.getByRole('region', { name: 'Pending column', exact: true }), {
        sourcePosition: { x: 10, y: 10 },
        targetPosition: { x: 10, y: 10 },
      })
    await expect(
      page
        .getByRole('region', { name: 'Pending column', exact: true })
        .locator('[data-ticket-number="SD-1043"]'),
    ).toBeVisible()
  }
  if (testInfo.project.name === 'mobile') {
    const handle = page.getByLabel('Move SD-1043', { exact: true })
    await handle.scrollIntoViewIfNeeded()
    const source = await handle.boundingBox()
    const target = await page
      .getByRole('region', { name: 'In progress column', exact: true })
      .boundingBox()
    expect(source && target).toBeTruthy()
    if (!source || !target) throw new Error('Board drag coordinates are unavailable')
    const cdp = await page.context().newCDPSession(page)
    const start = { x: source.x + source.width / 2, y: source.y + source.height / 2 }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: Math.min(target.x + 20, page.viewportSize()?.width ?? 390), y: start.y }],
    })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(
      page
        .getByRole('region', { name: 'In progress column', exact: true })
        .locator('[data-ticket-number="SD-1043"]'),
    ).toBeVisible()
    await cdp.detach()
  }
  await page.reload()
  await expect(
    page
      .getByRole('region', { name: 'Resolved column', exact: true })
      .locator('[data-ticket-number="SD-1042"]'),
  ).toBeVisible()
  await board
    .getByRole('button', { name: 'VPN disconnects during remote sessions', exact: true })
    .click()
  const editor = page.getByRole('dialog', { name: 'Ticket workspace' })
  await expect(editor.getByLabel('Status', { exact: true })).toHaveText('Resolved')
  await expect(editor.getByText(/status: Pending → Resolved/)).toBeVisible()
  await editor.getByRole('button', { name: 'Close ticket', exact: true }).click()
  await page.getByRole('link', { name: /Tickets/ }).click()
  await page.getByRole('tab', { name: /^Resolved/ }).click()
  await expect(page.locator('table tbody tr')).toHaveCount(3)
})

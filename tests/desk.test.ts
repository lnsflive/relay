import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDesk } from '../app/data/store.ts'
import { seedTickets } from '../app/data/seed.ts'
import {
  createTicket,
  reviseTicket,
  filterTickets,
  ticketFieldsSchema,
} from '../app/domain/tickets.ts'

const fields = {
  title: 'A new demo request',
  description: 'A fictional issue that needs some attention.',
  requester: 'Taylor Brooks',
  status: 'New',
  priority: 'High',
  category: 'Software',
  assignee: 'Unassigned',
} as const

test('seed is fictional, schema-valid, and includes conversations', () => {
  const tickets = seedTickets()
  assert.equal(tickets.length, 8)
  assert.equal(new Set(tickets.map((ticket) => ticket.id)).size, 8)
  for (const ticket of tickets) {
    assert.equal(ticket.activity.filter((event) => event.kind === 'note').length, 2)
    assert.ok(ticket.activity.every((event) => event.author.length > 0))
  }
})

test('real store supports CRUD, reload persistence, and reset', async () => {
  const name = crypto.randomUUID()
  let store = await openDesk(name)
  assert.equal((await store.load()).length, 8)
  const ticket = createTicket(fields)
  await store.save(ticket, null)
  const revised = reviseTicket(
    ticket,
    { ...fields, status: 'Resolved', assignee: 'Alex Morgan' },
    'Resolved with a sample configuration.',
    undefined,
    'Jordan Lee',
  )
  await store.save(revised, ticket.revision)
  store.close()
  store = await openDesk(name)
  const saved = (await store.load()).find((item) => item.id === ticket.id)
  assert.deepEqual(saved, revised)
  assert.equal(saved?.activity.at(-1)?.author, 'Jordan Lee')
  assert.equal(saved?.status, 'Resolved')
  await store.remove(revised)
  assert.equal((await store.load()).length, 8)
  await store.reset()
  assert.deepEqual(
    (await store.load()).map((item) => item.number).sort(),
    seedTickets()
      .map((item) => item.number)
      .sort(),
  )
  store.close()
})

test('deleting every ticket keeps the workspace empty after reopening', async () => {
  const name = crypto.randomUUID()
  let store = await openDesk(name)
  for (const ticket of await store.load()) await store.remove(ticket)
  store.close()
  store = await openDesk(name)
  assert.equal((await store.load()).length, 0)
  store.close()
})

test('two open connections cannot overwrite or delete a newer revision', async () => {
  const name = crypto.randomUUID()
  const first = await openDesk(name)
  const second = await openDesk(name)
  const ticket = createTicket(fields)
  await first.save(ticket, null)
  const changed = reviseTicket(ticket, { ...fields, priority: 'Critical' })
  await second.save(changed, ticket.revision)
  await assert.rejects(
    first.save(reviseTicket(ticket, { ...fields, status: 'Pending' }), ticket.revision),
    /changed in another tab/,
  )
  await assert.rejects(first.remove(ticket), /changed in another tab/)
  assert.deepEqual(
    (await first.load()).find((item) => item.id === ticket.id),
    changed,
  )
  first.close()
  second.close()
})

test('storage names isolate independent demos', async () => {
  const first = await openDesk(crypto.randomUUID())
  const second = await openDesk(crypto.randomUUID())
  await first.save(createTicket(fields), null)
  assert.equal((await first.load()).length, 9)
  assert.equal((await second.load()).length, 8)
  first.close()
  second.close()
})

test('reset invalidates an editor holding a sample ticket from before reset', async () => {
  const store = await openDesk(crypto.randomUUID())
  const old = (await store.load())[0]
  assert.ok(old)
  await store.reset()
  await assert.rejects(
    store.save(reviseTicket(old, { ...old, title: 'A stale update after reset' }), old.revision),
    /changed in another tab/,
  )
  assert.equal((await store.load()).length, 8)
  store.close()
})

test('validation, combined filters, and unchanged edits behave predictably', () => {
  assert.equal(ticketFieldsSchema.safeParse({ ...fields, title: ' ' }).success, false)
  const ticket = createTicket(fields)
  assert.deepEqual(reviseTicket(ticket, fields), ticket)
  assert.equal(filterTickets([ticket], 'taylor', 'New', 'High', 'Open tickets').length, 1)
  assert.equal(filterTickets([ticket], 'nonexistent', '', '', 'All tickets').length, 0)
  assert.equal(filterTickets([ticket], '', '', '', 'Resolved').length, 0)
  assert.equal(filterTickets([ticket], '', '', '', 'Unassigned').length, 1)
})

import 'fake-indexeddb/auto'
import { openDB } from 'idb'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDesk } from '../app/data/store.ts'
import { seedChat } from '../app/data/seed.ts'
import { createTicket } from '../app/domain/tickets.ts'
import { createMessage, messageTextSchema } from '../app/domain/chat.ts'

test('chat seeds once, persists messages from different personas, and resets', async () => {
  const name = crypto.randomUUID()
  let store = await openDesk(name)
  assert.equal((await store.loadChat()).length, seedChat().length)
  const message = createMessage('I can take the next request.', 'Sam Rivera')
  await store.send(message)
  store.close()
  store = await openDesk(name)
  assert.deepEqual((await store.loadChat()).at(-1), message)
  await store.send(createMessage('Thanks, Sam.', 'Alex Morgan'))
  assert.equal((await store.loadChat()).length, seedChat().length + 2)
  await store.reset()
  assert.equal((await store.loadChat()).length, seedChat().length)
  assert.ok(!(await store.loadChat()).some((item) => item.id === message.id))
  store.close()
})

test('upgrading the original database adds chat without replacing existing tickets', async () => {
  const name = crypto.randomUUID()
  const original = await openDB(name, 1, {
    upgrade(db) {
      db.createObjectStore('tickets', { keyPath: 'id' })
      db.createObjectStore('settings')
    },
  })
  const ticket = createTicket({
    title: 'Keep my original ticket',
    description: 'Existing browser data must survive the chat upgrade.',
    requester: 'Casey Chen',
    status: 'Pending',
    priority: 'High',
    category: 'Access',
    assignee: 'Sam Rivera',
  })
  await original.put('tickets', ticket)
  await original.put('settings', true, 'initialized')
  original.close()
  const upgraded = await openDesk(name)
  assert.deepEqual(await upgraded.load(), [ticket])
  assert.equal((await upgraded.loadChat()).length, seedChat().length)
  upgraded.close()
})

test('simultaneous sends preserve both messages and independent demos remain isolated', async () => {
  const name = crypto.randomUUID()
  const first = await openDesk(name)
  const second = await openDesk(name)
  const visitor = await openDesk(crypto.randomUUID())
  const a = createMessage('First tab handoff', 'Alex Morgan')
  const b = createMessage('Second tab reply', 'Jordan Lee')
  await Promise.all([first.send(a), second.send(b)])
  const ids = (await second.loadChat()).map((message) => message.id)
  assert.ok(ids.includes(a.id) && ids.includes(b.id))
  assert.equal((await visitor.loadChat()).length, seedChat().length)
  assert.equal(messageTextSchema.safeParse('   ').success, false)
  assert.equal(messageTextSchema.safeParse('x'.repeat(2001)).success, false)
  first.close()
  second.close()
  visitor.close()
})

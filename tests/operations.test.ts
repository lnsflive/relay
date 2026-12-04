import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDB } from 'idb'
import { seedTickets, seedCatalog } from '../app/data/seed.ts'
import { assets, services } from '../app/domain/catalog.ts'
import { operationsSummary, serviceHealth, assetTickets } from '../app/domain/operations.ts'
import { reviseTicket, ticketFormSchema } from '../app/domain/tickets.ts'
import { openDesk } from '../app/data/store.ts'

test('seed relationships resolve to real records and reject inconsistent service/asset pairs', () => {
  const tickets = seedTickets()
  for (const ticket of tickets) {
    assert.ok(
      assets.some((asset) => asset.id === ticket.assetId && asset.serviceId === ticket.serviceId),
    )
    assert.ok(services.some((service) => service.id === ticket.serviceId))
  }
  const ticket = tickets.find((item) => item.number === 'SD-1042')
  assert.ok(ticket)
  assert.equal(
    ticketFormSchema(seedCatalog()).safeParse({ ...ticket, serviceId: 'svc-reporting' }).success,
    false,
  )
  assert.equal(
    ticketFormSchema(seedCatalog()).safeParse({ ...ticket, assetId: 'missing-asset' }).success,
    false,
  )
  assert.equal(assetTickets('ast-vpn', tickets).length, 1)
})

test('dashboard totals and propagated service health change with the actual tickets', () => {
  const tickets = seedTickets()
  const summary = operationsSummary(tickets)
  assert.equal(summary.open, 6)
  assert.equal(summary.urgent, 3)
  assert.equal(summary.affectedAssets, 6)
  assert.equal(summary.atRiskServices, 4)
  assert.equal(
    summary.status.reduce((sum, row) => sum + row.tickets, 0),
    8,
  )
  assert.equal(serviceHealth('svc-reporting', tickets), 'Disrupted')
  assert.equal(serviceHealth('svc-workspace', tickets), 'At risk')
  const resolvedUrgent = tickets.map((ticket) =>
    ['Critical', 'High'].includes(ticket.priority)
      ? reviseTicket(ticket, { ...ticket, status: 'Resolved' })
      : ticket,
  )
  assert.equal(operationsSummary(resolvedUrgent).atRiskServices, 0)
  assert.equal(operationsSummary(resolvedUrgent).open, 3)
  assert.equal(serviceHealth('svc-reporting', resolvedUrgent), 'Operational')
})

test('the demo service dependency graph is valid and acyclic', () => {
  function visit(id: string, path: string[]) {
    assert.ok(!path.includes(id), `Dependency cycle at ${id}`)
    const service = services.find((item) => item.id === id)
    assert.ok(service, `Missing service ${id}`)
    for (const dependency of service.dependsOn) visit(dependency, [...path, id])
  }
  for (const service of services) visit(service.id, [])
})

test('v2 ticket edits survive relationship migration and migrated revisions are stable', async () => {
  const name = crypto.randomUUID()
  const db = await openDB(name, 2, {
    upgrade(database) {
      database.createObjectStore('tickets', { keyPath: 'id' })
      database.createObjectStore('settings')
      database.createObjectStore('messages', { keyPath: 'id' })
    },
  })
  const seed = seedTickets().find((ticket) => ticket.number === 'SD-1042')
  assert.ok(seed)
  const { assetId, serviceId, ...oldFields } = seed
  const old = { ...oldFields, title: 'A user-edited VPN ticket', revision: 4 }
  await db.put('tickets', old)
  await db.put('settings', true, 'initialized')
  await db.put('settings', true, 'chat-initialized')
  db.close()
  let store = await openDesk(name)
  const migrated = (await store.load())[0]
  assert.ok(migrated)
  assert.equal(migrated.title, old.title)
  assert.equal(migrated.id, old.id)
  assert.equal(migrated.revision, 5)
  assert.equal(migrated.assetId, 'ast-vpn')
  assert.equal(migrated.serviceId, 'svc-connectivity')
  const moved = reviseTicket(migrated, { ...migrated, status: 'Resolved' })
  await store.save(moved, migrated.revision)
  store.close()
  store = await openDesk(name)
  assert.deepEqual((await store.load())[0], moved)
  assert.match(moved.activity.at(-1)?.text ?? '', /status: In progress → Resolved/)
  store.close()
})

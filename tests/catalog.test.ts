import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDB } from 'idb'
import { openDesk } from '../app/data/store.ts'
import { createTicket, reviseTicket } from '../app/domain/tickets.ts'

const person = {
  id: 'new-person',
  name: 'Devon Lane',
  role: 'Technician',
  team: 'IT operations',
  type: 'Agent',
} as const

test('people, assets, and services support persistent CRUD and ticket references', async () => {
  const name = crypto.randomUUID()
  let store = await openDesk(name)
  let catalog = await store.loadCatalog()
  await store.changeCatalog(
    { kind: 'save-person', record: person },
    catalog.revision,
    'Alex Morgan',
  )
  catalog = await store.loadCatalog()
  const service = {
    id: 'new-service',
    name: 'Lab equipment',
    description: 'Fictional laboratory equipment support.',
    owner: person.name,
    team: 'Lab operations',
    dependsOn: [],
  }
  await store.changeCatalog(
    { kind: 'save-service', record: service },
    catalog.revision,
    'Alex Morgan',
  )
  catalog = await store.loadCatalog()
  const asset = {
    id: 'new-asset',
    tag: 'LAB-101',
    name: 'Demo analyzer',
    type: 'Instrument',
    owner: person.name,
    location: 'Demo lab',
    serviceId: service.id,
    lifecycle: 'In service',
  } as const
  await store.changeCatalog({ kind: 'save-asset', record: asset }, catalog.revision, 'Alex Morgan')
  const ticket = createTicket({
    title: 'Check analyzer calibration',
    description: 'A fictional equipment maintenance request.',
    requester: person.name,
    assignee: person.name,
    status: 'New',
    priority: 'Medium',
    category: 'Hardware',
    serviceId: service.id,
    assetId: asset.id,
  })
  await store.save(ticket, null)
  catalog = await store.loadCatalog()
  await store.changeCatalog(
    { kind: 'save-person', record: { ...person, name: 'Devon Park' } },
    catalog.revision,
    'Alex Morgan',
  )
  const renamed = (await store.load()).find((item) => item.id === ticket.id)
  assert.equal(renamed?.requester, 'Devon Park')
  assert.equal(renamed?.assignee, 'Devon Park')
  assert.equal(renamed?.revision, 2)
  catalog = await store.loadCatalog()
  assert.equal(catalog.assets.find((item) => item.id === asset.id)?.owner, 'Devon Park')
  assert.equal(catalog.services.find((item) => item.id === service.id)?.owner, 'Devon Park')
  await assert.rejects(
    store.changeCatalog(
      { kind: 'delete-service', id: service.id },
      catalog.revision,
      'Alex Morgan',
    ),
    /Move supporting assets/,
  )
  await store.changeCatalog({ kind: 'delete-asset', id: asset.id }, catalog.revision, 'Alex Morgan')
  assert.equal((await store.load()).find((item) => item.id === ticket.id)?.assetId, null)
  catalog = await store.loadCatalog()
  await store.changeCatalog(
    { kind: 'delete-service', id: service.id },
    catalog.revision,
    'Alex Morgan',
  )
  assert.equal((await store.load()).find((item) => item.id === ticket.id)?.serviceId, null)
  catalog = await store.loadCatalog()
  await assert.rejects(
    store.changeCatalog({ kind: 'delete-person', id: person.id }, catalog.revision, 'Alex Morgan'),
    /Reassign this person/,
  )
  const linkedTicket = (await store.load()).find((item) => item.id === ticket.id)
  assert.ok(linkedTicket)
  await store.remove(linkedTicket)
  await store.changeCatalog(
    { kind: 'delete-person', id: person.id },
    catalog.revision,
    'Alex Morgan',
  )
  store.close()
  store = await openDesk(name)
  catalog = await store.loadCatalog()
  assert.ok(!catalog.people.some((item) => item.id === person.id))
  assert.ok(!catalog.assets.some((item) => item.id === asset.id))
  assert.ok(!catalog.services.some((item) => item.id === service.id))
  store.close()
})

test('catalog edits reject cycles, duplicate tags, stale tabs, and stale ticket relationships atomically', async () => {
  const name = crypto.randomUUID()
  const store = await openDesk(name)
  const second = await openDesk(name)
  let catalog = await store.loadCatalog()
  const service = catalog.services.find((item) => item.id === 'svc-connectivity')
  const asset = catalog.assets.find((item) => item.id === 'ast-vpn')
  assert.ok(service && asset)
  await assert.rejects(
    store.changeCatalog(
      { kind: 'save-service', record: { ...service, dependsOn: ['svc-reporting'] } },
      catalog.revision,
      'Alex Morgan',
    ),
    /cycle/,
  )
  assert.deepEqual(await store.loadCatalog(), catalog)
  await assert.rejects(
    store.changeCatalog(
      { kind: 'save-asset', record: { ...asset, id: 'duplicate' } },
      catalog.revision,
      'Alex Morgan',
    ),
    /unique/,
  )
  await store.changeCatalog(
    { kind: 'save-person', record: person },
    catalog.revision,
    'Alex Morgan',
  )
  await assert.rejects(
    second.changeCatalog(
      { kind: 'save-service', record: { ...service, name: 'Stale name' } },
      catalog.revision,
      'Sam Rivera',
    ),
    /another tab/,
  )
  catalog = await store.loadCatalog()
  const ticket = (await store.load()).find((item) => item.assetId === asset.id)
  assert.ok(ticket)
  await store.changeCatalog({ kind: 'delete-asset', id: asset.id }, catalog.revision, 'Alex Morgan')
  await assert.rejects(
    store.save(reviseTicket(ticket, { ...ticket, title: 'Stale asset link' }), ticket.revision),
  )
  assert.equal((await store.load()).find((item) => item.id === ticket.id)?.assetId, null)
  await store.reset()
  await assert.rejects(
    store.changeCatalog({ kind: 'save-person', record: person }, catalog.revision, 'Alex Morgan'),
    /another tab/,
  )
  store.close()
  second.close()
})

test('v3 upgrade adds editable catalog once and preserves existing ticket edits', async () => {
  const name = crypto.randomUUID()
  let store = await openDesk(name)
  const ticket = (await store.load())[0]
  assert.ok(ticket)
  const edited = reviseTicket(ticket, { ...ticket, title: 'Preserved before catalog upgrade' })
  await store.save(edited, ticket.revision)
  store.close()
  const oldName = crypto.randomUUID()
  const old = await openDB(oldName, 3, {
    upgrade(database) {
      database.createObjectStore('tickets', { keyPath: 'id' })
      database.createObjectStore('messages', { keyPath: 'id' })
      database.createObjectStore('settings')
    },
  })
  const legacy = { ...edited, requester: 'Imported Demo Requester' }
  await old.put('tickets', legacy)
  for (const key of ['initialized', 'chat-initialized', 'relationships-initialized'])
    await old.put('settings', true, key)
  old.close()
  store = await openDesk(oldName)
  assert.deepEqual((await store.load())[0], legacy)
  let catalog = await store.loadCatalog()
  assert.ok(catalog.people.some((person) => person.name === 'Imported Demo Requester'))
  await store.changeCatalog(
    { kind: 'save-person', record: person },
    catalog.revision,
    'Alex Morgan',
  )
  store.close()
  store = await openDesk(oldName)
  catalog = await store.loadCatalog()
  assert.ok(catalog.people.some((item) => item.id === person.id))
  await store.reset()
  assert.ok(!(await store.loadCatalog()).people.some((item) => item.id === person.id))
  store.close()
})

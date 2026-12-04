import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { ticketSchema, ticketFormSchema, type Ticket } from '../domain/tickets.ts'
import { chatMessageSchema, type ChatMessage } from '../domain/chat.ts'
import { seedChat, seedTickets, seedCatalog } from './seed.ts'
import { catalogSchema, seedRelationships, type Catalog } from '../domain/catalog.ts'

import {
  applyCatalogChange,
  catalogChangeSchema,
  type CatalogChange,
} from '../domain/catalogChanges.ts'

interface DeskDatabase extends DBSchema {
  catalog: { key: string; value: Catalog }
  tickets: { key: string; value: Ticket }
  messages: { key: string; value: ChatMessage }
  settings: { key: string; value: boolean }
}

export async function openDesk(name = 'relay-portfolio-demo-v1') {
  const db = await openDB<DeskDatabase>(name, 4, {
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        database.createObjectStore('tickets', { keyPath: 'id' })
        database.createObjectStore('settings')
      }
      if (oldVersion < 4) database.createObjectStore('catalog')
      if (oldVersion < 2) database.createObjectStore('messages', { keyPath: 'id' })
    },
    blocking() {
      db.close()
    },
  })
  const tx = db.transaction(['tickets', 'messages', 'settings', 'catalog'], 'readwrite')
  if (!(await tx.objectStore('settings').get('initialized'))) {
    for (const ticket of seedTickets()) await tx.objectStore('tickets').put(ticket)
    await tx.objectStore('settings').put(true, 'initialized')
  }
  if (!(await tx.objectStore('settings').get('chat-initialized'))) {
    for (const message of seedChat()) await tx.objectStore('messages').add(message)
    await tx.objectStore('settings').put(true, 'chat-initialized')
  }
  if (!(await tx.objectStore('settings').get('relationships-initialized'))) {
    for (const stored of await tx.objectStore('tickets').getAll()) {
      if (!Object.hasOwn(stored, 'assetId') || !Object.hasOwn(stored, 'serviceId')) {
        const links = stored.id.startsWith('sample-') ? seedRelationships[stored.number] : undefined
        await tx.objectStore('tickets').put(
          ticketSchema.parse({
            ...stored,
            assetId: links?.assetId ?? null,
            serviceId: links?.serviceId ?? null,
            revision: stored.revision + 1,
          }),
        )
      }
    }
    await tx.objectStore('settings').put(true, 'relationships-initialized')
  }
  if (!(await tx.objectStore('catalog').get('workspace'))) {
    const catalog = seedCatalog()
    for (const ticket of await tx.objectStore('tickets').getAll()) {
      for (const [name, type] of [
        [ticket.requester, 'Requester'],
        [ticket.assignee, 'Agent'],
      ] as const) {
        if (name === 'Unassigned') continue
        const existing = catalog.people.find((person) => person.name === name)
        if (!existing)
          catalog.people.push({
            id: crypto.randomUUID(),
            name,
            type,
            role: 'Imported person',
            team: 'Demo workspace',
          })
        else if (type === 'Agent') existing.type = 'Agent'
      }
    }
    await tx.objectStore('catalog').put(catalogSchema.parse(catalog), 'workspace')
  }
  await tx.done
  return new DeskStore(db)
}

export class DeskStore {
  private db: IDBPDatabase<DeskDatabase>
  constructor(db: IDBPDatabase<DeskDatabase>) {
    this.db = db
  }

  async load(): Promise<Ticket[]> {
    return ticketSchema.array().parse(await this.db.getAll('tickets'))
  }

  async loadCatalog(): Promise<Catalog> {
    return catalogSchema.parse(await this.db.get('catalog', 'workspace'))
  }

  async changeCatalog(change: CatalogChange, expectedRevision: string, author: string) {
    const parsed = catalogChangeSchema.parse(change)
    const tx = this.db.transaction(['catalog', 'tickets'], 'readwrite')
    const current = catalogSchema.parse(await tx.objectStore('catalog').get('workspace'))
    if (current.revision !== expectedRevision) {
      await tx.done
      throw new Error(
        'The directory changed in another tab. Close and reopen this editor to load the latest records.',
      )
    }
    const tickets = ticketSchema.array().parse(await tx.objectStore('tickets').getAll())
    const next = applyCatalogChange(current, tickets, parsed, author)
    await tx.objectStore('catalog').put(next.catalog, 'workspace')
    for (const ticket of next.tickets) await tx.objectStore('tickets').put(ticket)
    await tx.done
  }

  async loadChat(): Promise<ChatMessage[]> {
    return chatMessageSchema
      .array()
      .parse(await this.db.getAll('messages'))
      .sort((a, b) => a.sentAt.localeCompare(b.sentAt) || a.id.localeCompare(b.id))
  }

  async send(message: ChatMessage) {
    const parsed = chatMessageSchema.parse(message)
    const tx = this.db.transaction('messages', 'readwrite')
    await Promise.all([tx.store.add(parsed), tx.done])
  }

  async save(ticket: Ticket, expectedRevision: number | null) {
    const parsed = ticketSchema.parse(ticket)
    const tx = this.db.transaction(['tickets', 'catalog'], 'readwrite')
    const catalog = catalogSchema.parse(await tx.objectStore('catalog').get('workspace'))
    ticketFormSchema(catalog).parse(parsed)
    const current = await tx.objectStore('tickets').get(parsed.id)
    if ((current?.revision ?? null) !== expectedRevision) {
      await tx.done
      throw new Error(
        'This ticket changed in another tab. Close and reopen it to load the latest version.',
      )
    }
    await tx.objectStore('tickets').put(parsed)
    await tx.done
  }

  async remove(ticket: Ticket) {
    const tx = this.db.transaction('tickets', 'readwrite')
    const current = await tx.store.get(ticket.id)
    if (current?.revision !== ticket.revision) {
      await tx.done
      throw new Error('This ticket changed in another tab. Close and reopen it before deleting.')
    }
    await tx.store.delete(ticket.id)
    await tx.done
  }

  async reset() {
    const tx = this.db.transaction(['tickets', 'messages', 'catalog'], 'readwrite')
    await tx.objectStore('tickets').clear()
    await tx.objectStore('messages').clear()
    await tx.objectStore('catalog').put(seedCatalog(), 'workspace')
    for (const ticket of seedTickets()) await tx.objectStore('tickets').put(ticket)
    for (const message of seedChat()) await tx.objectStore('messages').put(message)
    await tx.done
  }

  close() {
    this.db.close()
  }
}

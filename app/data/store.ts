import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { ticketSchema, type Ticket } from '../domain/tickets.ts'
import { seedTickets } from './seed.ts'

interface DeskDatabase extends DBSchema {
  tickets: { key: string; value: Ticket }
  settings: { key: string; value: boolean }
}

export async function openDesk(name = 'relay-portfolio-demo-v1') {
  const db = await openDB<DeskDatabase>(name, 1, {
    upgrade(database) {
      database.createObjectStore('tickets', { keyPath: 'id' })
      database.createObjectStore('settings')
    },
    blocking() {
      db.close()
    },
  })
  const tx = db.transaction(['tickets', 'settings'], 'readwrite')
  if (!(await tx.objectStore('settings').get('initialized'))) {
    for (const ticket of seedTickets()) await tx.objectStore('tickets').put(ticket)
    await tx.objectStore('settings').put(true, 'initialized')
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

  async save(ticket: Ticket, expectedRevision: number | null) {
    const parsed = ticketSchema.parse(ticket)
    const tx = this.db.transaction('tickets', 'readwrite')
    const current = await tx.store.get(parsed.id)
    if ((current?.revision ?? null) !== expectedRevision) {
      await tx.done
      throw new Error(
        'This ticket changed in another tab. Close and reopen it to load the latest version.',
      )
    }
    await tx.store.put(parsed)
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
    const tx = this.db.transaction('tickets', 'readwrite')
    await tx.store.clear()
    for (const ticket of seedTickets()) await tx.store.put(ticket)
    await tx.done
  }

  close() {
    this.db.close()
  }
}

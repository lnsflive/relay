import { z } from 'zod'
import { catalogSchema, personSchema, assetSchema, serviceSchema, type Catalog } from './catalog.ts'
import { reviseTicket, type Ticket } from './tickets.ts'

export const catalogChangeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('save-person'), record: personSchema }),
  z.object({ kind: z.literal('save-asset'), record: assetSchema }),
  z.object({ kind: z.literal('save-service'), record: serviceSchema }),
  z.object({ kind: z.literal('delete-person'), id: z.string() }),
  z.object({ kind: z.literal('delete-asset'), id: z.string() }),
  z.object({ kind: z.literal('delete-service'), id: z.string() }),
])
export type CatalogChange = z.infer<typeof catalogChangeSchema>

export function applyCatalogChange(
  current: Catalog,
  tickets: Ticket[],
  change: CatalogChange,
  author: string,
) {
  const catalog = structuredClone(current)
  let nextTickets = tickets
  const now = new Date().toISOString()
  function updateTickets(update: (ticket: Ticket) => Ticket) {
    nextTickets = nextTickets.map(update)
  }
  function replace<T extends { id: string }>(records: T[], record: T) {
    return [...records.filter((item) => item.id !== record.id), record]
  }
  switch (change.kind) {
    case 'save-person': {
      const previous = catalog.people.find((person) => person.id === change.record.id)
      if (
        previous?.type === 'Agent' &&
        change.record.type !== 'Agent' &&
        tickets.some((ticket) => ticket.assignee === previous.name)
      )
        throw new Error('Reassign this person’s tickets before changing them to a requester.')
      if (previous && previous.name !== change.record.name) {
        const rename = (name: string) => (name === previous.name ? change.record.name : name)
        catalog.assets = catalog.assets.map((asset) => ({ ...asset, owner: rename(asset.owner) }))
        catalog.services = catalog.services.map((service) => ({
          ...service,
          owner: rename(service.owner),
        }))
        updateTickets((ticket) =>
          reviseTicket(
            ticket,
            { ...ticket, requester: rename(ticket.requester), assignee: rename(ticket.assignee) },
            '',
            now,
            author,
          ),
        )
      }
      catalog.people = replace(catalog.people, change.record)
      break
    }
    case 'save-asset':
      catalog.assets = replace(catalog.assets, change.record)
      updateTickets((ticket) =>
        ticket.assetId === change.record.id
          ? reviseTicket(ticket, { ...ticket, serviceId: change.record.serviceId }, '', now, author)
          : ticket,
      )
      break
    case 'save-service':
      catalog.services = replace(catalog.services, change.record)
      break
    case 'delete-person': {
      const person = catalog.people.find((person) => person.id === change.id)
      if (!person) throw new Error('This person has already been deleted.')
      if (
        tickets.some(
          (ticket) => ticket.requester === person.name || ticket.assignee === person.name,
        ) ||
        catalog.assets.some((asset) => asset.owner === person.name) ||
        catalog.services.some((service) => service.owner === person.name)
      )
        throw new Error(
          'Reassign this person’s tickets, assets, and services before deleting them.',
        )
      catalog.people = catalog.people.filter((person) => person.id !== change.id)
      break
    }
    case 'delete-asset':
      catalog.assets = catalog.assets.filter((asset) => asset.id !== change.id)
      updateTickets((ticket) =>
        ticket.assetId === change.id
          ? reviseTicket(ticket, { ...ticket, assetId: null }, '', now, author)
          : ticket,
      )
      break
    case 'delete-service':
      if (
        catalog.assets.some((asset) => asset.serviceId === change.id) ||
        catalog.services.some((service) => service.dependsOn.includes(change.id))
      )
        throw new Error(
          'Move supporting assets and remove upstream dependencies before deleting this service.',
        )
      catalog.services = catalog.services.filter((service) => service.id !== change.id)
      updateTickets((ticket) =>
        ticket.serviceId === change.id
          ? reviseTicket(ticket, { ...ticket, serviceId: null }, '', now, author)
          : ticket,
      )
      break
  }
  catalog.revision = crypto.randomUUID()
  return { catalog: catalogSchema.parse(catalog), tickets: nextTickets }
}

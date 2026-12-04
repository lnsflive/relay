import { z } from 'zod'

export const statuses = ['New', 'In progress', 'Pending', 'Resolved'] as const
export const priorities = ['Critical', 'High', 'Medium', 'Low'] as const
export const categories = ['Hardware', 'Software', 'Network', 'Access', 'Service request'] as const
export const agents = ['Unassigned', 'Alex Morgan', 'Sam Rivera', 'Jordan Lee'] as const
export const ticketQueues = ['all', 'open', 'unassigned', 'resolved'] as const
export type TicketQueue = (typeof ticketQueues)[number]

export const ticketFieldsSchema = z.object({
  title: z.string().trim().min(3, 'Use at least 3 characters for the title.').max(140),
  description: z.string().trim().min(10, 'Add a description of at least 10 characters.').max(5000),
  requester: z.string().trim().min(2, 'Add a requester name.').max(80),
  status: z.enum(statuses),
  priority: z.enum(priorities),
  category: z.enum(categories),
  assignee: z.enum(agents),
})
const activitySchema = z.object({
  id: z.string().min(1),
  at: z.iso.datetime(),
  kind: z.enum(['created', 'updated', 'note']),
  author: z.string().min(1).max(80),
  text: z.string().min(1).max(5000),
})
export const ticketSchema = ticketFieldsSchema.extend({
  id: z.string().min(1),
  number: z.string().min(1),
  revision: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  activity: z.array(activitySchema),
})
export type Ticket = z.infer<typeof ticketSchema>
export type TicketFields = z.infer<typeof ticketFieldsSchema>
export type Status = TicketFields['status']
export type Priority = TicketFields['priority']

export function blankTicket(): TicketFields {
  return {
    title: '',
    description: '',
    requester: '',
    status: 'New',
    priority: 'Medium',
    category: 'Software',
    assignee: 'Unassigned',
  }
}

export function createTicket(
  fields: TicketFields,
  now = new Date().toISOString(),
  author = 'Alex Morgan',
): Ticket {
  const id = crypto.randomUUID()
  return {
    ...ticketFieldsSchema.parse(fields),
    id,
    number: `SD-${id.slice(0, 8).toUpperCase()}`,
    revision: 1,
    createdAt: now,
    updatedAt: now,
    activity: [
      { id: crypto.randomUUID(), at: now, kind: 'created', author, text: 'Ticket created.' },
    ],
  }
}

export function reviseTicket(
  ticket: Ticket,
  fields: TicketFields,
  note = '',
  now = new Date().toISOString(),
  author = 'Alex Morgan',
): Ticket {
  const parsed = ticketFieldsSchema.parse(fields)
  const activity = [...ticket.activity]
  const changes = Object.entries(parsed).flatMap(([key, value]) => {
    const previous = Reflect.get(ticket, key)
    if (value === previous) return []
    if (key === 'description' || key === 'title' || key === 'requester') return [`${key} edited`]
    return [`${key}: ${previous} → ${value}`]
  })
  if (changes.length)
    activity.push({
      id: crypto.randomUUID(),
      at: now,
      kind: 'updated',
      author,
      text: changes.join('; '),
    })
  const text = z.string().trim().max(5000).parse(note)
  if (text) activity.push({ id: crypto.randomUUID(), at: now, kind: 'note', author, text })
  if (!changes.length && !text) return ticket
  return { ...ticket, ...parsed, revision: ticket.revision + 1, updatedAt: now, activity }
}

export function filterTickets(
  tickets: Ticket[],
  query: string,
  status: string,
  priority: string,
  view: TicketQueue,
) {
  const term = query.trim().toLowerCase()
  return tickets.filter((ticket) => {
    const matchesView =
      view === 'all' ||
      (view === 'open' && ticket.status !== 'Resolved') ||
      (view === 'unassigned' && ticket.assignee === 'Unassigned' && ticket.status !== 'Resolved') ||
      (view === 'resolved' && ticket.status === 'Resolved')
    const matchesPriority =
      !priority ||
      (priority === 'attention'
        ? ['Critical', 'High'].includes(ticket.priority)
        : ticket.priority === priority)
    return (
      matchesView &&
      (!status || ticket.status === status) &&
      matchesPriority &&
      (!term ||
        [ticket.number, ticket.title, ticket.description, ticket.requester, ticket.assignee].some(
          (value) => value.toLowerCase().includes(term),
        ))
    )
  })
}

import { assets, services, type Asset, type Service, type Person } from './catalog.ts'
import { agents, categories, statuses, type Ticket } from './tickets.ts'

export function serviceTickets(serviceId: string, tickets: Ticket[]) {
  return tickets.filter((ticket) => ticket.serviceId === serviceId)
}
export function assetTickets(assetId: string, tickets: Ticket[]) {
  return tickets.filter((ticket) => ticket.assetId === assetId)
}
export function serviceHealth(
  serviceId: string,
  tickets: Ticket[],
  serviceRecords: readonly Service[] = services,
): string {
  const open = serviceTickets(serviceId, tickets).filter((ticket) => ticket.status !== 'Resolved')
  if (open.some((ticket) => ticket.priority === 'Critical')) return 'Disrupted'
  if (open.some((ticket) => ticket.priority === 'High')) return 'At risk'
  const service = serviceRecords.find((item) => item.id === serviceId)
  if (
    service?.dependsOn.some(
      (dependency) => serviceHealth(dependency, tickets, serviceRecords) !== 'Operational',
    )
  )
    return 'At risk'
  return 'Operational'
}
export function operationsSummary(
  tickets: Ticket[],
  serviceRecords: readonly Service[] = services,
  people?: Person[],
) {
  const open = tickets.filter((ticket) => ticket.status !== 'Resolved')
  return {
    open: open.length,
    urgent: open.filter((ticket) => ticket.priority === 'Critical' || ticket.priority === 'High')
      .length,
    affectedAssets: new Set(open.flatMap((ticket) => (ticket.assetId ? [ticket.assetId] : [])))
      .size,
    atRiskServices: serviceRecords.filter(
      (service) => serviceHealth(service.id, tickets, serviceRecords) !== 'Operational',
    ).length,
    status: statuses.map((status) => ({
      status,
      tickets: tickets.filter((ticket) => ticket.status === status).length,
    })),
    categories: categories.map((category) => ({
      category,
      open: open.filter((ticket) => ticket.category === category).length,
      resolved: tickets.filter(
        (ticket) => ticket.category === category && ticket.status === 'Resolved',
      ).length,
    })),
    workload: (people
      ? [
          'Unassigned',
          ...people.filter((person) => person.type === 'Agent').map((person) => person.name),
        ]
      : agents
    ).map((agent) => ({
      agent: agent === 'Unassigned' ? 'Unassigned' : (agent.split(' ')[0] ?? agent),
      open: open.filter((ticket) => ticket.assignee === agent).length,
    })),
  }
}
export function latestActivity(tickets: Ticket[]) {
  return tickets
    .flatMap((ticket) => ticket.activity.map((event) => ({ ...event, ticket })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6)
}
export function serviceAssets(serviceId: string, assetRecords: readonly Asset[] = assets) {
  return assetRecords.filter((asset) => asset.serviceId === serviceId)
}

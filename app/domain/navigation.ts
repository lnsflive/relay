import { z } from 'zod'
import { priorities, statuses, ticketQueues } from './tickets.ts'
import { assets, services } from './catalog.ts'

export const workspaceRoutes = [
  { path: '/dashboard', view: 'Dashboard' },
  { path: '/tickets', view: 'Tickets' },
  { path: '/infrastructure', view: 'Infrastructure' },
  { path: '/chat', view: 'Team chat' },
  { path: '/people', view: 'People' },
] as const

export type WorkspaceView = (typeof workspaceRoutes)[number]['view']
export function viewPath(view: WorkspaceView) {
  return workspaceRoutes.find((item) => item.view === view)?.path ?? '/tickets'
}
export const workspaceQuerySchema = z.object({
  layout: z.enum(['table', 'board']).catch('table'),
  inventory: z.enum(['assets', 'services']).catch('assets'),
  asset: z.enum(['', ...assets.map((asset) => asset.id)]).catch(''),
  service: z.enum(['', ...services.map((service) => service.id)]).catch(''),
  view: z.enum(ticketQueues).catch('all'),
  q: z.string().max(200).catch(''),
  status: z.enum(['', ...statuses]).catch(''),
  priority: z.enum(['', 'attention', ...priorities]).catch(''),
  sort: z.enum(['updated', 'priority']).catch('updated'),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
})

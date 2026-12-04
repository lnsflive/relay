import { z } from 'zod'
import { priorities, statuses, ticketQueues } from './tickets.ts'

export const workspaceRoutes = [
  { path: '/dashboard', view: 'Dashboard' },
  { path: '/tickets', view: 'Tickets' },
  { path: '/board', view: 'Board' },
  { path: '/infrastructure', view: 'Infrastructure' },
  { path: '/chat', view: 'Team chat' },
  { path: '/people', view: 'People' },
] as const

export type WorkspaceView = (typeof workspaceRoutes)[number]['view']
export function viewPath(view: WorkspaceView) {
  return workspaceRoutes.find((item) => item.view === view)?.path ?? '/tickets'
}
export const workspaceQuerySchema = z.object({
  scope: z.enum(['team', 'mine']).catch('team'),
  direction: z.enum(['asc', 'desc']).catch('desc'),
  inventory: z.enum(['assets', 'services']).catch('assets'),
  asset: z.string().max(100).catch(''),
  service: z.string().max(100).catch(''),
  view: z.enum(ticketQueues).catch('all'),
  q: z.string().max(200).catch(''),
  status: z.enum(['', ...statuses]).catch(''),
  priority: z.enum(['', 'attention', ...priorities]).catch(''),
  sort: z.enum(['updated', 'priority', 'title', 'status', 'assignee']).catch('updated'),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
})

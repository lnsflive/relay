import { z } from 'zod'
import { priorities, statuses } from './tickets.ts'

export const workspaceRoutes = [
  { path: '/tickets', view: 'All tickets' },
  { path: '/tickets/open', view: 'Open tickets' },
  { path: '/tickets/unassigned', view: 'Unassigned' },
  { path: '/tickets/resolved', view: 'Resolved' },
  { path: '/chat', view: 'Team chat' },
  { path: '/people', view: 'People' },
] as const

export type WorkspaceView = (typeof workspaceRoutes)[number]['view']
export function viewPath(view: WorkspaceView) {
  return workspaceRoutes.find((item) => item.view === view)?.path ?? '/tickets'
}
export const workspaceQuerySchema = z.object({
  q: z.string().max(200).catch(''),
  status: z.enum(['', ...statuses]).catch(''),
  priority: z.enum(['', 'attention', ...priorities]).catch(''),
  sort: z.enum(['updated', 'priority']).catch('updated'),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
})

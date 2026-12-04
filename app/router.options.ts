import type { RouterConfig } from '@nuxt/schema'
import { workspaceRoutes } from './domain/navigation'

export default {
  routes: () => [
    { name: 'home', path: '/', redirect: '/dashboard' },
    ...workspaceRoutes.map(({ path }) => ({
      name: `workspace-${path.slice(1).replaceAll('/', '-')}`,
      path,
      component: () => import('~/pages/index.vue'),
    })),
  ],
} satisfies RouterConfig

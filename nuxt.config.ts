import { env } from 'node:process'
import { workspaceRoutes } from './app/domain/navigation'

const baseURL = (env.NUXT_APP_BASE_URL || '/').replace(/\/?$/, '/')

export default defineNuxtConfig({
  compatibilityDate: '2026-12-03',
  ssr: false,
  nitro: {
    prerender: {
      routes: ['/', ...workspaceRoutes.map((route) => route.path)],
    },
  },
  devtools: { enabled: false },
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css'],
  ui: { fonts: false, colorMode: false },
  icon: {
    provider: 'none',
    serverBundle: false,
    clientBundle: {
      icons: [
        'lucide:x',
        'lucide:check',
        'lucide:loader-circle',
        'lucide:layout-grid',
        'lucide:inbox',
        'lucide:circle-dot',
        'lucide:ticket-check',
        'lucide:message-square',
        'lucide:users',
        'lucide:rotate-ccw',
        'lucide:circle-help',
        'lucide:trash-2',
        'lucide:arrow-up-right',
        'lucide:search',
        'lucide:chart-no-axes-combined',
        'lucide:network',
        'lucide:list',
        'lucide:columns-3',
        'lucide:plus',
        'lucide:ellipsis',
        'lucide:arrow-up',
        'lucide:arrow-down',
        'lucide:arrow-up-down',
        'lucide:grip-vertical',
      ],
    },
  },
  app: {
    head: {
      title: 'Relay | Service desk demo',
      link: [{ rel: 'icon', type: 'image/svg+xml', href: `${baseURL}relay.svg` }],
      meta: [
        {
          name: 'description',
          content:
            'An interactive service desk by Jaime Gonzalez. Try ticket management in your own browser sandbox.',
        },
      ],
      htmlAttrs: { lang: 'en' },
    },
  },
})

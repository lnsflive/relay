import { workspaceRoutes } from './app/domain/navigation'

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
    clientBundle: { icons: ['lucide:x', 'lucide:check', 'lucide:loader-circle'] },
  },
  app: {
    head: {
      title: 'Relay | Service desk demo',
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
